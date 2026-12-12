# arie.js documentation

arie.js (`arie-js`) turns pointer, scroll and element geometry into motion-design signals. One `requestAnimationFrame` loop feeds everything; you consume it as React state, as per-frame callbacks that write transforms, or as `--arie-*` CSS variables.

| Guide                                         | What's inside                                                                                                                 |
| --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [Getting started](./getting-started.md)       | Install, first hook, first CSS-variable effect                                                                                |
| [Signal model](./concepts/signal-model.md)    | How the bus, frames and targets work, and how to choose an output                                                             |
| [API: React](./api/react.md)                  | `useArieFrame`, `useArieEffect`, `useArieTarget`, `useArieMotion`, `useArieVars`, `useArieSpring`, `ArieProvider`, components |
| [API: core](./api/core.md)                    | `createArieBus`, `getArieBus`, `createStore`, frame and target types (framework-agnostic, `arie-js/core`)                     |
| [API: primitives](./api/primitives.md)        | `mapRange`, `polar`, `damp`, `createSpring`, `parallax`, `magnetic`, `scrub`, `viewProgress`, output helpers                  |
| [Recipes](./recipes/README.md)                | The eight playground presets, step by step                                                                                    |
| [Migrating from 1.x](./migration.md)          | Every breaking change and its replacement                                                                                     |
| [Contributing & releasing](./contributing.md) | Repo layout, scripts, tests, changesets                                                                                       |
