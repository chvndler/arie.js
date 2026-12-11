# Recipes

Each recipe matches a preset in the playground (`apps/website`). The playground's **Copy as JSX / CSS vars** button exports the same code with your current control values filled in.

| Recipe                                            | Signals                                               | Output style                          |
| ------------------------------------------------- | ----------------------------------------------------- | ------------------------------------- |
| [Gaze field](./gaze-field.md)                     | `target.angle`, `target.distance`, `pointer.pressure` | `useArieMotion` + spring              |
| [Scroll-scrubbed type](./scroll-scrubbed-type.md) | `target.progress`, `scroll.velocity`                  | `useArieVars` + pure CSS              |
| [Cursor trail](./cursor-trail.md)                 | `target.x/y`, `target.hover`                          | Chained springs in one frame callback |
| [Parallax stack](./parallax-stack.md)             | `target.nx/ny`                                        | Spring → CSS vars → per-layer depth   |
| [Magnetic button](./magnetic-button.md)           | `magnetic()`, `target.rect`, `target.down`            | `useArieMotion` with a static target  |

Source for every preset is in [`apps/website/src/presets`](../../apps/website/src/presets).
