'use client';

import {
  createSpring,
  createSpring2D,
  magnetic,
  toTransform,
  useArieMotion,
} from 'arie-js';
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import type { Params, Preset } from './types';

const BUTTON = 148;

export function MagneticStage({ params }: { params: Params }) {
  const { radius, strength, stiffness, damping, ring } = params;
  const zoneRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const [presses, setPresses] = useState(0);
  const pull = useMemo(
    () => createSpring2D({ x: 0, y: 0 }, { stiffness, damping }),
    [stiffness, damping]
  );
  const press = useMemo(
    () => createSpring(1, { stiffness: 520, damping: 24 }),
    []
  );

  useArieMotion(
    buttonRef,
    ({ frame, target }) => {
      if (!target) return;
      const m = magnetic(frame.pointer, target.rect, { radius, strength });
      const p = pull.step(frame.dt, frame.pointer.inside ? m : { x: 0, y: 0 });
      const scale = press.step(
        frame.dt,
        target.down ? 0.9 : m.active ? 1.06 : 1
      );
      if (labelRef.current) {
        labelRef.current.style.transform = toTransform({
          x: p.x * 0.45,
          y: p.y * 0.45,
        });
      }
      return {
        transform: { x: p.x, y: p.y, scale },
        vars: { pull: m.active },
        active: !pull.resting || !press.resting,
      };
    },
    { target: zoneRef }
  );

  return (
    <div className="stage-center magnet">
      <div
        ref={zoneRef}
        className="magnet__zone"
        style={
          {
            '--button': `${BUTTON}px`,
            '--radius': `${radius}px`,
          } as CSSProperties
        }
      >
        {ring ? <span className="magnet__ring" aria-hidden /> : null}
        <button
          ref={buttonRef}
          type="button"
          className="magnet__button"
          onClick={() => setPresses(n => n + 1)}
        >
          <span ref={labelRef}>{presses ? `×${presses}` : 'Pull'}</span>
        </button>
      </div>
    </div>
  );
}

export const magneticPreset: Preset = {
  id: 'magnetic',
  title: 'Magnetic button',
  kicker: 'magnetic() + spring',
  description:
    'A static wrapper is the target so the moving button never feeds back into its own measurement. magnetic() returns a falloff-weighted pull inside the radius; the label rides along at 45% for depth.',
  signals: ['magnetic', 'target.rect', 'target.down', 'createSpring2D'],
  hint: 'Approach the button · press it',
  params: [
    {
      key: 'radius',
      label: 'Radius',
      type: 'range',
      min: 20,
      max: 320,
      step: 1,
      unit: 'px',
    },
    {
      key: 'strength',
      label: 'Strength',
      type: 'range',
      min: 0.05,
      max: 1,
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
    { key: 'ring', label: 'Show radius', type: 'toggle' },
  ],
  defaults: {
    radius: 140,
    strength: 0.4,
    stiffness: 260,
    damping: 16,
    ring: 1,
  },
  Stage: MagneticStage,
  exportJsx: p => `import { useMemo, useRef } from 'react';
import { createSpring2D, magnetic, useArieMotion } from 'arie-js';

export function MagneticButton({ children }: { children: React.ReactNode }) {
  const zone = useRef<HTMLDivElement>(null); // static: measured, never moved
  const button = useRef<HTMLButtonElement>(null);
  const pull = useMemo(() => createSpring2D({ x: 0, y: 0 }, { stiffness: ${p.stiffness}, damping: ${p.damping} }), []);

  useArieMotion(button, ({ frame, target }) => {
    if (!target) return;
    const m = magnetic(frame.pointer, target.rect, { radius: ${p.radius}, strength: ${p.strength} });
    const { x, y } = pull.step(frame.dt, frame.pointer.inside ? m : { x: 0, y: 0 });
    return {
      transform: { x, y, scale: target.down ? 0.9 : 1 },
      vars: { pull: m.active },
      active: !pull.resting,
    };
  }, { target: zone });

  return (
    <div ref={zone} className="magnet__zone">
      <button ref={button} className="magnet__button">{children}</button>
    </div>
  );
}`,
  exportCss: p => `.magnet__zone {
  display: inline-grid;
  place-items: center;
  width: ${BUTTON}px;
  height: ${BUTTON}px;
}

.magnet__button {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  will-change: transform;
  /* --arie-pull: 1 while the pointer is within ${p.radius}px */
  background: color-mix(in oklab, #b7b4fe calc(var(--arie-pull, 0) * 100%), #f3f1ec);
  transition: background 200ms ease;
}`,
};
