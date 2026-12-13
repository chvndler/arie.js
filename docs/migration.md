# Migration guide

## After 2.0.0

The current workspace removes `RansomNote` and `RansomNoteProps`. Remove their imports, JSX instances and preset links before upgrading. There is no direct replacement. The removal is queued as a major change in Changesets.

## Migrating from 1.x

2.0 rebuilds ARIE around a single signal bus. The 1.x hooks still exist as thin, deprecated wrappers, so most apps keep working. This page lists what changed and what to use instead.

## Breaking changes

### Packaging

| 1.x                                                                            | 2.0                                                                                                     |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| `main` pointed at the ESM file and `exports.import` at a UMD bundle (inverted) | `import` → `dist/index.js` (ESM), `require` → `dist/index.cjs` (CJS), `types` → `dist/types/index.d.ts` |
| React bundled into `dist`                                                      | React is an external **peer dependency** (`^18.2.0 \|\| ^19.0.0`)                                       |
| UMD build (`arie.umd.js`)                                                      | Removed. Use the ESM or CJS build                                                                       |
| Single `arie-js.d.ts`                                                          | Per-module declarations under `dist/types`                                                              |
| —                                                                              | New `arie-js/core` entry: framework-agnostic and server-safe                                            |
| —                                                                              | The React entry is marked `'use client'` for the Next.js App Router                                     |

### Removed exports

| Removed                                          | Replacement                                       |
| ------------------------------------------------ | ------------------------------------------------- |
| `ScrollProps` type                               | Not needed; `useArieScroll()` takes no arguments  |
| `EType`, `EventType` types                       | `ArieFrame['event']` (a string)                   |
| Default import (`import useArie from 'arie-js'`) | Named import: `import { useArie } from 'arie-js'` |

### Behaviour changes in the wrappers

| Hook                         | 1.x                                                                                                    | 2.0                                                                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `useArie(touch, id, offset)` | Threw if `id` didn't exist; threw on unknown events; handlers captured stale state (empty effect deps) | Warns in development and returns `null` element values; never throws; always current. `touchEnabled` is ignored because Pointer Events cover touch |
| `useArie` element lookup     | `document.getElementById`                                                                              | Still supported for compatibility; prefer `useArieTarget(ref)`                                                                                     |
| `useArieScroll()`            | `"SCR: 0.0.12"`-style strings from a hard-coded `offsetHeight − 770`                                   | `"SCR: 0.420"` from the real `scrollHeight − innerHeight`                                                                                          |
| `useArieDot({ dotSize })`    | Returned `[{x, y}, size]` from its own listener                                                        | Same shape, fed by the shared bus                                                                                                                  |
| `useAriePosition()`          | `{ x: null, y: null }` typed as `null` forever                                                         | `{ x: number \| null, y: number \| null }`                                                                                                         |
| `useArieCursor()`            | Zero-padded strings                                                                                    | Same strings; deprecated                                                                                                                           |
| `<Arie position={…} />`      | Took a whole `Cursor` object as props                                                                  | `<Arie space="client" \| "page" \| "screen" />`                                                                                                    |
| `<ArieDot />`                | Absolute positioning, red, re-rendered on every move                                                   | `position: fixed`, transform-driven, `size`/`color` props, no re-renders                                                                           |

### Angle convention

`useArie().selectedElement.position.angle` keeps its 1.x formula, measured from the element's top-left corner. The new `TargetState.angle` is measured from the element's **center**, in degrees `[0, 360)`, with 0 pointing right and angles increasing clockwise. It can be used directly in `rotate()`.

## Moving to the new API

```tsx
// 1.x
const {
  position: { client },
} = useArie();
// 2.0
const { x, y } = useArieFrame(f => f.pointer, shallowEqual);
```

```tsx
// 1.x
const {
  selectedElement: {
    position: { angle },
  },
} = useArie(true, 'eye');
<div id="eye" style={{ transform: `rotate(${angle}deg)` }} />;

// 2.0: no ids, no re-renders
const eye = useRef<HTMLDivElement>(null);
const needle = useRef<HTMLDivElement>(null);
useArieMotion(
  needle,
  ({ target }) => target && { transform: { rotate: target.angle } },
  { target: eye }
);
```

```tsx
// 1.x
const label = useArieScroll(); // string
// 2.0
const progress = useArieFrame(f => f.scroll.progress); // number 0–1
```

```tsx
// 1.x
const [pos, size] = useArieDot({ dotSize: 10 });
// 2.0
<ArieDot size={10} />;
```

## Tooling (contributors)

- pnpm is the only package manager (`packageManager: pnpm@12`). Yarn config was removed.
- `dist/` is no longer committed.
- Turborepo 2 (`tasks`), TypeScript 6.0, ESLint 10 flat config, Vitest 5, Vite 8, Next.js 16, React 19.
