# API: primitives

Pure functions with no DOM access, available from `arie-js` and `arie-js/core`.

## Ranges

| Function                                                                | Description                                                                  |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `clamp(value, min = 0, max = 1)`                                        | Clamp a value into a range                                                   |
| `lerp(from, to, t)`                                                     | Linear interpolation                                                         |
| `invLerp(from, to, value)`                                              | Where `value` sits between `from` and `to` (unclamped; 0 when `from === to`) |
| `mapRange(value, inMin, inMax, outMin = 0, outMax = 1, clamped = true)` | Re-map between ranges. Output ranges may be inverted                         |
| `normalize(value, size)`                                                | 0–1 inside `[0, size]`; 0.5 when `size` is 0                                 |
| `round(value, decimals = 3)`                                            | Numeric rounding                                                             |

```ts
mapRange(pointer.u, 0, 1, -30, 30); // degrees of tilt
mapRange(target.distance, 0, 300, 1, 0); // proximity, 1 = touching
```

## Geometry

| Function                            | Description                                                              |
| ----------------------------------- | ------------------------------------------------------------------------ |
| `polar(point, origin = {0,0})`      | `{ angle, distance }`. Angle in degrees `[0, 360)`, 0 = right, clockwise |
| `wrapAngle(deg)`                    | Wrap into `[0, 360)`                                                     |
| `toDegrees(rad)` / `toRadians(deg)` | Unit conversion                                                          |
| `rectCenter(rect)`                  | `{ x, y }`                                                               |
| `pointInRect(point, rect)`          | Edge-inclusive containment                                               |

## Smoothing

### `damp(current, target, lambda, dt)`

Frame-rate-independent exponential smoothing. `lambda` is the decay rate per second (higher is snappier) and `dt` is in seconds. 60 Hz and 120 Hz give the same curve.

### `createSpring(initial = 0, config?)`

```ts
interface SpringConfig {
  stiffness?: number /*170*/;
  damping?: number /*26*/;
  mass?: number /*1*/;
  precision?: number; /*0.001*/
}
interface Spring {
  value;
  velocity;
  target;
  step(dt, target?): number;
  set(value): void;
  readonly resting: boolean;
}
```

A damped harmonic oscillator integrated in fixed sub-steps (≤ 1/120 s), so behaviour is stable from 30 to 144 Hz. It snaps to the target once it's within `precision`. `createSpring2D(initial?, config?)` pairs two springs and returns `{ x, y, step(dt, {x, y}), resting }`.

```ts
const s = createSpring(0, { stiffness: 300, damping: 20 });
bus.onFrame(f => {
  el.style.opacity = String(s.step(f.dt, f.pointer.down ? 1 : 0));
  return !s.resting;
});
```

## Effects

### `parallax(input, depth, range = 40)`

Returns `input × depth × range`. Feed it a centered −1…1 signal (`pointer.nx`, `target.nx`) and a per-layer depth.

### `magnetic(pointer, rect, { radius = 120, strength = 0.35 })`

Returns `{ x, y, active }`, the offset that pulls an element toward the pointer. The reach is `radius` plus half the element's larger side, and the pull falls off linearly to zero at that edge. Pass the rect of a **static** wrapper.

### `scrub(scroll, start, end)`

Clamped 0–1 progress between two scroll offsets.

### `viewProgress(rect, viewportHeight)`

0 when the element's top touches the viewport bottom, 1 when its bottom leaves the top. This is `TargetState.progress`.

### `stickyProgress(rect, viewportHeight)`

For tall, sticky-pinned sections: 0 when the top reaches the viewport top, 1 when the bottom reaches the viewport bottom. This is `TargetState.sticky`.

## Output

| Function                                                                                  | Description                                                                               |
| ----------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `toTransform({ x, y, z, rotate, rotateX, rotateY, scale, scaleX, scaleY, skewX, skewY })` | CSS transform string; omitted keys are left out; `'none'` when empty                      |
| `toCssVars(values, prefix = 'arie')`                                                      | `{ u: 0.5 }` → `{ '--arie-u': '0.5' }`; numbers rounded to 3 decimals, booleans → `0`/`1` |
| `setCssVars(element, values, prefix = 'arie')`                                            | Write custom properties, skipping unchanged ones                                          |
| `pointerVars(frame)` / `scrollVars(frame)` / `targetVars(target)`                         | The value sets used by `useArieVars`                                                      |

`toCssVars` returns a plain object, so it can be spread into a React `style` prop for static or SSR'd values.
