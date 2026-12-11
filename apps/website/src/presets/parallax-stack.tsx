'use client';

import { clamp, createSpring2D, useArieMotion } from 'arie-js';
import { useMemo, useRef, type CSSProperties } from 'react';
import type { Params, Preset } from './types';

const LABELS = ['field', 'grid', 'A', 'R', 'I', 'E', '®'];

export function ParallaxStage({ params }: { params: Params }) {
  const { layers, range, tilt, stiffness } = params;
  const stageRef = useRef<HTMLDivElement>(null);
  const spring = useMemo(
    () => createSpring2D({ x: 0, y: 0 }, { stiffness, damping: 20 }),
    [stiffness]
  );

  useArieMotion(stageRef, ({ frame, target }) => {
    if (!target) return;
    const goal = target.hover
      ? { x: clamp(target.nx, -1, 1), y: clamp(target.ny, -1, 1) }
      : { x: 0, y: 0 };
    const p = spring.step(frame.dt, goal);
    return { vars: { px: p.x, py: p.y }, active: !spring.resting };
  });

  return (
    <div
      ref={stageRef}
      className="stack"
      style={{ '--range': range, '--tilt': tilt } as CSSProperties}
    >
      <div className="stack__inner">
        {Array.from({ length: layers }, (_, i) => (
          <div
            key={i}
            className={`stack__layer stack__layer--${i % 4}`}
            style={
              {
                '--depth': layers === 1 ? 1 : i / (layers - 1),
                '--i': i,
              } as CSSProperties
            }
          >
            <span>{LABELS[i % LABELS.length]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export const parallaxPreset: Preset = {
  id: 'parallax',
  title: 'Parallax stack',
  kicker: 'Centered input × depth',
  description:
    'The stage publishes a spring-smoothed −1…1 pointer offset as --arie-px / --arie-py. Each layer multiplies it by its own --depth in CSS, and the whole stack tilts in 3D.',
  signals: ['target.nx', 'target.ny', 'target.hover', 'parallax', '--arie-px'],
  hint: 'Hover the stage',
  params: [
    {
      key: 'layers',
      label: 'Layers',
      type: 'range',
      min: 2,
      max: 7,
      step: 1,
      drive: false,
    },
    {
      key: 'range',
      label: 'Travel',
      type: 'range',
      min: 0,
      max: 140,
      step: 1,
      unit: 'px',
    },
    {
      key: 'tilt',
      label: 'Tilt',
      type: 'range',
      min: 0,
      max: 30,
      step: 1,
      unit: '°',
    },
    {
      key: 'stiffness',
      label: 'Stiffness',
      type: 'range',
      min: 20,
      max: 400,
      step: 10,
      drive: false,
    },
  ],
  defaults: { layers: 6, range: 60, tilt: 12, stiffness: 120 },
  Stage: ParallaxStage,
  exportJsx: p => `import { useMemo, useRef, type CSSProperties } from 'react';
import { clamp, createSpring2D, useArieMotion } from 'arie-js';

export function ParallaxStack({ layers = ${p.layers} }) {
  const stage = useRef<HTMLDivElement>(null);
  const spring = useMemo(() => createSpring2D({ x: 0, y: 0 }, { stiffness: ${p.stiffness}, damping: 20 }), []);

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
          <div key={i} className="stack__layer"
            style={{ '--depth': i / (layers - 1) } as CSSProperties} />
        ))}
      </div>
    </div>
  );
}`,
  exportCss: p => `.stack {
  --range: ${p.range};
  --tilt: ${p.tilt};
  perspective: 1200px;
}

.stack__inner {
  transform-style: preserve-3d;
  /* --arie-px / --arie-py: spring-smoothed pointer, -1…1 */
  transform:
    rotateX(calc(var(--arie-py, 0) * var(--tilt) * -1deg))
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
}`,
};
