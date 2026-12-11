# Parallax stack

The stage turns the pointer into a spring-smoothed −1…1 offset and publishes it as `--arie-px` / `--arie-py`. Each layer multiplies the offset by its own `--depth` in CSS, and the stack tilts in 3D.

```tsx
import { useMemo, useRef, type CSSProperties } from 'react';
import { clamp, createSpring2D, useArieMotion } from 'arie-js';

export function ParallaxStack({ layers = 6 }) {
  const stage = useRef<HTMLDivElement>(null);
  const spring = useMemo(
    () => createSpring2D({ x: 0, y: 0 }, { stiffness: 120, damping: 20 }),
    []
  );

  useArieMotion(stage, ({ frame, target }) => {
    if (!target) return;
    const goal = target.hover
      ? { x: clamp(target.nx, -1, 1), y: clamp(target.ny, -1, 1) }
      : { x: 0, y: 0 };
    const p = spring.step(frame.dt, goal);
    return { vars: { px: p.x, py: p.y }, active: !spring.resting };
  });

  return (
    <div ref={stage} className="stack">
      <div className="stack__inner">
        {Array.from({ length: layers }, (_, i) => (
          <div
            key={i}
            className="stack__layer"
            style={{ '--depth': i / (layers - 1) } as CSSProperties}
          />
        ))}
      </div>
    </div>
  );
}
```

```css
.stack {
  --range: 60;
  --tilt: 12;
  perspective: 1200px;
}
.stack__inner {
  transform-style: preserve-3d;
  transform: rotateX(calc(var(--arie-py, 0) * var(--tilt) * -1deg))
    rotateY(calc(var(--arie-px, 0) * var(--tilt) * 1deg));
}
.stack__layer {
  position: absolute;
  inset: 0;
  margin: auto;
  transform: translate3d(
    calc(var(--arie-px, 0) * var(--depth) * var(--range) * 1px),
    calc(var(--arie-py, 0) * var(--depth) * var(--range) * 1px),
    calc(var(--depth) * 120px)
  );
}
```

## Variations

- **Viewport parallax**: use `frame.pointer.nx/ny` (or `useArieVars(ref, { pointer: true, smooth: 8 })` and `--arie-pointer-nx`) so layers react everywhere on the page.
- **Scroll parallax**: add `target.progress` to the Y offset: `parallax(target.progress - 0.5, depth, 200)`.
- `parallax(input, depth, range)` is the same multiplication done in JS.
