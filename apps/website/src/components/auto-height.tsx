'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';

// Measure the natural child, never the box that's transitioning. CSS can then
// reverse an unfinished transition from its current height without a jump.
export function AutoHeight({ children }: { children: ReactNode }) {
  const content = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const inner = content.current;
    const outer = inner?.parentElement;
    if (!inner || !outer) return;
    let width = inner.offsetWidth;
    outer.style.height = inner.getBoundingClientRect().height + 'px';
    const observer = new ResizeObserver(([entry]) => {
      const { width: next, height } = entry.contentRect;
      // Don't chase the viewport during responsive reflow.
      outer.toggleAttribute('data-resizing', Math.round(next) !== width);
      width = Math.round(next);
      outer.style.height = height + 'px';
    });
    observer.observe(inner);
    return () => observer.disconnect();
  }, []);
  return (
    <div className="auto-height">
      <div ref={content}>{children}</div>
    </div>
  );
}
