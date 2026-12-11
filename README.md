# ARIE®

**Spatial input for motion design.** ARIE (`arie-js`) runs a single `requestAnimationFrame` signal bus for pointer, scroll and element targets. Its creative primitives (springs, parallax, magnetics, scroll scrubbing) output transforms and `--arie-*` CSS variables. A framework-agnostic core ships with a React adapter.

![ARIE](https://s3.amazonaws.com/truth.cloud/assets/ARIE%C2%A9.png)

```sh
pnpm add arie-js
```

```tsx
import { useRef } from 'react';
import { useArieMotion } from 'arie-js';

export function Eye() {
  const eye = useRef<HTMLDivElement>(null);
  const needle = useRef<HTMLDivElement>(null);
  // measure the eye, rotate the needle toward the pointer, zero React renders
  useArieMotion(
    needle,
    ({ target }) => target && { transform: { rotate: target.angle } },
    { target: eye }
  );
  return (
    <div ref={eye} className="eye">
      <div ref={needle} className="needle" />
    </div>
  );
}
```

## What's here

| Path                                         | What                                                                                                |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| [`package/arie-react`](./package/arie-react) | The `arie-js` library ([README](./package/arie-react/README.md))                                    |
| [`apps/website`](./apps/website)             | The playground: eye-tracking hero plus a lab of presets with live controls and JSX / CSS-var export |
| [`docs`](./docs)                             | Getting started, signal model, API reference, recipes, migration, contributing                      |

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
