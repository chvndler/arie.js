# Recipes

Each recipe matches a preset in the playground (`apps/website`). The playground's **Usage** section shows JSX and CSS examples with your current control values filled in.

| Recipe                                            | Signals                                     | Output style                          |
| ------------------------------------------------- | ------------------------------------------- | ------------------------------------- |
| [Thermal trail](./canvas.md#thermal-trail)        | `target.hover`, `target.down`, `target.u/v` | ThermalTrail with dots or an SVG path |
| [Pixel dissolve](./canvas.md#pixel-dissolve)      | `target.hover`, `target.down`, `target.u/v` | Canvas mask and spring brush          |
| [Liquid ink](./canvas.md#liquid-ink)              | `target.u/v`, `target.down`                 | Merge and separate strokes locally    |
| [Elastic ink](./canvas.md#elastic-ink)            | `target.u/v`, `target.down`                 | Spring-driven local bulge             |
| [Fluid type](./canvas.md#fluid-type)              | `target.u/v`, `target.down`                 | Magnetic letter contours              |
| [Slit scan](./canvas.md#slit-scan)                | `time`, `target.u/v`                        | Delayed video strips                  |
| [Tile field](./canvas.md#tile-field)              | `target.u/v`                                | Tiled lettering and a fading brush    |
| [Chladni](./canvas.md#chladni)                    | `target.nx/ny`                              | Vibrating grains                      |
| [Orbit](./canvas.md#orbit)                        | `target.x/y`, `target.down`                 | Draggable cursor sphere               |
| [Slide stack](./canvas.md#slide-stack)            | `time`, `target.u/v`                        | Staggered block wave                  |
| [Badge trail](./badge-trail.md)                   | `target.u/v`, `target.down`, `time`         | Gesture-driven emotion badges         |
| [Spring response](./spring-response.md)           | `target.down`, `target.u`, `target.v`       | Two springs and an SVG filter         |
| [Vector field](./vector-field.md)                 | `target.u`, `target.v`, `target.down`       | `useArieMotion` + spring              |
| [Scroll-scrubbed type](./scroll-scrubbed-type.md) | `target.progress`, `scroll.velocity`        | `useArieVars` + pure CSS              |
| [Cursor trail](./cursor-trail.md)                 | `target.x/y`, `target.hover`                | Chained springs in one frame callback |
| [Parallax stack](./parallax-stack.md)             | `target.nx/ny`                              | Spring → CSS vars → per-layer depth   |
| [Magnetic button](./magnetic-button.md)           | `magnetic()`, `target.rect`, `target.down`  | `useArieMotion` with a static target  |

Source for every preset is in [`apps/website/src/presets`](../../apps/website/src/presets).

## Driving a control with a readout value

The playground readout is a patchbay. Press `x`, `y`, `angle`, `speed`, `pressure`, or `scroll`, open **Adjust**, then press **Use** on any parameter that allows it. The menu on the parameter does the same thing, and the two numbers beside it are the input range: the signal's low maps to the control's minimum and the high maps to its maximum. Swap them to invert.

Dragging the control takes it back to manual. The Usage React tab prepends a `mapRange(frame.pointer…)` binding, and the CSS tab appends the matching `calc(var(--arie-…))`.

Count, layers, grain count, badge limit, stiffness, and damping stay manual, because those rebuild the stage or the spring.
