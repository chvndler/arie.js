'use client';

import { useArieBus, useArieEffect, type ArieFrame as Frame } from 'arie-js';
import { useEffect, useRef } from 'react';

const READOUT = [
  ['x', (f: Frame) => Math.round(f.pointer.x) + ' px'],
  ['y', (f: Frame) => Math.round(f.pointer.y) + ' px'],
  ['angle', (f: Frame) => `${f.pointer.angle.toFixed(1)}°`],
  ['speed', (f: Frame) => `${Math.round(f.pointer.speed)} px/s`],
  ['pressure', (f: Frame) => f.pointer.pressure.toFixed(2)],
  ['scroll', (f: Frame) => f.scroll.progress.toFixed(3)],
] as const;

export function Readout() {
  const cells = useRef<(HTMLElement | null)[]>([]);
  const bus = useArieBus();
  // Adjust and code tabs change the scroll range without a window resize.
  useEffect(() => {
    const observer = new ResizeObserver(() => bus.invalidate());
    observer.observe(document.body);
    return () => observer.disconnect();
  }, [bus]);
  useArieEffect(frame => {
    READOUT.forEach(([, read], i) => {
      const el = cells.current[i];
      const next = read(frame);
      if (el && el.textContent !== next) el.textContent = next;
    });
  });
  return (
    <dl className="readout type-caption" aria-label="Live arie.js signals">
      {READOUT.map(([label], i) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd
            ref={el => {
              cells.current[i] = el;
            }}
          >
            None
          </dd>
        </div>
      ))}
    </dl>
  );
}
