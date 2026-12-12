# arie.js

**Spatial input for motion design.** arie.js (`arie-js`) runs a single `requestAnimationFrame` signal bus for pointer, scroll and element targets. Its creative primitives (springs, parallax, magnetics, scroll scrubbing) output transforms and `--arie-*` CSS variables. A framework-agnostic core ships with a React adapter.

The React [ThermalTrail component](./docs/api/react.md#thermaltrail) paints heat behind a ring of dots or a custom SVG path. The [PixelDissolve component](./docs/api/react.md#pixeldissolve) scatters text, images and SVG artwork under the pointer.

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

| Path                                         | What                                                                                 |
| -------------------------------------------- | ------------------------------------------------------------------------------------ |
| [`package/arie-react`](./package/arie-react) | The `arie-js` library ([README](./package/arie-react/README.md))                     |
| [`apps/website`](./apps/website)             | The playground: eight motion experiments with live controls and JSX / CSS-var export |
| [`docs`](./docs)                             | Getting started, signal model, API reference, recipes, migration, contributing       |

## Develop

```sh
corepack enable
pnpm install
pnpm dev          # library watch + playground on http://localhost:3000
pnpm build && pnpm lint && pnpm type-check && pnpm test
```

See [docs/contributing.md](./docs/contributing.md) for the release flow (Changesets).

## Upgrading from 1.x

The 1.x hooks (`useArie`, `useArieCursor`, `useArieDot`, `useAriePosition`, `useArieScroll`) still work as deprecated wrappers. See [docs/migration.md](./docs/migration.md).

`MIT © Chandler Chappell`
