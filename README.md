# arie.js

**Spatial input for motion design.** arie.js (`arie-js`) runs a single `requestAnimationFrame` signal bus for pointer, scroll and element targets. Its creative primitives (springs, parallax, magnetics, scroll scrubbing) output transforms and `--arie-*` CSS variables. A framework-agnostic core ships with a React adapter.

The React [ThermalTrail component](./docs/api/react.md#thermaltrail) paints heat behind a ring of dots, an SVG path or a transparent SVG file. The [PixelDissolve component](./docs/api/react.md#pixeldissolve) scatters text, images and SVG artwork under the pointer.

Try [TileField](./docs/api/react.md#tilefield) for tiled lettering with a fading brush trail. Try [BadgeTrail](./docs/api/react.md#badgetrail) for a trail of words that change with your gestures or [SlideStack](./docs/api/react.md#slidestack) for staggered blocks that respond to the pointer. Try [Orbit](./docs/api/react.md#orbit) for a draggable sphere of labeled cursors. Try [ElasticInk](./docs/api/react.md#elasticink) for a smooth bulge over text or a logo, or [LiquidInk](./docs/api/react.md#liquidink) to merge nearby strokes. Try [ArieFluidType](./docs/api/react.md#ariefluidtype), [SlitScan](./docs/api/react.md#slitscan) and [Chladni](./docs/api/react.md#chladni) for magnetic lettering, time-sliced video and vibrating sand patterns.

![arie.js — Spring response](./apps/website/public/static/img/og.jpg)

```sh
pnpm add arie-js
```

```tsx
import { useRef } from 'react';
import { useArieMotion } from 'arie-js';

export function Needle() {
  const dial = useRef<HTMLDivElement>(null);
  const needle = useRef<HTMLDivElement>(null);
  // measure the dial, rotate the needle toward the pointer, zero React renders
  useArieMotion(
    needle,
    ({ target }) => target && { transform: { rotate: target.angle } },
    { target: dial }
  );
  return (
    <div ref={dial} className="dial">
      <div ref={needle} className="needle" />
    </div>
  );
}
```

## What's here

| Path                                         | What                                                                            |
| -------------------------------------------- | ------------------------------------------------------------------------------- |
| [`package/arie-react`](./package/arie-react) | The `arie-js` library ([README](./package/arie-react/README.md))                |
| [`apps/website`](./apps/website)             | Home, searchable `/docs` and seventeen interactive experiments at `/playground` |
| [`docs`](./docs)                             | Getting started, signal model, API reference, recipes, migration, contributing  |

The [website reference](./docs/README.md#website-reference) follows the workspace. See [getting started](./docs/getting-started.md) for differences from the npm release.

## Develop

```sh
corepack enable
pnpm install
pnpm dev          # library watch + playground on http://localhost:3000/playground
pnpm build && pnpm lint && pnpm type-check && pnpm test
```

See [docs/contributing.md](./docs/contributing.md) for the release flow (Changesets).

## Upgrading from 1.x

The 1.x hooks (`useArie`, `useArieCursor`, `useArieDot`, `useAriePosition`, `useArieScroll`) still work as deprecated wrappers. See [docs/migration.md](./docs/migration.md).

`MIT © Chandler Chappell`
