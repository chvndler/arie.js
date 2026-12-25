# Contributing & releasing

## Layout

```
package/arie-react/      arie-js (the published library)
  src/core/              framework-agnostic bus, math, spring, store, output
  src/react/             React adapter, components, 1.x wrappers
  test/                  vitest (jsdom)
apps/website/            Next.js home, docs and playground (private)
  src/presets/           one file per lab preset (stage + controls + export)
docs/                    this documentation
```

## Website design system

Use [Glaze](https://design.how/systems/glaze) for the home page and the playground. Read the [project skill](../.agents/skills/glaze/SKILL.md) and the component page before changing UI. Keep `@ui-sdk/react` and `@ui-sdk/core` responsible for behavior. No shadcn, Tailwind, Base UI or additional packages are required. The registry installer would add dependencies, so use its [registry](https://design.how/r/glaze/registry.json) as a reference and adapt the relevant visual recipes to UI SDK.

- The root layout imports the SDK layer before `components/glaze/styles.css`. The `glaze` body and `GlazePortalProvider` keep the page and overlays in the same scope. The site uses Smolder light with local Inter and Paper Mono.
- Under `apps/website/src/components/glaze`, `tokens.css` and `base.css` come from the [theme](https://design.how/r/glaze/theme.json). The stylesheet translates the registry utilities into plain scoped CSS. Use the role tokens for color, type, spacing, radius and motion. The home page uses one orange primary action, a flat secondary and a ghost link.
- Use `ui/button-group.tsx` for joined navigation links and `ui/card.tsx` for one shell around the working surface, following the [Experiment block](https://design.how/r/glaze/experiment.json). Sliders and segmented controls have SDK adapters here. Switch, Tabs, Button and Collapsible use the same Glaze recipes with their SDK parts. Keep layout in `app/globals.css` and the home page module.
- Keep the [AeKit palette](https://www.figma.com/design/v5WLuif2CDNuUssYSzMi3y/?node-id=421-22) and preset typography in `app/artwork.css`. Artwork and exported snippets remain independent of the website theme so library users can copy them into other projects.

The [Smolder light palette](https://www.figma.com/design/86emzBUiVxRacecHlfQqpy/Glaze?node-id=9-293) overrides the registry in `components/glaze/smolder.css`. Keep page, card and code backgrounds neutral. Use `glass-ink` for the orange primary action with dark text, Deep Violet for active controls and focus rings, and Signal Violet for field edges and scrub markers. Use status text tokens for copy feedback and export errors. The original registry files and dark palette stay separate.

Sugar High uses these same roles in `app/typography.css`. Keywords and package managers use Deep Violet, strings use dark teal, and properties and numbers mix Signal Violet and orange with ink for contrast on white. Check the home page, Install and Usage tabs, numeric focus and After Effects modes at desktop and mobile widths when adjusting colors.

Run `pnpm exec eslint -c glaze.eslint.config.mjs .` from the root alongside ordinary lint. CI runs the [Glaze rules](https://design.how/r/glaze/lint.json) on website JS and TS, including presets. The published library and external skill templates are outside this website check. Review CSS visually at 390 and 1280 px. Check keyboard focus, reduced motion and clipboard success and failure. Keep the registry sources in `lib/glaze/lint` intact when updating the plugin.

### Social previews

Open Graph and Twitter cards share the 1200 × 630 Motion Echo image at `apps/website/public/static/img/og-motion-echo.png`. To refresh the artwork, export a new PNG under a fresh filename to avoid cached previews and update `socialImage` in `apps/website/src/app/metadata.ts`, including its alt text. Keep `og.jpg` for the README and PixelDissolve demo.

## Setup

Use Node 22.18+ with native TypeScript stripping for website tests and pnpm 12.29.0. If Corepack is installed, it picks the version from `packageManager`. Otherwise install that pnpm version directly and skip the Corepack step.

```sh
corepack enable
pnpm install
pnpm dev        # library in watch mode + playground at http://localhost:3000/playground
```

## Checks

All of these run from the repo root through Turborepo and must pass before merging. CI runs the same commands.

```sh
pnpm build       # library (vite + tsc declarations), then the site (next build)
pnpm lint        # ESLint 10 flat config at /eslint.config.mjs
pnpm type-check  # tsc --noEmit in every workspace
pnpm test        # Vitest library suite and Node website tests
pnpm format:check  # prettier --check .
```

### Vercel

The `kota-code/arie` project tracks `chvndler/arie.js` on `main`. Set the Next.js root to `apps/website`, allow source files outside the root and use the default workspace install. The repository root contains the Turbo scripts. Next.js is declared in the website package.

Run `pnpm --filter arie-js build && pnpm build` from the website directory to build the library exports before Next.js. For local full builds run `pnpm build` at the repository root. Check `/`, `/docs` and `/playground` on the production deployment. Deploying the site does not publish the npm package.

### Tooling updates

The workspace uses Changesets CLI 3.2.0, ESLint 10.17.0 and Node type definitions 26.6.12 for both packages. Run `pnpm install --frozen-lockfile` after pulling. These are development dependencies and leave the React peer range unchanged. The website test task depends on the library build for the trail simulation and checks the docs against the library source.

### Notes

- **TypeScript is pinned to `~6.0`** because `typescript-eslint` supports `<6.1`. Before moving to TypeScript 7, update the lint toolchain and migrate the compiler API calls in `apps/website/test/docs.test.mjs`.
- **ESLint 10** is used without `eslint-config-next`, because `eslint-plugin-react` doesn't support ESLint 10 yet. The site uses `@next/eslint-plugin-next` and `eslint-plugin-react-hooks` (which includes the React Compiler rules) directly.
- Hooks must stay **React-Compiler clean**: no writes to refs or outer variables during render. Mutate only inside effects and frame callbacks.

## Writing tests

- Math and output helpers: plain unit tests in `test/math.test.ts` and `test/spring-store-output.test.ts`.
- Bus and hooks: use `createTestBus()` from `test/helpers.ts`, which injects a manual `requestFrame`. Dispatch events with `pointer('move', x, y)`, then call `loop.flush()` to run exactly one frame.
- Stub layout with `stubRect(element, rect)`, since jsdom has no layout.

## Motion playground

Open `/playground` and use the previous and next arrows to try each demo. The light page keeps the interactive example, installation and usage in one column up to 568 px wide. The fixed bottom readout shows x, y, angle, speed, pressure and scroll across all presets, including while scrolling through code. Press a readout value to arm it, then open Adjust and assign it to a parameter. **Adjust** toggles the preset controls independently. The hash identifies the preset (`#thermal`, `#dissolve`, `#fluid-type`, `#elastic-ink`, `#liquid-ink`, `#slit-scan`, `#tile-field`, `#chladni`, `#orbit`, `#slide-stack`, `#badge-trail`, `#spring`, `#field`, `#scrub`, `#trail`, `#parallax`, or `#magnetic`). The default and unknown hashes open Thermal trail. The old `#gaze` link still opens Vector field. The page shares one motion loop between the readout and the active demo. Settings survive switches within the page and reset on reload. **Reset** restores the active preset.

Cursor trail and Badge trail share Liquid settings in `apps/website/src/presets/liquid.ts`. Keep the live wrapper, replay SVG filter and React snippet in sync when adjusting defaults. Compare the same paused frame in Spot, Goo and Off to check that only compositing changes.

The homepage displays and copies `pnpm add arie-js`. In the playground under **Install**, choose npm, pnpm, Yarn or Bun and copy the command. Under **Usage**, switch between React and CSS. The snippets illustrate each technique. Thermal trail and Pixel dissolve import their React components from the workspace package. Both use the same Press path in `src/presets/press-path.ts`. Keep the mark in the demo so consumers can supply their own artwork. For Spring response, use both snippets and download the linked SVG to your public directory.

### Typography and code

The website loads variable Inter (upright and italic) and Paper Mono from `apps/website/public/fonts/inter-var` and `paper-mono`. Their font faces, Glaze overrides and syntax colors live in `src/app/typography.css`. These local files replace `@fontsource-variable/inter` and `@fontsource/ibm-plex-mono`. Archivo Black still comes from `@fontsource/archivo-black` for preset artwork.

Run `pnpm install` at the workspace root to install `sugar-high` 2.8 for the website. Use `SyntaxCode` with the original string for JavaScript, JSX and After Effects expressions, or set `language` to `css` or `shell`. Copy and export actions use the original string. The published library has no new dependencies. Standalone examples fall back to system fonts when the named fonts are unavailable.

### Playground controls

The website uses `@ui-sdk/react` and its peer `@ui-sdk/core`, both pinned to `0.1.0-beta.25`. Install with `pnpm install` at the workspace root. These packages require React 19 in the website. They add no dependencies to the published `arie-js` package or its example snippets. Keep the two beta versions aligned when upgrading. Import the SDK layer stylesheet before the local styles in `app/layout.tsx`.

Define preset parameters in `src/presets`. The shared Controls component maps ranges to ScrubField, binary settings to Switch and exclusive choices to SegmentedControl. The SDK expects string choices, so Controls converts numeric values at the boundary. SegmentedControl is experimental in this release. Check its indicator positioning and arrow keys on upgrades.

Wrap install commands, usage examples and After Effects expressions in the Glaze `Card` with `variant="code"`. The homepage command fits its content. Its Copy button follows the panel’s inner radius minus the command padding. Playground code cards span the full column on every tab. Multiline samples scroll inside the white panel. Keep Paper Mono at the code block size and preserve the gray shell around the panel.

The playground footer shows the copyright year and links to npm, GitHub and Chandler’s portfolio at [chvndler.ch](https://www.chvndler.ch/). Align the outer edges of header, footer and snippet actions with the demo shell, including their hover backgrounds and inset focus rings. Keep Copy in the same flex row as the tabs. Use the neutral `--hover` token for both icon-only and labeled Copy buttons. Inside the demo, use the panel padding for the toolbar and export controls. Record and Try sample wrap together on narrow screens. At 23rem and below, the playback time replaces the visible slider label. The slider keeps its accessible name.

Adjust uses Collapsible. Install and Usage use Tabs with keyboard-focusable code panels. The demo actions use Button. Previous and next remain hash links for browser history and deep linking. To verify changes, try arrow keys on the source picker and numeric fields, scrub a label, check the full-field focus ring, drag the playback thumb, switch code tabs, copy the selected snippet and reset the current preset.

### Demo layout and motion

Every stage uses a 4:3 frame. The surrounding Glaze card is up to 568 px wide. Keep the frame independent of the preset so navigation stays in place.

Pointer and touch interactions use Glaze’s `--ease-out` curve. The stage fades in from `--scale-overlay` over `--dur-state`. Use `AutoHeight` around content that changes size across views, keeping the wrapper mounted as its children change. The demo, toolbar, parameter contents, code tabs and optional asset link measure their inner content with `ResizeObserver` and transition the outer height over `--dur-overlay`. Switching again mid-transition continues from the current height. Width changes reflow immediately. Opening and closing Adjust uses the SDK panel’s own measured height and the same timing. Keep the padding inside the panel so it collapses fully. CopyCodeButton shows the clipboard result in a UI SDK Tooltip anchored to the trigger for up to 1.5 seconds. Escape dismisses it. A separate live region announces the result without moving the surrounding controls. Keyboard navigation and reduced motion skip stage and panel transitions.

### Press identity

The homepage heading uses only the [Slip wordmark](https://www.figma.com/design/RDBLWHJnoGyyQi9keAp7AH/Arie.js?node-id=24-317) from `public/arie-slip.svg`. The homepage CSS module colors it with `--ink` and shows the heading text **arie.js** in forced colors. The homepage and search and social metadata share `siteDescription` in `src/components/site.tsx`.

The [Press mark](https://www.figma.com/design/RDBLWHJnoGyyQi9keAp7AH?node-id=13-242) and [wordmark](https://www.figma.com/design/RDBLWHJnoGyyQi9keAp7AH?node-id=14-372) use Archivo Black with −0.06em tracking. Keep the original monochrome `public/press.svg` and ink `public/press-ink.svg` in the website. The playground header links home with only the 55 × 44 px ink mark. Its alt text is `arie.js`. The page uses Glaze’s `--page` and `--text-1` roles. The manifest and browser theme color match the light page. Keep the mark, browser icons and social image consistent.

The saved Figma records are historical snapshots and will differ from the current playground. The earlier [Figma prototype](https://www.figma.com/design/RDBLWHJnoGyyQi9keAp7AH?node-id=5-3) shows the layout before the Press rebrand at 1440 and 390 px. Run the website for pointer physics, scrolling, sliders and clipboard actions. Project skills live in `.agents/skills`. Figma Extract and Sync read the target from `.figma.env`. Run `python3 -B .agents/skills/figma-sync/scripts/check-records.py` before comparing rendered views. Emil Design Engineering covers interaction details.

## Adding a playground preset

1. Create `apps/website/src/presets/<name>.tsx` exporting a `Preset` (`Stage`, `params`, `defaults`, `exportJsx`, `exportCss`).
2. Register it in `src/presets/index.ts`. The playground builds navigation and URL fragments from this list.
3. Add preset artwork styles to `src/app/artwork.css` and a matching recipe in `docs/recipes/`.

## Releasing

Use explicit relative `.js` paths for imports and re-exports that appear in declarations, including `/index.js` for directory entry points. Check the packed React and core entry points with both TypeScript NodeNext and bundler resolution before publishing.

Releases use [Changesets](https://github.com/changesets/changesets).

1. For any user-facing library change, run `pnpm changeset`, pick `arie-js` and a bump, and describe the change. Breaking changes are `major` and should include migration notes.
2. Merging to `main` keeps the changeset files. When you're ready to release:

   ```sh
   pnpm version-packages   # applies changesets → bumps versions, writes CHANGELOG.md
   git commit -am "chore: version packages"
   pnpm release            # builds arie-js and runs `changeset publish`
   ```

3. Push the version commit and tags.

`apps/website` is private and never published.
