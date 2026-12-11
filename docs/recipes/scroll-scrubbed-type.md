# Scroll-scrubbed type

The section publishes its own scroll progress (`--arie-progress`, 0 entering at the bottom → 1 leaving at the top) and the page's scroll velocity. Each letter is positioned entirely in CSS, so there's no JavaScript per letter.

```tsx
import { useRef, type CSSProperties } from 'react';
import { useArieVars } from 'arie-js';

export function ScrubType({ word = 'MOTION' }) {
  const ref = useRef<HTMLDivElement>(null);
  useArieVars(ref, { scroll: true, smooth: 10 });
  return (
    <div
      ref={ref}
      className="scrub"
      style={{ '--count': word.length } as CSSProperties}
    >
      <p className="scrub__word" aria-label={word}>
        {[...word].map((ch, i) => (
          <span key={i} aria-hidden style={{ '--i': i } as CSSProperties}>
            {ch}
          </span>
        ))}
      </p>
    </div>
  );
}
```

```css
.scrub {
  --rise: 120;
  --spin: 24;
  --track: 0.4;
  --skew: 0.008;
  --t: calc(var(--arie-progress, 0.5) - 0.5); /* −0.5 … 0.5, 0 when centred */
  --dist: max(var(--t), -1 * var(--t)); /* |t| */
}
.scrub__word {
  transform: skewY(
    calc(
      clamp(-14, var(--arie-scroll-velocity, 0) * var(--skew) * -1, 14) * 1deg
    )
  );
}
.scrub__word span {
  --offset: calc(var(--i) - (var(--count) - 1) / 2);
  display: inline-block;
  margin-inline: calc(var(--dist) * var(--track) * 1em);
  opacity: calc(1 - var(--dist) * 1.1);
  transform: translateY(calc(var(--t) * var(--offset) * var(--rise) * 1px))
    rotate(calc(var(--t) * var(--offset) * var(--spin) * 1deg));
}
```

## Variations

- **Pinned sections**: make the section `300vh` tall with a `position: sticky` child and use `--arie-sticky` instead of `--arie-progress`.
- **Document progress**: `useArieFrame(f => f.scroll.progress)`, or `--arie-scroll-progress` with `scroll: true`.
- `smooth` eases the vars toward their targets, which softens trackpad jitter. `0` makes them exact.
