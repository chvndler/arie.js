'use client';

import { ArieDot, useArieEffect } from 'arie-js';
import { useRef } from 'react';
import { SIGNALS, signalById, type SignalId } from '@/lib/signals';
import { Eye } from '@/presets/gaze';
import { useSignalArm } from './signal-arm';

const FORMAT: Record<SignalId, (value: number) => string> = {
  u: value => value.toFixed(3),
  v: value => value.toFixed(3),
  angle: value => `${value.toFixed(1)}°`,
  speed: value => `${Math.round(value)} px/s`,
  pressure: value => value.toFixed(2),
  scroll: value => value.toFixed(3),
};

function Readout() {
  const cells = useRef<(HTMLElement | null)[]>([]);
  const { armed, arm } = useSignalArm();
  useArieEffect(frame => {
    SIGNALS.forEach((signal, index) => {
      const cell = cells.current[index];
      if (cell) cell.textContent = FORMAT[signal.id](signal.read(frame));
    });
  });
  return (
    <div className="readout-wrap">
      <dl className="readout" aria-label="Live ARIE signals">
        {SIGNALS.map((signal, index) => (
          <div
            key={signal.id}
            className={armed === signal.id ? 'is-armed' : undefined}
          >
            <dt>
              <button
                type="button"
                aria-pressed={armed === signal.id}
                onClick={() => arm(signal.id)}
              >
                {signal.label}
              </button>
            </dt>
            <dd
              ref={element => {
                cells.current[index] = element;
              }}
            >
              —
            </dd>
          </div>
        ))}
      </dl>
      <p className="readout__hint" aria-live="polite">
        {armed ? (
          <>
            <strong>{signalById(armed).label}</strong> armed. Press “Use {armed}
            ” on a control, or pick it from the control’s menu.
          </>
        ) : (
          'Click a value to drive a control in the lab.'
        )}
      </p>
    </div>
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
