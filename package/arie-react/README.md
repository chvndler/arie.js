# arie-js

Spatial input for motion design. A single `requestAnimationFrame` signal bus for pointer, scroll and element targets, with creative primitives and React hooks.

```sh
pnpm add arie-js   # npm i arie-js / yarn add arie-js
```

Peer dependency: `react ^18.2 || ^19`. The `arie-js/core` entry has no dependencies.

## Why

- **One loop, one listener set.** Every hook, motion callback and tracked element reads the same frame. Listeners attach on first use and detach when the last consumer leaves.
- **Signals made for motion.** The bus provides normalized `u/v` (0–1), centered `nx/ny` (−1…1), polar `angle/distance`, velocity, pressure, scroll progress and per-element view progress.
- **Outputs that skip React.** Transforms and `--arie-*` CSS variables are written straight to elements; use React state only when you want it.
- **SSR-safe and React-Compiler clean.** The React entry is marked `'use client'`.

## Thermal trail

```tsx
import { ThermalTrail } from 'arie-js';

export function Trail() {
  return <ThermalTrail radius={37} spread={24} stiffness={380} size={7.2} />;
}
```

Move over the twelve-dot ring and press to widen the trail. To light up the edges of your own mark, pass its SVG path data as `path` and its coordinates as `viewBox={[minX, minY, width, height]}`. You can also supply a transparent black SVG file via `src` with its matching `viewBox`. The black trail merges with the artwork on approach and recedes on exit.

## Pixel dissolve

```tsx
import { PixelDissolve } from 'arie-js';

export function Logo() {
  return <PixelDissolve src="/logo.svg" alt="Company logo" idle={0} />;
}
```

Use `text="Hello"` for a single line of type, `src` for a raster or SVG URL, or `svg` for inline SVG markup. Supply `alt` for images. Remote files must allow anonymous CORS. Adjust `size`, `radius` and `scatter` in logical pixels.

## Quick look

```tsx
import { useRef } from 'react';
import {
  useArieFrame,
  useArieTarget,
  useArieMotion,
  useArieVars,
  magnetic,
  createSpring2D,
} from 'arie-js';

// React state, re-rendering only when the selection changes
const progress = useArieFrame(f => f.scroll.progress);

// element-relative signals by ref
const ref = useRef<HTMLDivElement>(null);
const { u, v, angle, distance, hover, pressure } = useArieTarget(ref);

// per-frame transforms, zero renders
useArieMotion(
  ref,
  ({ target }) => target && { transform: { rotate: target.angle } }
);

// or keep everything in CSS: --arie-u, --arie-nx, --arie-progress, …
useArieVars(ref, { smooth: 12 });
```

```css
.card {
  transform: rotateY(calc(var(--arie-nx) * 12deg))
    rotateX(calc(var(--arie-ny) * -12deg));
}
```

## API at a glance

| React                                                                                                                                                               | Core (`arie-js/core`)                                             |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `useArieFrame(selector?, isEqual?)`                                                                                                                                 | `createArieBus(options?)`, `getArieBus()`                         |
| `useArieEffect(callback)`                                                                                                                                           | `createStore(initial)`                                            |
| `useArieTarget(ref)`                                                                                                                                                | `mapRange`, `clamp`, `lerp`, `invLerp`, `normalize`               |
| `useArieMotion(ref, render, { target })`                                                                                                                            | `polar`, `wrapAngle`, `rectCenter`, `pointInRect`                 |
| `useArieVars(ref, { target, pointer, scroll, smooth })`                                                                                                             | `damp`, `createSpring`, `createSpring2D`                          |
| `useArieSpring`, `useArieSpring2D`                                                                                                                                  | `parallax`, `magnetic`, `scrub`, `viewProgress`, `stickyProgress` |
| `ArieProvider`, `useArieBus`                                                                                                                                        | `toTransform`, `toCssVars`, `setCssVars`                          |
| `<ArieDot>`, `<Arie>`, `<AriePosition>`, `<ArieCursorPosition>`                                                                                                     | `pointerVars`, `scrollVars`, `targetVars`                         |
| `<Liquid>`, `<LiquidFilter>`, `<ElasticInk>`, `<LiquidInk>`, `<ArieFluidType>`, `<SlitScan>`, `<TileField>`, `<Chladni>`, `<Orbit>`, `<SlideStack>`, `<BadgeTrail>` | —                                                                 |
| `<ThermalTrail>`, `<PixelDissolve>`                                                                                                                                 | —                                                                 |

Deprecated 1.x wrappers: `useArie`, `useArieCursor`, `useArieDot`, `useAriePosition`, `useArieScroll`.

## Docs

- [Getting started](https://github.com/chvndler/arie.js/blob/main/docs/getting-started.md)
- [Signal model](https://github.com/chvndler/arie.js/blob/main/docs/concepts/signal-model.md)
- API: [React](https://github.com/chvndler/arie.js/blob/main/docs/api/react.md) · [core](https://github.com/chvndler/arie.js/blob/main/docs/api/core.md) · [primitives](https://github.com/chvndler/arie.js/blob/main/docs/api/primitives.md)
- [Recipes](https://github.com/chvndler/arie.js/blob/main/docs/recipes/README.md)
- [Migrating from 1.x](https://github.com/chvndler/arie.js/blob/main/docs/migration.md)

MIT © Chandler Chappell
