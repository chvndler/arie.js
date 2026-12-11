# The signal model

```
 Pointer Events ─┐
 scroll / wheel ─┼─▶ raw input ──▶ one rAF tick ──▶ ArieFrame ─┬─▶ useArieFrame (React state)
 resize / blur  ─┘                     │                         ├─▶ onFrame / useArieMotion (transforms)
                                       └─▶ tracked elements ─────┴─▶ useArieVars (--arie-* CSS vars)
```

## One bus

A **bus** (`createArieBus()`) owns exactly one set of DOM listeners and one `requestAnimationFrame` loop. Event handlers only record raw values; all math happens once per frame, so 50 hooks cost the same listeners as one.

- **Lazy attach.** Listeners are added when the first consumer subscribes and removed when the last one leaves.
- **On-demand loop.** A frame is scheduled when input arrives. The loop keeps running while pointer or scroll velocity decays to zero, or while a frame callback returns `true` (e.g. a spring is settling), then sleeps.
- **Pointer Events first.** Mouse, pen and touch arrive through Pointer Events, including `pressure`. Browsers without Pointer Events fall back to mouse and touch listeners.
- **Never throws on input.** Unknown or unexpected events are ignored.

React hooks use a shared bus (`getArieBus()`) unless an `<ArieProvider bus={…}>` supplies another.

## The frame

Every tick produces an immutable `ArieFrame`:

| Field                                      | Meaning                                                                            |
| ------------------------------------------ | ---------------------------------------------------------------------------------- |
| `time`, `dt`, `frame`                      | rAF timestamp (ms), seconds since the last frame (clamped to 0.1), counter         |
| `pointer.x/y`                              | Client px. Viewport centre until the first move                                    |
| `pointer.u/v`                              | 0–1 across the viewport                                                            |
| `pointer.nx/ny`                            | −1…1 from the viewport centre, ideal for parallax                                  |
| `pointer.angle/distance`                   | Polar coordinates from the viewport centre (degrees, 0 = right, clockwise)         |
| `pointer.vx/vy/speed`                      | Smoothed velocity, px/s                                                            |
| `pointer.pressure/down/pointerType/inside` | Pointer Events pressure (0.5 for a pressed mouse), button state, device, in-window |
| `scroll.y/maxY/progress`                   | Scroll offset, real max scroll (`scrollHeight − innerHeight`), 0–1 progress        |
| `scroll.velocity/direction/wheel`          | Smoothed px/s, last scroll direction, last wheel direction                         |
| `viewport.width/height`                    | `innerWidth` / `innerHeight`                                                       |
| `reducedMotion`                            | Mirrors `prefers-reduced-motion: reduce`                                           |

### Angle convention

Angles are degrees in `[0, 360)`, where 0 points right and angles increase **clockwise** (screen space, y down). Use one directly in `rotate()` to point an element's +x axis at the pointer.

## Targets

`bus.track(element)` (or `useArieTarget(ref)`) adds an element to the frame. Its `getBoundingClientRect()` is read once per tick, right after the frame is computed, and it gets its own `TargetState`:

| Field                       | Meaning                                                                                                   |
| --------------------------- | --------------------------------------------------------------------------------------------------------- |
| `x`, `y`                    | Pointer relative to the element's top-left, px                                                            |
| `u`, `v`                    | 0–1 inside the box (clamped)                                                                              |
| `nx`, `ny`                  | −1…1 from the element centre (unclamped outside)                                                          |
| `angle`, `distance`         | From the element centre to the pointer                                                                    |
| `hover`, `pressure`, `down` | Pointer inside the box; pressure while hovering; a press that started on the element                      |
| `rect`                      | The measured box                                                                                          |
| `progress`                  | 0 when the element enters at the viewport bottom, 1 when it leaves at the top                             |
| `sticky`                    | For tall sections: 0 when the top reaches the viewport top, 1 when the bottom reaches the viewport bottom |
| `visible`                   | Intersects the viewport                                                                                   |

Tracking is ref-counted per element, so several hooks on the same element share one measurement.

> `getBoundingClientRect()` includes transforms. If you move the element you measure, measure a static wrapper instead (see the [magnetic button](../recipes/magnetic-button.md)).

## Choosing an output

| You want…                             | Use                                                    | Re-renders                 |
| ------------------------------------- | ------------------------------------------------------ | -------------------------- |
| Numbers in JSX, conditional UI        | `useArieFrame(selector)`, `useArieTarget(ref)`         | When the selection changes |
| Per-frame transforms, springs, canvas | `useArieMotion(ref, fn)`, `useArieEffect(fn)`          | Never                      |
| Styling in CSS                        | `useArieVars(ref, options)`                            | Never                      |
| No React at all                       | `createArieBus()` / `getArieBus()` from `arie-js/core` | —                          |

Inside `useArieMotion`, return `{ transform, vars, opacity, active }`. ARIE writes them to the element, and `active: true` keeps the loop running for another frame.

## Using the core without React

```ts
import { getArieBus, setCssVars, pointerVars } from 'arie-js/core';

const bus = getArieBus();
const stop = bus.onFrame(frame => {
  setCssVars(document.documentElement, pointerVars(frame), 'arie-pointer');
});
```
