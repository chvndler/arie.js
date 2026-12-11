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

## Driving a control with a readout value

The hero readout is a patchbay. Click `u`, `v`, `angle`, `speed`, `pressure`, or `scroll`, then press **Use** on any slider that allows it. The menu on the slider does the same thing, and the two numbers beside it are the input range: the signal's low maps to the slider's minimum and the high maps to its maximum. Swap them to invert.

Dragging the slider takes it back to manual. Copy JSX prepends a `mapRange(frame.pointer…)` binding, and Copy CSS appends the matching `calc(var(--arie-…))`.

Count, layers, stiffness, and damping stay manual, because those rebuild the stage or the spring.
