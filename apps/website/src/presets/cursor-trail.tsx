'use client';

import { liquidDefaults, liquidOptions, liquidProps } from './liquid';
import { cursorStep } from '../motion/trails';
import { Liquid, toTransform, useArieMotion } from 'arie-js';
import { useMemo, useRef, type CSSProperties } from 'react';
import type { Params, Preset } from './types';

export function TrailStage({ params }: { params: Params }) {
  const { count, size, stiffness, damping, falloff, stretch } = params;
  const stageRef = useRef<HTMLDivElement>(null);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const step = useMemo(
    () => cursorStep({ count, stiffness, damping, falloff, stretch }),
    [count, stiffness, damping, falloff, stretch]
  );
  useArieMotion(stageRef, ({ frame, target }) => {
    if (!target) return;
    const state = step(frame.dt, target, frame.reducedMotion);
    state.dots.forEach(({ x, y, rotate, scaleX, scaleY }, i) => {
      const el = dots.current[i];
      if (el)
        el.style.transform = toTransform({
          x: x - size / 2,
          y: y - size / 2,
          rotate,
          scaleX,
          scaleY,
        });
    });
    return { vars: { hover: target.hover }, active: state.active };
  });

  return (
    <div
      ref={stageRef}
      className="trail"
      style={{ '--dot': `${size}px` } as CSSProperties}
    >
      <Liquid className="trail__liquid" {...liquidOptions(params)}>
        {Array.from({ length: count }, (_, i) => (
          <span
            key={i}
            ref={el => {
              dots.current[i] = el;
            }}
            className="trail__dot"
            style={{ '--k': i / Math.max(1, count - 1) } as CSSProperties}
          />
        ))}
      </Liquid>
      <p className="trail__label">trail</p>
    </div>
  );
}

export const trailPreset: Preset = {
  id: 'trail',
  title: 'Cursor trail',
  kicker: 'Chained springs',
  description:
    'A chain of 2D springs where each dot chases the one ahead. The head stretches along its own velocity. One frame callback writes every transform — React never re-renders.',
  signals: [
    'target.x',
    'target.y',
    'target.hover',
    'createSpring2D',
    'toTransform',
  ],
  hint: 'Draw inside the stage',
  params: [
    {
      key: 'count',
      label: 'Dots',
      type: 'range',
      min: 3,
      max: 40,
      step: 1,
      drive: false,
    },
    {
      key: 'size',
      label: 'Size',
      type: 'range',
      min: 6,
      max: 64,
      step: 1,
      unit: 'px',
    },
    {
      key: 'stiffness',
      label: 'Stiffness',
      type: 'range',
      min: 40,
      max: 900,
      step: 10,
      drive: false,
    },
    {
      key: 'damping',
      label: 'Damping',
      type: 'range',
      min: 4,
      max: 60,
      step: 1,
      drive: false,
    },
    {
      key: 'falloff',
      label: 'Taper',
      type: 'range',
      min: 0,
      max: 1,
      step: 0.01,
    },
    {
      key: 'stretch',
      label: 'Velocity stretch',
      type: 'range',
      min: 0,
      max: 1.5,
      step: 0.05,
    },
  ],
  defaults: {
    count: 18,
    size: 32,
    ...liquidDefaults,
    stiffness: 420,
    damping: 28,
    falloff: 0.8,
    stretch: 0.6,
  },
  Stage: TrailStage,
  exportJsx: p => `'use client';
import { useMemo, useRef } from 'react';
import { Liquid, createSpring2D, toDegrees, toTransform, useArieMotion } from 'arie-js';

const COUNT = ${p.count};
const SIZE = ${p.size};

export function CursorTrail() {
  const stage = useRef<HTMLDivElement>(null);
  const dots = useRef<(HTMLSpanElement | null)[]>([]);
  const springs = useMemo(
    () => Array.from({ length: COUNT }, () =>
      createSpring2D({ x: 0, y: 0 }, { stiffness: ${p.stiffness}, damping: ${p.damping} })),
    []
  );

  useArieMotion(stage, ({ frame, target }) => {
    if (!target) return;
    let lead = { x: target.x, y: target.y };
    let active = false;
    springs.forEach((spring, i) => {
      if (frame.reducedMotion) {
        spring.x.set(lead.x);
        spring.y.set(lead.y);
      }
      const p = spring.step(frame.dt, lead);
      const scale = 1 - (i / COUNT) * ${p.falloff};
      const speed = Math.hypot(spring.x.velocity, spring.y.velocity);
      const head = i === 0 && ${p.stretch} > 0;
      const dot = dots.current[i];
      if (dot) dot.style.transform = toTransform({
        x: p.x - SIZE / 2, y: p.y - SIZE / 2,
        rotate: head ? toDegrees(Math.atan2(spring.y.velocity, spring.x.velocity)) : undefined,
        scaleX: head ? scale * (1 + Math.min(speed / 1600, 1.6) * ${p.stretch}) : scale,
        scaleY: scale,
      });
      lead = p;
      active ||= !spring.resting;
    });
    return { vars: { hover: target.hover }, active };
  });

  return (
    <div ref={stage} className="trail">
      <Liquid ${liquidProps(p)} style={{ position: 'absolute', inset: 0 }}>
        {springs.map((_, i) => (
          <span key={i} ref={el => { dots.current[i] = el; }} className="trail__dot" />
        ))}
      </Liquid>
    </div>
  );
}`,
  exportCss: p => `.trail {
  position: relative;
  aspect-ratio: 4 / 3;
  touch-action: none;
  overflow: hidden;
}

.trail__dot {
  position: absolute;
  top: 0;
  left: 0;
  width: ${p.size}px;
  height: ${p.size}px;
  border-radius: 50%;
  background: #242526;
  /* --arie-hover: 1 while the pointer is over the stage */
  opacity: var(--arie-hover, 0);
  transition: opacity 240ms ease;
  will-change: transform;
}`,
};
