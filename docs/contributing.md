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
pnpm format      # prettier --write .
```

### Notes

- **TypeScript is pinned to `~6.0`** because `typescript-eslint` supports `<6.1`. Move to TypeScript 7 when the lint toolchain does.
- **ESLint 10** is used without `eslint-config-next`, because `eslint-plugin-react` doesn't support ESLint 10 yet. The site uses `@next/eslint-plugin-next` and `eslint-plugin-react-hooks` (which includes the React Compiler rules) directly.
- Hooks must stay **React-Compiler clean**: no writes to refs or outer variables during render. Mutate only inside effects and frame callbacks.

## Writing tests

- Math and output helpers: plain unit tests in `test/math.test.ts` and `test/spring-store-output.test.ts`.
- Bus and hooks: use `createTestBus()` from `test/helpers.ts`, which injects a manual `requestFrame`. Dispatch events with `pointer('move', x, y)`, then call `loop.flush()` to run exactly one frame.
- Stub layout with `stubRect(element, rect)`, since jsdom has no layout.

## Adding a playground preset

1. Create `apps/website/src/presets/<name>.tsx` exporting a `Preset` (`Stage`, `params`, `defaults`, `exportJsx`, `exportCss`).
2. Register it in `src/presets/index.ts` and add `{ id, title }` to `src/presets/meta.ts` (server-safe nav).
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
