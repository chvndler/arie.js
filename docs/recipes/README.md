# Recipes

Each recipe matches a preset in the playground (`apps/website`). The playground's **Usage** section shows JSX and CSS examples with your current control values filled in.

| Recipe                                            | Signals                                     | Output style                          |
| ------------------------------------------------- | ------------------------------------------- | ------------------------------------- |
| [Thermal trail](./canvas.md#thermal-trail)        | `target.hover`, `target.down`, `target.u/v` | ThermalTrail with dots or an SVG path |
| [Pixel dissolve](./canvas.md#pixel-dissolve)      | `target.hover`, `target.down`, `target.u/v` | Canvas mask and spring brush          |
| [Spring response](./spring-response.md)           | `target.down`, `target.u`, `target.v`       | Two springs and an SVG filter         |
| [Vector field](./vector-field.md)                 | `target.u`, `target.v`, `target.down`       | `useArieMotion` + spring              |
| [Scroll-scrubbed type](./scroll-scrubbed-type.md) | `target.progress`, `scroll.velocity`        | `useArieVars` + pure CSS              |
| [Cursor trail](./cursor-trail.md)                 | `target.x/y`, `target.hover`                | Chained springs in one frame callback |
| [Parallax stack](./parallax-stack.md)             | `target.nx/ny`                              | Spring → CSS vars → per-layer depth   |
| [Magnetic button](./magnetic-button.md)           | `magnetic()`, `target.rect`, `target.down`  | `useArieMotion` with a static target  |

Source for every preset is in [`apps/website/src/presets`](../../apps/website/src/presets).
