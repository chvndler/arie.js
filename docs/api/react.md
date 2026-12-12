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

| Component                       | Props                                    | Notes                                                  |
| ------------------------------- | ---------------------------------------- | ------------------------------------------------------ |
| [ThermalTrail](#thermaltrail)   | `ThermalTrailProps`                      | Spring-driven heat behind dots or an SVG path          |
| [PixelDissolve](#pixeldissolve) | `PixelDissolveProps`                     | Interactive text, image or SVG canvas                  |
| `<ArieDot />`                   | `size`, `color`, `className`, `style`    | Fixed dot that follows the pointer via `useArieMotion` |
| `<Arie />`                      | `space?: 'client' \| 'page' \| 'screen'` | Renders `x, y`                                         |
| `<ArieCursorPosition />`        | —                                        | Padded `X:`/`Y:` readout                               |
| `<AriePosition />`              | —                                        | JSON `{ x, y }`                                        |

### ThermalTrail

```tsx
import { ThermalTrail } from 'arie-js';

export function Examples() {
  return (
    <>
      <ThermalTrail />
      <ThermalTrail
        path="M50 5 L95 50 L50 95 L5 50 Z"
        viewBox={[0, 0, 100, 100]}
        alt="Diamond with glowing edges"
        spread={30}
      />
    </>
  );
}
```

The default ring has twelve dots. Move or drag across them to paint a trail. Pressing increases its radius by 25%. Leaving the stage returns the trail to its resting arc. The component uses the shared Arie frame loop, skips offscreen and settled idle frames and applies targets directly under reduced motion.

| Prop                 | Default            | Behavior                                                                                   |
| -------------------- | ------------------ | ------------------------------------------------------------------------------------------ |
| `path`               | omitted            | A filled SVG path's `d` string switches the effect to edge glow.                           |
| `viewBox`            | `[0, 0, 100, 100]` | Source coordinates as `[minX, minY, width, height]`. Use positive dimensions.              |
| `radius`             | 37                 | Trail width and reach.                                                                     |
| `spread`             | 24                 | Distance that pigment spreads from each dot or edge.                                       |
| `stiffness`          | 380                | Higher values make the spring chain follow more quickly.                                   |
| `size`               | 7.2                | Dot radius or relative path scale. The demo uses 4–9.                                      |
| `alt`                | Interaction hint   | Accessible canvas label. Use an empty string for decoration.                               |
| `className`, `style` | unset              | Applied to the responsive 4:3 wrapper. Set its width or max-width to control display size. |

The heat field uses a 336 × 252 coordinate system. The black SVG stays sharp above it. Path mode samples up to 1,024 points along the outline and caches them across frames. Use a single path in its original coordinate space, with transforms baked into the geometry. Full SVG documents, file URLs and separate stroke styling are unsupported. Keep the wrapper at 4:3 to align the layers. Touch gestures on the canvas are reserved for brushing.

### PixelDissolve

```tsx
import { PixelDissolve } from 'arie-js';

export function Gallery() {
  return (
    <>
      <PixelDissolve text="Hello" color="#242526" background="#a2d59b" />
      <PixelDissolve src="/photo.jpg" alt="Pines in fog" idle={0} />
      <PixelDissolve
        svg='<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100"><circle cx="50" cy="50" r="40" fill="blue"/></svg>'
        alt="Blue circle"
      />
    </>
  );
}
```

Choose exactly one source. `text` draws a single line and supplies its accessible name. `src` accepts a browser image URL, including SVG files. `svg` accepts self-contained SVG markup as a string with an SVG namespace. Images scale to fit without cropping and retain color and transparency. Both image forms require `alt`. Use an empty string for decorative work.

| Prop                             | Default                               | Behavior                                                                                              |
| -------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| `width`, `height`                | 568, 426                              | Logical canvas dimensions. The canvas shrinks to fit its container.                                   |
| `font`, `letterSpacing`, `color` | `bold 112px sans-serif`, 0, `#242526` | Canvas font shorthand, tracking in pixels and text fill. Supply your own font CSS.                    |
| `background`                     | `transparent`                         | CSS background behind the artwork.                                                                    |
| `size`, `radius`, `scatter`      | 3, 100, 78                            | Tile size, brush radius and displacement scale in logical pixels. Pressing expands the radius by 50%. |
| `idle`                           | 1                                     | Edge scatter at rest from 0 to 1.                                                                     |
| `className`, `style`             | unset                                 | Applied to the canvas. The default touch action reserves gestures within the canvas for brushing.     |
| `onError`                        | unset                                 | Receives an Error if the image cannot load or the canvas cannot be sampled.                           |

Use same-origin assets or a host that allows anonymous CORS. Inline SVG requires `data:` images to be allowed by your content security policy. The effect samples a still frame. It does not play animated images or render interactive SVG elements. The backing canvas is capped at 2048 pixels on its longest side and the grid at 568 tiles per axis.

Rendering starts after mount. The shared motion loop skips offscreen targets and reduced motion applies input without spring easing. Keep essential copy available as HTML if it must be selectable or visible before hydration.

## Utilities

- `shallowEqual(a, b)` compares selector results.
- `resolveElement(refOrElement)` returns the element or `null`.
- `useIsomorphicLayoutEffect` is `useLayoutEffect` in the browser and `useEffect` on the server.

## Deprecated 1.x hooks

`useArie`, `useArieCursor`, `useArieDot`, `useAriePosition` and `useArieScroll` still work as thin wrappers over the bus. See the [migration guide](../migration.md).
