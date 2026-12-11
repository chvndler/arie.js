# Gaze field (eye tracking)

Each eye is its own target. ARIE gives you the angle and distance from each eye's centre in the same frame, and a 2D spring eases the iris toward the pointer.

```tsx
import { useRef } from 'react';
import { mapRange, toRadians, useArieMotion, useArieSpring2D } from 'arie-js';

export function Eye({ size = 96, travel = 0.22 }) {
  const eye = useRef<HTMLDivElement>(null);
  const iris = useRef<HTMLDivElement>(null);
  const gaze = useArieSpring2D(undefined, { stiffness: 220, damping: 18 });

  useArieMotion(
    iris,
    ({ frame, target }) => {
      if (!target) return;
      const reach = frame.pointer.inside
        ? mapRange(target.distance, 0, size * 2.5, 0, size * travel)
        : 0;
      const a = toRadians(target.angle);
      const { x, y } = gaze.step(frame.dt, {
        x: Math.cos(a) * reach,
        y: Math.sin(a) * reach,
      });
      return {
        transform: { x, y, scale: 1 + frame.pointer.pressure * 0.35 },
        active: !gaze.resting,
      };
    },
    { target: eye } // measure the eye, move the iris
  );

  return (
    <div ref={eye} className="eye" style={{ width: size, height: size }}>
      <div ref={iris} className="eye__iris" />
    </div>
  );
}
```

## The v1 "needle" tracker

The original ARIE demo rotated a bar toward the cursor. With targets it's one line, `transform: { rotate: target.angle }`. To spring it without spinning the long way round at 0°/360°, step toward the shortest delta:

```ts
const delta = ((((target.angle - spin.value) % 360) + 540) % 360) - 180;
const angle = spin.step(frame.dt, spin.value + delta);
```

## CSS-only variant

```tsx
useArieVars(eyeRef, { smooth: 12 });
```

```css
.eye__iris {
  transform: translate(
    calc(clamp(-1, var(--arie-nx), 1) * 20px),
    calc(clamp(-1, var(--arie-ny), 1) * 20px)
  );
}
```

## Knobs

- **Travel** is the maximum iris offset as a fraction of the eye size.
- **Stiffness/damping** set the spring. Low damping gives googly eyes.
- **Blink**: a second spring on a lid element, targeting `frame.pointer.down ? 1 : 0` as `scaleY`.
