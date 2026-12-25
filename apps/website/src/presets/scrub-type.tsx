'use client';

import { useArieVars } from 'arie-js';
import { useRef, type CSSProperties } from 'react';
import type { Params, Preset } from './types';

const WORD = 'MOTION';

export function ScrubStage({ params }: { params: Params }) {
  const ref = useRef<HTMLDivElement>(null);
  useArieVars(ref, { scroll: true, smooth: params.smooth });
  const letters = [...WORD];
  return (
    <div
      ref={ref}
      className="scrub stage-center"
      style={
        {
          '--rise': params.rise,
          '--spin': params.spin,
          '--track': params.track,
          '--skew': params.skew,
          '--count': letters.length,
        } as CSSProperties
      }
    >
      <p className="scrub__word" aria-label={WORD}>
        {letters.map((ch, i) => (
          <span key={i} aria-hidden style={{ '--i': i } as CSSProperties}>
            {ch}
          </span>
        ))}
      </p>
      <div className="scrub__meter" aria-hidden>
        <span />
      </div>
    </div>
  );
}

const css = (p: Params) => `/* const ref = useRef(null);
   useArieVars(ref, { scroll: true, smooth: ${p.smooth} }); */
.scrub {
  --rise: ${p.rise};
  --spin: ${p.spin};
  --track: ${p.track};
  --skew: ${p.skew};
  --count: ${WORD.length};
  /* --arie-progress: 0 entering at the bottom → 1 leaving at the top */
  --t: calc(var(--arie-progress, 0.5) - 0.5);
  --dist: max(var(--t), -1 * var(--t));
}

.scrub__word {
  /* --arie-scroll-velocity: smoothed px/s */
  transform: skewY(
    calc(clamp(-14, var(--arie-scroll-velocity, 0) * var(--skew) * -1, 14) * 1deg)
  );
}

.scrub__word span {
  --offset: calc(var(--i) - (var(--count) - 1) / 2);
  display: inline-block;
  margin-inline: calc(var(--dist) * var(--track) * 1em);
  opacity: calc(1 - var(--dist) * 1.1);
  transform:
    translateY(calc(var(--t) * var(--offset) * var(--rise) * 1px))
    rotate(calc(var(--t) * var(--offset) * var(--spin) * 1deg));
}`;

export const scrubPreset: Preset = {
  id: 'scrub',
  title: 'Scroll type',
  kicker: 'Scroll progress → CSS',
  description:
    'The section publishes its own scroll progress and the page’s scroll velocity as CSS variables. Every letter is positioned in pure CSS from --arie-progress; velocity adds a skew while you fling the page.',
  signals: ['target.progress', 'scroll.velocity', '--arie-progress', 'smooth'],
  hint: 'Scroll the page · fling for skew',
  params: [
    {
      key: 'rise',
      label: 'Rise',
      type: 'range',
      min: 0,
      max: 240,
      step: 1,
      unit: 'px',
    },
    {
      key: 'spin',
      label: 'Spin',
      type: 'range',
      min: 0,
      max: 90,
      step: 1,
      unit: '°',
    },
    {
      key: 'track',
      label: 'Tracking',
      type: 'range',
      min: 0,
      max: 1.2,
      step: 0.01,
      unit: 'em',
    },
    {
      key: 'skew',
      label: 'Velocity skew',
      type: 'range',
      min: 0,
      max: 0.03,
      step: 0.001,
    },
    {
      key: 'smooth',
      label: 'Smoothing',
      type: 'range',
      min: 0,
      max: 30,
      step: 1,
    },
  ],
  defaults: { rise: 120, spin: 24, track: 0.4, skew: 0.008, smooth: 10 },
  Stage: ScrubStage,
  exportJsx: p => `'use client';
import { useRef, type CSSProperties } from 'react';
import { useArieVars } from 'arie-js';

export function ScrubType({ word = '${WORD}' }) {
  const ref = useRef<HTMLDivElement>(null);
  useArieVars(ref, { scroll: true, smooth: ${p.smooth} });

  return (
    <div ref={ref} className="scrub" style={{ '--count': word.length } as CSSProperties}>
      <p className="scrub__word" aria-label={word}>
        {[...word].map((ch, i) => (
          <span key={i} aria-hidden style={{ '--i': i } as CSSProperties}>{ch}</span>
        ))}
      </p>
    </div>
  );
}`,
  exportCss: css,
};
