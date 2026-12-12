# Getting started

## Install

```sh
pnpm add arie-js
# or: npm install arie-js / yarn add arie-js
```

React 18.2+ or 19 is a peer dependency. The framework-agnostic core (`arie-js/core`) has no dependencies.

The playground uses the workspace build. `ThermalTrail` and `PixelDissolve` are included in the pending release. Until it ships, use [the local setup](./contributing.md#setup) to try those examples. See [the React component API](./api/react.md#components) for props and source formats.

## 1. Read a signal

```tsx
'use client';
import { useArieFrame } from 'arie-js';

export function PointerReadout() {
  const u = useArieFrame(f => f.pointer.u); // 0–1 across the viewport
  return <span>{u.toFixed(3)}</span>;
}
```

`useArieFrame` re-renders only when the selected value changes. Selectors that return objects should pass `shallowEqual` as the second argument.

## 2. Track an element

```tsx
import { useRef } from 'react';
import { useArieTarget } from 'arie-js';

export function Card() {
  const ref = useRef<HTMLDivElement>(null);
  const t = useArieTarget(ref);
  return (
    <div ref={ref} data-hover={t.hover}>
      {Math.round(t.angle)}° · {Math.round(t.distance)}px · {t.u.toFixed(2)},{' '}
      {t.v.toFixed(2)}
    </div>
  );
}
```

## 3. Animate without re-rendering

For anything that moves every frame, write styles directly:

```tsx
import { useRef } from 'react';
import { useArieMotion } from 'arie-js';

export function Tilt() {
  const ref = useRef<HTMLDivElement>(null);
  useArieMotion(ref, ({ target }) =>
    target
      ? { transform: { rotateX: -target.ny * 10, rotateY: target.nx * 10 } }
      : undefined
  );
  return <div ref={ref} className="card" />;
}
```

## 4. Or keep the motion in CSS

```tsx
const ref = useRef<HTMLElement>(null);
useArieVars(ref, { smooth: 12 }); // writes --arie-u, --arie-nx, --arie-progress, …
```

```css
.card {
  transform: perspective(800px) rotateY(calc(var(--arie-nx) * 10deg))
    rotateX(calc(var(--arie-ny) * -10deg));
}
```

All `--arie-*` values are unitless numbers; multiply them in `calc()`.

## Server rendering

Everything is SSR-safe. On the server, hooks return a neutral frame (pointer centred, `u = v = 0.5`, progress 0) and never touch `window`. The React entry ships with `'use client'`, so you can import the hooks and components from client components in the Next.js App Router. Import `arie-js/core` when you only need math in a server component.

## Next steps

- [Signal model](./concepts/signal-model.md) to understand what's in a frame.
- [Recipes](./recipes/README.md) for the playground presets.
