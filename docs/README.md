# arie.js documentation

arie.js (`arie-js`) turns pointer, scroll and element geometry into motion-design signals. One `requestAnimationFrame` loop feeds everything; you consume it as React state, as per-frame callbacks that write transforms, or as `--arie-*` CSS variables.

| Guide                                         | What's inside                                                                                                                 |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [Getting started](./getting-started.md)       | Install, first hook, first CSS-variable effect                                                                                |
| [Signal model](./concepts/signal-model.md)    | How the bus, frames and targets work, and how to choose an output                                                             |
| [API: React](./api/react.md)                  | `useArieFrame`, `useArieEffect`, `useArieTarget`, `useArieMotion`, `useArieVars`, `useArieSpring`, `ArieProvider`, components |
| [API: core](./api/core.md)                    | `createArieBus`, `getArieBus`, `createStore`, frame and target types (framework-agnostic, `arie-js/core`)                     |
| [API: primitives](./api/primitives.md)        | `mapRange`, `polar`, `damp`, `createSpring`, `parallax`, `magnetic`, `scrub`, `viewProgress`, output helpers                  |
| [Recipes](./recipes/README.md)                | The seventeen playground presets, step by step                                                                                |
| [After Effects](./recipes/after-effects.md)   | Record, trim and export editable Cursor Trail and Badge Trail animations                                                      |
| [Migrating from 1.x](./migration.md)          | Every breaking change and its replacement                                                                                     |
| [Contributing & releasing](./contributing.md) | Repo layout, scripts, tests, changesets                                                                                       |

## Website reference

Browse the [live reference](https://arie.chxn.ch/docs). Each page has its own canonical URL and social metadata. Run `pnpm dev` from the repository root and open [the local docs](http://localhost:3000/docs). The homepage and playground link to this static reference. Use ⌘K or Ctrl+K to search page names, exports and props. On phones, open Contents. Select a heading or prop name to link directly to it.

Keep the entries in `apps/website/src/app/docs` aligned with these guides. Edit `components.ts` for JSX examples, prop types, defaults, constraints and optional playground preset IDs. Edit `reference.ts` for hooks, core functions, types and guides. The catalog builds navigation and static paths from those entries.

Run `pnpm test` for both suites or `node --test apps/website/test/docs.test.mjs` with Node 22.18+ to compare names against the public TypeScript exports and component props. Check default values, examples and ranges against the implementation separately.
