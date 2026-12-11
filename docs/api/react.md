# API: React

Everything below is exported from `arie-js`, which is marked `'use client'`.

## `useArieFrame(selector?, isEqual?)`

```ts
function useArieFrame(): ArieFrame;
function useArieFrame<T>(
  selector: (frame: ArieFrame) => T,
  isEqual?: (a: T, b: T) => boolean
): T;
```

Subscribes through `useSyncExternalStore`. The component re-renders only when `isEqual(previous, next)` is false (default `Object.is`). Use `shallowEqual` for selectors that return small objects, and define selectors outside the component (or memoize them) to avoid recomputing snapshots.

```tsx
const progress = useArieFrame(f => f.scroll.progress);
const xy = useArieFrame(
  f => ({ x: f.pointer.x, y: f.pointer.y }),
  shallowEqual
);
```

On the server it returns the selector applied to a neutral frame.

## `useArieEffect(callback)`

```ts
function useArieEffect(callback: (frame: ArieFrame) => boolean | void): void;
```

Runs `callback` inside the shared loop on every frame, without rendering. The latest callback is always used, with no stale closures. Return `true` to request another frame even when there's no input (for example while easing).

## `useArieTarget(ref)`

```ts
function useArieTarget(
  target: RefObject<Element | null> | Element | null
): TargetState;
```

Element-relative pointer and scroll state: `x`, `y`, `u`, `v`, `nx`, `ny`, `angle`, `distance`, `hover`, `pressure`, `down`, `rect`, `progress`, `sticky`, `visible`. See [the signal model](../concepts/signal-model.md#targets). Re-renders when the measurement changes.

Pass a ref object, or pass an element (for example from a callback ref held in state) to re-track when it changes.

## `useArieMotion(ref, render, options?)`

```ts
function useArieMotion<T extends HTMLElement>(
  ref: RefObject<T | null> | T | null,
  render: (ctx: {
    frame: ArieFrame;
    target: TargetState | null;
    element: T;
  }) => MotionOutput | void,
  options?: {
    target?: RefObject<Element | null> | Element | false;
    prefix?: string;
  }
): void;

interface MotionOutput {
  transform?: TransformValues | string; // { x, y, z, rotate, rotateX, rotateY, scale, scaleX, scaleY, skewX, skewY }
  vars?: Record<string, number | string | boolean>; // written as --{prefix}-{key}
  opacity?: number;
  active?: boolean; // keep the loop alive next frame
}
```

The workhorse for motion. `render` runs once per frame, and ARIE writes the returned styles to `ref`'s element. By default `target` is the animated element itself. Point it at a static wrapper when the element moves, or pass `false` when you only need the frame.

```tsx
const spring = useArieSpring2D();
useArieMotion(ref, ({ frame, target }) => {
  const p = spring.step(
    frame.dt,
    target?.hover ? { x: target.nx * 20, y: target.ny * 20 } : { x: 0, y: 0 }
  );
  return { transform: p, active: !spring.resting };
});
```

## `useArieVars(ref, options?)`

```ts
function useArieVars(
  ref,
  options?: {
    target?: boolean; // default true:  --arie-u, -v, -nx, -ny, -angle, -distance, -hover, -pressure, -down, -progress, -sticky
    pointer?: boolean; // default false: --arie-pointer-x, -y, -u, -v, -nx, -ny, -angle, -distance, -vx, -vy, -speed, -pressure, -down
    scroll?: boolean; // default false: --arie-scroll-y, -scroll-progress, -scroll-velocity, -scroll-direction
    smooth?: number; // exponential smoothing per second for numeric vars; 0 = off; angles are never smoothed
    prefix?: string; // default 'arie'
  }
): void;
```

Publishes signals as CSS custom properties on the element. Booleans become `0`/`1`. All values are unitless, so convert them with `calc(var(--arie-x) * 1px)`.

## `useArieSpring(initial?, config?)` / `useArieSpring2D(initial?, config?)`

Return a [`Spring`](./primitives.md#createspring) that survives re-renders. The config is read once; to change it, remount the component with a `key`, or create the spring with `useMemo(() => createSpring(…), [stiffness, damping])`.

## `ArieProvider` and `useArieBus()`

```tsx
<ArieProvider bus={createArieBus({ window: iframe.contentWindow })}>
  …
</ArieProvider>
```

Optional. Scopes every hook below it to a specific bus (an iframe, a test bus with an injected `requestFrame`). `useArieBus()` returns the active bus.

## Components

| Component                | Props                                    | Notes                                                  |
| ------------------------ | ---------------------------------------- | ------------------------------------------------------ |
| `<ArieDot />`            | `size`, `color`, `className`, `style`    | Fixed dot that follows the pointer via `useArieMotion` |
| `<Arie />`               | `space?: 'client' \| 'page' \| 'screen'` | Renders `x, y`                                         |
| `<ArieCursorPosition />` | —                                        | Padded `X:`/`Y:` readout                               |
| `<AriePosition />`       | —                                        | JSON `{ x, y }`                                        |

## Utilities

- `shallowEqual(a, b)` compares selector results.
- `resolveElement(refOrElement)` returns the element or `null`.
- `useIsomorphicLayoutEffect` is `useLayoutEffect` in the browser and `useEffect` on the server.

## Deprecated 1.x hooks

`useArie`, `useArieCursor`, `useArieDot`, `useAriePosition` and `useArieScroll` still work as thin wrappers over the bus. See the [migration guide](../migration.md).
