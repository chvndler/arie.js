# Cursor trail

A chain of 2D springs where each dot chases the one ahead. One frame callback steps every spring and writes every transform, so React never re-renders.

```tsx
import { useMemo, useRef } from 'react';
import { createSpring2D, toTransform, useArieMotion } from 'arie-js';

const COUNT = 18;
const SIZE = 28;

export function CursorTrail() {
  const stage = useRef<HTMLDivElement>(null);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const springs = useMemo(
    () =>
      Array.from({ length: COUNT }, () =>
        createSpring2D({ x: 0, y: 0 }, { stiffness: 420, damping: 28 })
      ),
    []
  );

  useArieMotion(stage, ({ frame, target }) => {
    if (!target) return;
    let lead = { x: target.x, y: target.y }; // pointer relative to the stage
    let active = false;
    springs.forEach((spring, i) => {
      if (frame.reducedMotion) {
        spring.x.set(lead.x);
        spring.y.set(lead.y);
      }
      const p = spring.step(frame.dt, lead);
      const el = dots.current[i];
      if (el)
        el.style.transform = toTransform({
          x: p.x - SIZE / 2,
          y: p.y - SIZE / 2,
          scale: 1 - (i / COUNT) * 0.8,
        });
      lead = p;
      active ||= !spring.resting;
    });
    return { vars: { hover: target.hover }, active }; // --arie-hover fades dots in CSS
  });

  return (
    <div ref={stage} className="trail">
      {springs.map((_, i) => (
        <span
          key={i}
          ref={el => {
            dots.current[i] = el;
          }}
          className="trail__dot"
        />
      ))}
    </div>
  );
}
```

```css
.trail {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  touch-action: none;
}
.trail__dot {
  position: absolute;
  top: 0;
  left: 0;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: #242526;
  opacity: var(--arie-hover, 0);
  transition: opacity 240ms ease;
  will-change: transform;
}
```

## Velocity stretch

Stretch the head dot along its own spring velocity:

```ts
const speed = Math.hypot(spring.x.velocity, spring.y.velocity);
toTransform({
  x,
  y,
  rotate: toDegrees(Math.atan2(spring.y.velocity, spring.x.velocity)),
  scaleX: 1 + Math.min(speed / 1600, 1.6) * 0.6,
});
```

For a page-wide trail, use `useArieEffect` with `frame.pointer.x/y` and `position: fixed` dots.
