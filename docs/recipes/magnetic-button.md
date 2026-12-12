# Magnetic button

`magnetic()` returns a pull toward the pointer inside a radius, easing to zero at the edge. A spring smooths it.

The important detail: **measure a static wrapper, move the button.** `getBoundingClientRect()` includes transforms, so measuring the moving button would feed its own offset back into the math.

```tsx
import { useMemo, useRef, type ReactNode } from 'react';
import { createSpring2D, magnetic, useArieMotion } from 'arie-js';

export function MagneticButton({ children }: { children: ReactNode }) {
  const zone = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const pull = useMemo(
    () => createSpring2D({ x: 0, y: 0 }, { stiffness: 260, damping: 16 }),
    []
  );

  useArieMotion(
    button,
    ({ frame, target }) => {
      if (!target) return;
      const m = magnetic(frame.pointer, target.rect, {
        radius: 140,
        strength: 0.4,
      });
      const { x, y } = frame.reducedMotion
        ? { x: 0, y: 0 }
        : pull.step(frame.dt, frame.pointer.inside ? m : { x: 0, y: 0 });
      return {
        transform: {
          x,
          y,
          scale: target.down && !frame.reducedMotion ? 0.9 : 1,
        },
        vars: { pull: m.active },
        active: !frame.reducedMotion && !pull.resting,
      };
    },
    { target: zone }
  );

  return (
    <div ref={zone} className="magnet__zone">
      <button ref={button} className="magnet__button">
        {children}
      </button>
    </div>
  );
}
```

```css
.magnet__button {
  background: color-mix(
    in oklab,
    #aff005 calc(var(--arie-pull, 0) * 100%),
    #1cdb88
  );
  transition: background 200ms ease;
  will-change: transform;
}
```

## Depth

Move the label at a fraction of the button's offset for a layered feel:

```ts
label.style.transform = toTransform({ x: x * 0.45, y: y * 0.45 });
```

`target.down` is true only for presses that started inside the zone, so dragging in from outside doesn't trigger the pressed state.
