import { Orbit } from 'arie-js';
import type { Preset } from './types';

export const orbitPreset: Preset = {
  id: 'orbit',
  title: 'Orbit',
  hint: 'Drag to spin · release to throw',
  kicker: 'Pointer × inertia',
  description:
    'Spin a cursor sphere or scatter collaborators around frosted lettering.',
  signals: ['target.x', 'target.y', 'target.down'],
  params: [
    {
      key: 'scene',
      label: 'Scene',
      type: 'select',
      options: [
        { value: 0, label: 'Sphere' },
        { value: 1, label: 'Cursors' },
      ],
    },
    {
      key: 'speed',
      label: 'Spin speed',
      type: 'range',
      min: 0,
      max: 3,
      step: 0.1,
      unit: '×',
    },
    {
      key: 'force',
      label: 'Repulsion',
      type: 'range',
      min: 0,
      max: 12,
      step: 0.1,
    },
    {
      key: 'friction',
      label: 'Friction',
      type: 'range',
      min: 0.25,
      max: 6,
      step: 0.25,
    },
    { key: 'paused', label: 'Pause', type: 'toggle' },
  ],
  defaults: { scene: 0, speed: 1, force: 5.2, friction: 1.25, paused: 0 },
  Stage: ({ params: p }) => (
    <Orbit
      scene={p.scene ? 'cursors' : 'sphere'}
      speed={p.speed}
      force={p.force}
      friction={p.friction}
      paused={!!p.paused}
      className={p.paused ? 'orbit-still' : 'orbit-active'}
    />
  ),
  exportJsx: p => `'use client';

import { Orbit } from 'arie-js';

export default function Demo() {
  return (
    <Orbit
      className="orbit"${p.scene ? '\n      scene="cursors"\n      word="Multiplayer"' : ''}
      speed={${p.speed}}
      force={${p.force}}
      friction={${p.friction}}
      paused={${!!p.paused}}
      style={{ aspectRatio: '4 / 3' }}
    />
  );
}`,
  exportCss: p => `.orbit {
  cursor: ${p.paused ? 'auto' : 'grab'};
}`,
};
