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

| Component                       | Props                                          | Notes                                                  |
| ------------------------------- | ---------------------------------------------- | ------------------------------------------------------ |
| [Liquid](#liquid)               | `LiquidOptions`, `LiquidProps`, `LiquidFilter` | Connect nearby transparent shapes                      |
| [LiquidInk](#liquidink)         | `LiquidInkProps`                               | Merge nearby text or logo strokes under the pointer    |
| [ElasticInk](#elasticink)       | `ElasticInkProps`                              | Local bulge over text or an SVG path                   |
| [ArieFluidType](#ariefluidtype) | `ArieFluidTypeProps`                           | Magnetic lettering                                     |
| [SlitScan](#slitscan)           | `SlitScanProps`                                | Time-sliced video                                      |
| [BadgeTrail](#badgetrail)       | `BadgeTrailProps`                              | Gesture-driven emotion badges                          |
| [SlideStack](#slidestack)       | `SlideStackProps`                              | Staggered blocks with a pointer-responsive fill        |
| [Orbit](#orbit)                 | `OrbitProps`                                   | Cursor sphere and frosted word                         |
| [TileField](#tilefield)         | `TileFieldProps`                               | Tiled lettering with a fading brush                    |
| [Chladni](#chladni)             | `ChladniProps`                                 | Vibrating plate patterns                               |
| [ThermalTrail](#thermaltrail)   | `ThermalTrailProps`                            | Spring-driven heat behind dots or SVG artwork          |
| [PixelDissolve](#pixeldissolve) | `PixelDissolveProps`                           | Interactive text, image or SVG canvas                  |
| `<ArieDot />`                   | `size`, `color`, `className`, `style`          | Fixed dot that follows the pointer via `useArieMotion` |
| `<Arie />`                      | `space?: 'client' \| 'page' \| 'screen'`       | Renders `x, y`                                         |
| `<ArieCursorPosition />`        | —                                              | Padded `X:`/`Y:` readout                               |
| `<AriePosition />`              | —                                              | JSON `{ x, y }`                                        |

### ElasticInk

Use a client component to stretch the outline and inner openings of a word or mark near the pointer. Press or touch to increase the effect. The shared Arie loop sleeps once the spring settles. Leaving restores the original drawing. Reduced motion keeps it static.

```tsx
import { ElasticInk } from 'arie-js';

<ElasticInk text="arie" radius={175} strength={0.55} stiffness={420} />
<ElasticInk
  path="M50 5 A45 45 0 1 1 49.99 5 Z"
  viewBox={[0, 0, 100, 100]}
  alt="Disc"
/>
```

- Choose single-line `text` with an optional canvas `font` shorthand (default `900 320px Arial, sans-serif`), or a filled SVG `path` with `viewBox={[minX, minY, width, height]}` and `alt`. Supply positive dimensions. Text defaults to its own accessible label.
- `radius` sets the affected distance in the 1000 × 750 drawing (1–500, default 175). `strength` controls expansion (0–0.88, default 0.56). Higher `stiffness` follows the pointer faster (80–1000, default 420).
- The responsive 4:3 canvas fits the artwork automatically. Set a solid `color` (default `#141414`) and use `className` or `style` to set the background. The renderer samples a cached raster, so large displays may soften the edges.

### Liquid

Wrap transparent artwork in a layer with a nonzero size. Keep the background outside the wrapper so the filter can see gaps. The original artwork renders over the connections to keep text and small details sharp.

```tsx
import { BadgeTrail, Liquid } from 'arie-js';

export function Example() {
  return (
    <Liquid mode="spot" radius={120} strength={80} blur={16} threshold={55}>
      <BadgeTrail style={{ background: 'transparent' }} />
    </Liquid>
  );
}
```

The example shows the defaults. `spot` follows the pointer with a soft edge. `goo` treats the entire layer and ignores radius. Radius and blur are in pixels. Strength controls how much blurred artwork enters the threshold calculation from 0 to 100%. Lower the threshold (1–100%) to bridge wider gaps. Very high blur can wash out thin shapes. Set `enabled={false}`, strength or blur to zero to bypass processing. The wrapper accepts `className` and `style` and owns its CSS filter when enabled.

For SVG, put `<LiquidFilter id="ink" center={{ x, y }} />` in `<defs>` and set `filter="url(#ink)"` on the artwork group. Supply a unique ID and local SVG coordinates for Spot. The mask uses an embedded SVG image and requires data images to be allowed by the page's content security policy.

### LiquidInk

```tsx
'use client';

import { LiquidInk } from 'arie-js';

export default function Example() {
  return (
    <LiquidInk
      text="arie"
      radius={175}
      gooeyness={0.65}
      softness={0.12}
      stiffness={420}
      damping={28}
    />
  );
}
```

Use the same text or SVG path inputs, solid color, canvas sizing and radius as [ElasticInk](#elasticink). A spring follows the pointer and changes the local blur of the ink silhouette. Nearby strokes fuse as the gap fills. Press or touch to increase the effect. Leaving restores the original. Reduced motion keeps the source static.

- `gooeyness` (0–1, default 0.65) controls merging. Zero preserves the drawing.
- `softness` (0–1, default 0.12) feathers the outline. At low values the renderer narrows the antialiasing band as blur increases, keeping merged edges crisp. Thin strokes and small openings can disappear at high settings.
- `stiffness` (80–1000, default 420) controls response speed. `damping` (4–80, default 28) controls how quickly the spring settles.

### ArieFluidType

```tsx
import { ArieFluidType, SlitScan, Chladni } from 'arie-js';

export function Studies() {
  return (
    <>
      <ArieFluidType text="ARIE" style={{ background: '#ffdc32' }} />
      <SlitScan src="/motion.webm" axis="vertical" history={1200} />
      <Chladni frequency={[3, 7]} particles={12000} />
    </>
  );
}
```

All three components render responsive 4:3 canvases. Use them in a client component. Each accepts `style`, `className` and an accessible `alt` label. They share the Arie bus, suspend outside the viewport and show a static composition under reduced motion. No additional packages or stylesheets are required.

Pass a short, single-line `text` string. It doubles as the default accessible label. The renderer fits the lettering to an 800 × 600 canvas and samples the edges of the glyphs. Move close to pull out spikes and press for more stretch. For a custom font, load the face in your app before use.

- `fontFamily` defaults to `Arial, sans-serif`, `fontWeight` to 900 and `color` to `#141414`.
- `radius` sets reach in canvas units (1–800, default 210). `strength` sets pull (0–2, default 1). Higher `viscosity` adds lag (0–1, default 0.45).

### SlitScan

Omit `src` for the built-in striped sphere. Pass a browser-playable video URL for muted, looping footage cropped to fill 480 × 360. A load or playback error calls `onError(error)` if supplied and switches to the sphere. Use an appropriate `alt` for your footage.

- `axis` sets strip orientation (`vertical` by default or `horizontal`). Move right for vertical strips or down for horizontal strips to increase the delay.
- `slices` defaults to 96 and is limited to the pixel count along the scan direction. `history` sets the maximum delay in milliseconds (0–1500, default 1200). Outside the canvas the delay returns to 72% of this value.
- Use `paused` to hold the composition and pause playback. Reduced motion shows an undistorted still. Video history fills during playback, keeping up to 46 frames at approximately 30 samples per second (about 30 MiB of raw pixel data per full buffer). The sphere calculates each strip directly.

### TileField

```tsx
import { TileField } from 'arie-js';

<TileField text="Arie.js" columns={260} radius={140} fade={0.8} />;
```

A transparent 1344 × 420 canvas fits a short line of text to a grid. Four waves enlarge and tint the squares. Moving a pointer or dragging a finger leaves a soft trail that widens with speed. Reduced motion freezes the wave and disables the brush.

- `columns` defaults to 320 (48–480). Lower values make the squares larger.
- `speed` defaults to 1 (0–5). Zero freezes the wave while retaining the brush.
- `radius` defaults to 125 canvas units. Zero disables the brush. `fade` defaults to 0.8 seconds (0.05–5) for the trail to lose 95% of its intensity.
- `color` sets the resting squares (default `#85878e`). `hue` sets the accent in degrees (default 222).
- `fontFamily` defaults to `Arial, sans-serif` and `fontWeight` to 700. The image label defaults to `text`. Override it with `alt` and style the canvas with `className` or `style`.

### Chladni

Grains converge on the nodal lines of two superimposed standing waves. Move across the plate to adjust both modes. Leaving restores the initial frequencies and lets the grains settle. This is a visual approximation of a vibrating plate.

- `frequency` accepts two mode numbers (1–16 each, default `[3, 7]`). Choose distinct values because equal modes cancel the pattern.
- `particles` sets the grain count (0–30000, default 12000). Use fewer on slower devices. `amplitude` controls how far the pointer shifts the modes (0–3, default 1).
- `color` defaults to `#fff9e7`. Override the dark background with `style={{ background: '...' }}`.

### BadgeTrail

[Badge Trail by Arlan Marat](https://design.how/vault/badge-trail) adapted for Arie’s shared frame loop. Each badge is an HTML span. Words resolve from left to right and faster motion increases saturation. Outlined badges show live pointer readings immediately.

```tsx
import { BadgeTrail } from 'arie-js';

export function Terms() {
  return <BadgeTrail theme="tide" variant="pill" dropMs={60} />;
}
```

- `theme` selects a gradient palette. The default `"spectrum"` cycles the full hue wheel. `"sunset"` moves between pink and gold. `"tide"` moves between mint and violet. Faster movement makes the gradients more saturated.
- `variant` selects `"rounded"` (default, 3 px), `"pill"` or `"square"`. Changing either visual prop restyles existing badges without restarting the trail, including when paused. Both apply to reduced-motion labels. Import `BadgeTrailTheme` and `BadgeTrailVariant` for typed controls.
- `telemetry` mixes in a reading every seven moving pointer badges. It defaults to true with the built-in vocabulary and false with custom words. Set it explicitly to override either default. Stops, idle animation and reduced-motion labels stay word-only.
- `words` accepts a readonly list of short labels. Blank entries are ignored. Omitting the list or passing no usable words enables [seven gesture vocabularies](../recipes/badge-trail.md). Each group shuffles independently. Supplying a list replaces gesture selection with a single shuffled pool. Changing the vocabulary resets the trail.
- `dropMs` sets the minimum interval (16–1000 ms, default 45). `minTravel` sets the minimum distance (1–300 design pixels, default 14). A sudden stop after fast movement can place one final badge without additional travel. Turns, shakes and stops try nearby rows before skipping an overlapping badge. `maxLive` caps the count (1–64, default 22).
- `ghost` defaults to true. The idle path runs before interaction and resumes 600 ms after the pointer leaves. Set it to false for pointer input only. `paused` freezes playback. Reduced motion shows up to four static labels.
- Use `alt` for the accessible name and `className` or `style` for presentation. The white stage defaults to 1344 / 620. Lengths scale proportionally above 600 px wide. Use a monospace font and short labels for accurate placement. See the [playground recipe](../recipes/badge-trail.md).

### SlideStack

Five blocks slide between two stops. A filled outline connects their outer corners and changes color with speed and pointer proximity. Adapted from [Slide Stack by Arlan Marat](https://design.how/vault/slide-stack) for the shared Arie frame loop.

```tsx
import { SlideStack } from 'arie-js';

export function Wave() {
  return <SlideStack stagger={-0.083} traverse={0.306} dwell={0.316} />;
}
```

- `stagger` offsets adjacent rows by a fraction of a cycle (−0.5 to 0.5, default −0.083). Positive values reverse the sequence.
- `traverse` sets seconds per move (0.05–10, default 0.306). `dwell` sets seconds at each stop (0–10, default 0.316). One cycle includes two moves and two stops.
- `pull` controls pointer attraction (0–0.06, default 0.028). Zero disables displacement while preserving the color response.
- `ground` and `block` accept canvas colors (defaults `#dedede` and `#191919`). Use six-digit hex for `accent` (default and fallback `#f0461e`). Set `leftLabel` and `rightLabel` to replace LEFT and RIGHT, or pass empty strings to hide them.
- Set `paused` to hold the current frame. Reduced motion shows the starting pose. Playback suspends offscreen and in hidden tabs.
- Use `alt` for the accessible name, `className` for styling and `style={{ aspectRatio: '4 / 3' }}` to match the playground. The default ratio is 1344 / 620.

### Orbit

[Orbit](https://design.how/vault/orbit) by Arlan Marat, adapted for Arie’s shared frame loop. The default `scene="sphere"` simulates 26 cursors. The [Cursors](https://design.how/vault/cursors) scene simulates three collaborators on independent elliptical paths around a frosted word. It does not connect to a presence service.

```tsx
import { Orbit } from 'arie-js';

const team = [
  ['Jo', '#6941c6'],
  ['Ash', '#ba3b25'],
  ['Leo', '#147666'],
] as const;

export function Team() {
  return (
    <Orbit cursors={team} speed={0.8} ringColor="#6941c6" alt="Team cursors" />
  );
}
```

Use `<Orbit scene="cursors" word="Together" />` to change scenes. The word defaults to “Multiplayer”. Keep it short so it stays legible. Each cursor casts a colored glow and eases away from the pointer. Drag and release to spin the paths. The same speed, force, friction and pause controls apply in both scenes.

- Omit `cursors` for the scene defaults. Each entry pairs a short name with a CSS color. Keep the array stable across renders because replacing it rebuilds the scene.
- `speed` scales automatic spin (0–3, default 1). At zero, the ring and tilt still move. `force` sets pointer repulsion (0–12, default 5.2). Higher `friction` shortens a throw (0.1–6, default 1.25).
- `ringColor` applies to the sphere only and defaults to `#6B3EB5`. The canvas inherits its font and fills the available width at 1344 / 620. Use `style={{ aspectRatio: '4 / 3' }}` for a taller stage. Use `className` for styling and `alt` for its accessible name.
- Set `paused` to freeze the scene. Reduced motion displays a still. Rendering suspends offscreen and in hidden tabs.

### ThermalTrail

```tsx
import { ThermalTrail } from 'arie-js';

export function Examples() {
  return (
    <>
      <ThermalTrail />
      <ThermalTrail src="/kit-k-black.svg" viewBox={[0, 0, 320, 346.402]} />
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
| `path`               | omitted            | A filled SVG path’s `d` string. Takes precedence over `src`.                               |
| `src`                | omitted            | URL of a transparent black silhouette. Set `viewBox` to match the file.                    |
| `viewBox`            | `[0, 0, 100, 100]` | Source coordinates as `[minX, minY, width, height]`. Use positive dimensions.              |
| `radius`             | 37                 | Trail width and reach.                                                                     |
| `spread`             | 24                 | Distance that pigment spreads from each dot or edge.                                       |
| `stiffness`          | 380                | Higher values make the spring chain follow more quickly.                                   |
| `size`               | 7.2                | Dot radius or relative path scale. The demo uses 4–9.                                      |
| `alt`                | Interaction hint   | Accessible canvas label. Use an empty string for decoration.                               |
| `className`, `style` | unset              | Applied to the responsive 4:3 wrapper. Set its width or max-width to control display size. |

With SVG artwork, the moving black core and the mark share a blur and alpha threshold. They join as the pointer approaches. The original artwork stays sharp above the blend. When the pointer leaves, the core shrinks away and the filter switches off. The ring keeps its original behavior.

The 336 × 252 heat field caches up to 1,024 edge samples per shape and size. For `path`, bake transforms into the path coordinates. For `src`, use a same-origin or CORS-enabled file with a transparent background. The image’s alpha channel defines the edges, including interior cutouts. Match the source aspect ratio in `viewBox` so the sampled edges line up. Keep the wrapper at 4:3. Touch gestures on the canvas are reserved for brushing.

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

## createBadgeSimulation

Import `createBadgeSimulation` from `arie-js` to simulate the built-in gesture vocabulary without React or a DOM. The [After Effects exporter](../recipes/after-effects.md) uses it to replay a recording deterministically.

```ts
import { createBadgeSimulation } from 'arie-js';

const step = createBadgeSimulation({
  width: 560,
  height: 420,
  seed: 137,
  theme: 'spectrum',
  dropMs: 45,
  minTravel: 14,
  maxLive: 22,
  telemetry: true,
});
const badges = step({ x: 120, y: 90, speed: 350, down: false });
step(null);
```

Each call advances 1/60 second. Supply stage coordinates in pixels and speed in pixels per second. Pass `null` after the pointer leaves to let existing labels fade. Each snapshot gives the birth time in milliseconds, center, dimensions, scale, rotation in degrees, opacity, final and scrambled text, outline flag and HSL palette values. Instantiate again with the same integer seed, settings and input samples to restart. There is no idle path.
