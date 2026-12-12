# Contributing & releasing

## Layout

```
package/arie-react/      arie-js (the published library)
  src/core/              framework-agnostic bus, math, spring, store, output
  src/react/             React adapter, components, 1.x wrappers
  test/                  vitest (jsdom)
apps/website/            Next.js playground (private, not published)
  src/presets/           one file per lab preset (stage + controls + export)
docs/                    this documentation
```

## Setup

Requires Node ≥ 20.9 and pnpm (Corepack picks the version from `packageManager`).

```sh
corepack enable
pnpm install
pnpm dev        # library in watch mode + playground at http://localhost:3000
```

## Checks

All of these run from the repo root through Turborepo and must pass before merging. CI runs the same commands.

```sh
pnpm build       # library (vite + tsc declarations), then the site (next build)
pnpm lint        # ESLint 10 flat config at /eslint.config.mjs
pnpm type-check  # tsc --noEmit in every workspace
pnpm test        # vitest run
pnpm format:check  # prettier --check .
```

### Notes

- **TypeScript is pinned to `~6.0`** because `typescript-eslint` supports `<6.1`. Move to TypeScript 7 when the lint toolchain does.
- **ESLint 10** is used without `eslint-config-next`, because `eslint-plugin-react` doesn't support ESLint 10 yet. The site uses `@next/eslint-plugin-next` and `eslint-plugin-react-hooks` (which includes the React Compiler rules) directly.
- Hooks must stay **React-Compiler clean**: no writes to refs or outer variables during render. Mutate only inside effects and frame callbacks.

## Writing tests

- Math and output helpers: plain unit tests in `test/math.test.ts` and `test/spring-store-output.test.ts`.
- Bus and hooks: use `createTestBus()` from `test/helpers.ts`, which injects a manual `requestFrame`. Dispatch events with `pointer('move', x, y)`, then call `loop.flush()` to run exactly one frame.
- Stub layout with `stubRect(element, rect)`, since jsdom has no layout.

## Motion playground

Open `/` and use the previous and next arrows to try each demo. The light page keeps the interactive example, installation and usage in one column up to 568 px wide. The fixed bottom readout shows x, y, angle, speed, pressure and scroll across all presets, including while scrolling through code. **Adjust** toggles the preset controls independently. The hash identifies the preset (`#thermal`, `#dissolve`, `#spring`, `#field`, `#scrub`, `#trail`, `#parallax`, or `#magnetic`). The default and unknown hashes open Thermal trail. The old `#gaze` link still opens Vector field. The page shares one motion loop between the readout and the active demo. Settings survive switches within the page and reset on reload. **Reset** restores the active preset.

Under **Install**, choose npm, pnpm, Yarn or Bun and copy the command. Under **Usage**, switch between React and CSS. The snippets illustrate each technique. Thermal trail and Pixel dissolve import their React components from the workspace package. Both use the same Press path in `src/presets/press-path.ts`. Keep the mark in the demo so consumers can supply their own artwork. For Spring response, use both snippets and download the linked SVG to your public directory. The website bundles Inter, IBM Plex Mono and Archivo Black through `@fontsource-variable/inter`, `@fontsource/ibm-plex-mono` and `@fontsource/archivo-black` (5.3.1). A normal `pnpm install` supplies all three. Library consumers need no new dependencies.

### Playground controls

The website uses `@ui-sdk/react` and its peer `@ui-sdk/core`, both pinned to `0.1.0-beta.25`. Install with `pnpm install` at the workspace root. These packages require React 19 in the website. They add no dependencies to the published `arie-js` package or its example snippets. Keep the two beta versions aligned when upgrading. Import the SDK layer stylesheet before the local styles in `app/layout.tsx`.

Define preset parameters in `src/presets`. The shared Controls component maps ranges to Slider, binary settings to Switch and exclusive choices to SegmentedControl. The SDK expects string choices, so Controls converts numeric values at the boundary. SegmentedControl is experimental in this release. Check its indicator positioning and arrow keys on upgrades.

Adjust uses Collapsible. Install and Usage use Tabs with keyboard-focusable code panels. The demo actions use Button. Previous and next remain hash links for browser history and deep linking. To verify changes, try arrow keys on the source picker and sliders, drag a thumb, switch code tabs, copy the selected snippet and reset the current preset.

### Demo layout and motion

Every stage uses a 4:3 frame, up to 568 × 426 px. Keep the frame size independent of the preset so the previous and next controls stay under the pointer. Narrow captions reserve room for a second line.

Pointer and touch interactions use the shared `--ease-out` curve in `apps/website/src/app/globals.css`. Switching examples fades the stage in from 98% scale over 180 ms. Adjust expands the SDK panel over 220 ms and closes it over 160 ms using its measured height. Keep spacing inside the panel so it collapses fully. Copy feedback crossfades over 140 ms with 2 px of vertical travel. The magnetic radius guide fades between 96% and full scale over 160 ms.

The four transitions are skipped for keyboard input and reduced-motion preferences. Verify all eight presets at desktop and mobile widths, including quick repeated toggles, keyboard activation and the reduced-motion setting.

### Press identity

The [Press mark](https://www.figma.com/design/RDBLWHJnoGyyQi9keAp7AH?node-id=13-242) and [wordmark](https://www.figma.com/design/RDBLWHJnoGyyQi9keAp7AH?node-id=14-372) use Archivo Black with −0.06em tracking. Keep the original monochrome `public/press.svg` and ink `public/press-ink.svg` in the website. The header uses the latter at 55 × 44 px. Use warm ivory `#F6F0E6` for the page, ink `#242526` for text and deep taupe `#5C5148` for captions. Pistachio `#C9D5B5` marks navigation, pale lime `#E8FFA7` marks selected formats and electric lime `#AFF005` highlights hover and expanded controls. Edit the shared tokens in `src/app/globals.css`. Keep sky blue and periwinkle in the stage gradients and peach, pink and mint in the parallax layers. Thermal trail and Pixel dissolve own their canvas palettes. Keep the browser icons, manifest, and 1200 × 630 social image in sync with the identity.

The saved Figma records are historical snapshots and will differ from the current playground. The earlier [Figma prototype](https://www.figma.com/design/RDBLWHJnoGyyQi9keAp7AH?node-id=5-3) shows the layout before the Press rebrand at 1440 and 390 px. Run the website for pointer physics, scrolling, sliders and clipboard actions. Project skills live in `.agents/skills`. Figma Extract and Sync read the target from `.figma.env`. Run `python3 -B .agents/skills/figma-sync/scripts/check-records.py` before comparing rendered views. Emil Design Engineering covers interaction details.

## Adding a playground preset

1. Create `apps/website/src/presets/<name>.tsx` exporting a `Preset` (`Stage`, `params`, `defaults`, `exportJsx`, `exportCss`).
2. Register it in `src/presets/index.ts`. The playground builds navigation and URL fragments from this list.
3. Add styles to `src/app/globals.css` and a matching recipe in `docs/recipes/`.

## Releasing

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
