# API: core

Framework-agnostic. Import from `arie-js/core` (no React, no `'use client'`) or from `arie-js`.

## `createArieBus(options?)`

```ts
function createArieBus(options?: {
  window?: Window; // default: global window, if any
  requestFrame?: (cb: (time: number) => void) => number; // default: requestAnimationFrame
  cancelFrame?: (id: number) => void;
  velocitySmoothing?: number; // per-second damping for velocities, default 18
}): ArieBus;

interface ArieBus {
  getFrame(): ArieFrame;
  subscribe(listener: (frame: ArieFrame) => void): () => void;
  onFrame(callback: (frame: ArieFrame) => boolean | void): () => void;
  track(element: Element): TargetHandle; // { get(), subscribe(), release() }
  invalidate(): void; // request a frame after a layout change
  readonly attached: boolean;
  destroy(): void;
}
```

- `subscribe` is compatible with `useSyncExternalStore` and similar store adapters (Svelte, Solid, Vue `customRef`).
- `onFrame` callbacks run after the frame and all targets are computed. Return `true` to keep the loop alive.
- `track` is ref-counted per element. Every call needs a matching `release()`.
- Without a window (SSR, workers) the bus is inert: `getFrame()` returns a neutral frame and nothing attaches.

## `getArieBus()`

The process-wide shared bus that the React hooks use when there is no provider.

## `createStore(initial, hooks?)`

```ts
function createStore<T>(
  initial: T,
  hooks?: { onActive?(): void; onIdle?(): void }
): Store<T>;
interface Store<T> {
  get(): T;
  set(next: T | ((prev: T) => T)): void;
  subscribe(l: (v: T, prev: T) => void): () => void;
  readonly size: number;
}
```

A tiny synchronous store that notifies only on `Object.is` changes. The bus's frame and target stores are built on it.

## `computeTarget(pointer, rect, viewportHeight, pressedHere)`

The pure function behind `TargetState`. Use it to compute target values for a rect you measured yourself.

## `createInitialFrame(width?, height?)` / `createInitialTarget()`

Neutral snapshots, used for SSR and before the first frame.

## Types

`ArieFrame`, `PointerState`, `ScrollState`, `ViewportState`, `TargetState`, `TargetRect`, `PointerKind`, `FrameCallback`, `ArieBus`, `ArieBusOptions`, `TargetHandle`, `Store`, `ReadableStore`, `Listener`. Field meanings are in [the signal model](../concepts/signal-model.md).
