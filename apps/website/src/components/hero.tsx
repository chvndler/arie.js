'use client';

import { ArieDot, useArieEffect, type ArieFrame as Frame } from 'arie-js';
import { useRef } from 'react';
import { Eye } from '@/presets/gaze';

const READOUT = [
  ['u', (f: Frame) => f.pointer.u.toFixed(3)],
  ['v', (f: Frame) => f.pointer.v.toFixed(3)],
  ['angle', (f: Frame) => `${f.pointer.angle.toFixed(1)}°`],
  ['speed', (f: Frame) => `${Math.round(f.pointer.speed)} px/s`],
  ['pressure', (f: Frame) => f.pointer.pressure.toFixed(2)],
  ['scroll', (f: Frame) => f.scroll.progress.toFixed(3)],
] as const;

function Readout() {
  const cells = useRef<(HTMLElement | null)[]>([]);
  useArieEffect(frame => {
    READOUT.forEach(([, read], i) => {
      const el = cells.current[i];
      if (el) el.textContent = read(frame);
    });
  });
  return (
    <dl className="readout" aria-label="Live ARIE signals">
      {READOUT.map(([label], i) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd
            ref={el => {
              cells.current[i] = el;
            }}
          >
            —
          </dd>
        </div>
      ))}
    </dl>
  );
}

const EYES = Array.from({ length: 14 }, (_, i) => i);

export function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <ArieDot size={8} className="site-dot" />
      <div className="hero__eyes" aria-hidden>
        {EYES.map(i => (
          <Eye
            key={i}
            size={i % 5 === 2 ? 132 : i % 3 === 0 ? 104 : 84}
            travel={0.24}
            stiffness={180 + (i % 4) * 40}
            damping={14 + (i % 3) * 3}
            needle={i === 6 ? 1 : 0}
            blink={1}
          />
        ))}
      </div>
      <div className="hero__copy">
        <p className="kicker">arie-js · v2</p>
        <h1 id="hero-title" className="hero__title">
          Spatial input
          <br />
          for motion design.
        </h1>
        <p className="hero__lede">
          One requestAnimationFrame signal bus for pointer, scroll and element
          targets — with springs, parallax, magnetics and scroll scrubbing that
          land as transforms and <code>--arie-*</code> CSS variables.
        </p>
        <div className="hero__actions">
          <a className="button button--primary" href="#lab">
            Open the lab
          </a>
          <code className="install">pnpm add arie-js</code>
        </div>
      </div>
      <Readout />
    </section>
  );
}
