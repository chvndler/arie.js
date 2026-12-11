'use client';

import {
  mapRange,
  toRadians,
  useArieMotion,
  useArieSpring,
  useArieSpring2D,
} from 'arie-js';
import { useRef } from 'react';
import type { Params, Preset } from './types';

export interface EyeProps {
  size: number;
  travel: number;
  stiffness: number;
  damping: number;
  /** 1 = the original ARIE needle tracker, 0 = round iris. */
  needle: number;
  blink: number;
}

/** Shortest signed difference between two angles in degrees. */
const angleDelta = (from: number, to: number) =>
  ((((to - from) % 360) + 540) % 360) - 180;

export function Eye({
  size,
  travel,
  stiffness,
  damping,
  needle,
  blink,
}: EyeProps) {
  const eyeRef = useRef<HTMLDivElement>(null);
  const irisRef = useRef<HTMLDivElement>(null);
  const lidRef = useRef<HTMLDivElement>(null);
  const gaze = useArieSpring2D(undefined, { stiffness, damping });
  const spin = useArieSpring(0, { stiffness, damping });
  const lid = useArieSpring(0, { stiffness: 700, damping: 32 });

  useArieMotion(
    irisRef,
    ({ frame, target }) => {
      if (!target) return;
      const { pointer, dt } = frame;
      if (needle) {
        const angle = spin.step(
          dt,
          spin.value + angleDelta(spin.value, target.angle)
        );
        return {
          transform: { rotate: angle, scaleX: 1 + pointer.pressure * 0.3 },
          active: !spin.resting,
        };
      }
      const max = size * travel;
      const reach = pointer.inside
        ? mapRange(target.distance, 0, size * 2.5, 0, max)
        : 0;
      const a = toRadians(target.angle);
      const p = gaze.step(dt, {
        x: Math.cos(a) * reach,
        y: Math.sin(a) * reach,
      });
      return {
        transform: { x: p.x, y: p.y, scale: 1 + pointer.pressure * 0.35 },
        active: !gaze.resting,
      };
    },
    { target: eyeRef }
  );

  useArieMotion(
    lidRef,
    ({ frame }) => {
      const closed = lid.step(frame.dt, blink && frame.pointer.down ? 1 : 0);
      return { transform: { scaleY: closed }, active: !lid.resting };
    },
    { target: false }
  );

  return (
    <div
      ref={eyeRef}
      className={needle ? 'eye eye--needle' : 'eye'}
      style={{ width: size, height: size }}
    >
      <div ref={irisRef} className="eye__iris">
        <span className="eye__pupil" />
      </div>
      <div ref={lidRef} className="eye__lid" />
    </div>
  );
}

export function GazeStage({ params }: { params: Params }) {
  const props: EyeProps = {
    size: params.size,
    travel: params.travel,
    stiffness: params.stiffness,
    damping: params.damping,
    needle: params.needle,
    blink: params.blink,
  };
  return (
    <div className="stage-center gaze-grid">
      {Array.from({ length: params.count }, (_, i) => (
        <Eye key={`${i}-${params.stiffness}-${params.damping}`} {...props} />
      ))}
    </div>
  );
}

export const gazePreset: Preset = {
  id: 'gaze',
  title: 'Gaze field',
  kicker: 'Targets by ref',
  description:
    'Every eye is its own target. ARIE measures angle and distance from each element’s center in the same frame, and a spring eases the iris toward the pointer. Press to blink.',
  signals: [
    'target.angle',
    'target.distance',
    'pointer.pressure',
    'pointer.down',
    'spring',
  ],
  hint: 'Move anywhere · press to blink',
  params: [
    {
      key: 'count',
      label: 'Eyes',
      type: 'range',
      min: 1,
      max: 12,
      step: 1,
      drive: false,
    },
    {
      key: 'size',
      label: 'Size',
      type: 'range',
      min: 40,
      max: 160,
      step: 1,
      unit: 'px',
    },
    {
      key: 'travel',
      label: 'Iris travel',
      type: 'range',
      min: 0.05,
      max: 0.4,
      step: 0.01,
    },
    {
      key: 'stiffness',
      label: 'Stiffness',
      type: 'range',
      min: 40,
      max: 600,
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
      key: 'needle',
      label: 'Style',
      type: 'select',
      options: [
        { value: 0, label: 'Iris' },
        { value: 1, label: 'Needle (v1)' },
      ],
    },
    { key: 'blink', label: 'Blink on press', type: 'toggle' },
  ],
  defaults: {
    count: 6,
    size: 96,
    travel: 0.22,
    stiffness: 220,
    damping: 18,
    needle: 0,
    blink: 1,
  },
  Stage: GazeStage,
  exportJsx: p =>
    p.needle
      ? `import { useRef } from 'react';
import { useArieMotion, useArieSpring } from 'arie-js';

export function Eye() {
  const eye = useRef<HTMLDivElement>(null);
  const needle = useRef<HTMLDivElement>(null);
  const spin = useArieSpring(0, { stiffness: ${p.stiffness}, damping: ${p.damping} });

  useArieMotion(needle, ({ frame, target }) => {
    if (!target) return;
    const delta = ((((target.angle - spin.value) % 360) + 540) % 360) - 180;
    const angle = spin.step(frame.dt, spin.value + delta);
    return { transform: { rotate: angle }, active: !spin.resting };
  }, { target: eye });

  return (
    <div ref={eye} className="eye" style={{ width: ${p.size}, height: ${p.size} }}>
      <div ref={needle} className="eye__needle" />
    </div>
  );
}`
      : `import { useRef } from 'react';
import { mapRange, toRadians, useArieMotion, useArieSpring2D } from 'arie-js';

export function Eye() {
  const eye = useRef<HTMLDivElement>(null);
  const iris = useRef<HTMLDivElement>(null);
  const gaze = useArieSpring2D(undefined, { stiffness: ${p.stiffness}, damping: ${p.damping} });

  useArieMotion(iris, ({ frame, target }) => {
    if (!target) return;
    const reach = frame.pointer.inside
      ? mapRange(target.distance, 0, ${p.size * 2.5}, 0, ${+(p.size * p.travel).toFixed(2)})
      : 0;
    const a = toRadians(target.angle);
    const { x, y } = gaze.step(frame.dt, { x: Math.cos(a) * reach, y: Math.sin(a) * reach });
    return {
      transform: { x, y, scale: 1 + frame.pointer.pressure * 0.35 },
      active: !gaze.resting,
    };
  }, { target: eye });

  return (
    <div ref={eye} className="eye" style={{ width: ${p.size}, height: ${p.size} }}>
      <div ref={iris} className="eye__iris" />
    </div>
  );
}`,
  exportCss: p => `/* Pure-CSS variant: no springs, but zero JS per frame. */
/* const ref = useRef(null); useArieVars(ref, { smooth: 12 }); */
.eye {
  width: ${p.size}px;
  aspect-ratio: 1;
  border-radius: 50%;
  display: grid;
  place-items: center;
}

.eye__iris {
  width: 46%;
  aspect-ratio: 1;
  border-radius: 50%;
  /* --arie-nx / --arie-ny: pointer relative to the eye, -1…1 */
  transform: translate(
    calc(clamp(-1, var(--arie-nx), 1) * ${+(p.size * p.travel).toFixed(2)}px),
    calc(clamp(-1, var(--arie-ny), 1) * ${+(p.size * p.travel).toFixed(2)}px)
  );
}

.eye__needle {
  /* --arie-angle: degrees from the eye center to the pointer */
  transform: rotate(calc(var(--arie-angle) * 1deg));
}`,
};
