import { ThermalTrail } from 'arie-js';
import { pressPath } from './press-path';
import type { Preset } from './types';

export const thermalPreset: Preset = {
  id: 'thermal',
  title: 'Thermal trail',
  hint: 'Move across the shape · press to bloom',
  kicker: 'Pointer × falloff',
  description:
    'A chain of springs carries color across twelve dots or the Arie.js logo.',
  signals: ['target.u', 'target.v', 'target.down', 'spring2D'],
  params: [
    {
      key: 'logo',
      label: 'Shape',
      type: 'select',
      options: [
        { value: 0, label: 'Ring' },
        { value: 1, label: 'Logo' },
      ],
    },
    {
      key: 'radius',
      label: 'Trail width',
      type: 'range',
      min: 16,
      max: 60,
      step: 1,
    },
    { key: 'spread', label: 'Bloom', type: 'range', min: 10, max: 42, step: 1 },
    {
      key: 'stiffness',
      label: 'Stiffness',
      type: 'range',
      min: 120,
      max: 720,
      step: 10,
    },
    {
      key: 'size',
      label: 'Shape size',
      type: 'range',
      min: 4,
      max: 9,
      step: 0.1,
    },
  ],
  defaults: { logo: 0, radius: 37, spread: 24, stiffness: 380, size: 7.2 },
  Stage: ({ params: p }) => (
    <ThermalTrail
      className="thermal"
      path={p.logo ? pressPath : undefined}
      viewBox={[0, 0, 55, 44]}
      radius={p.radius}
      spread={p.spread}
      stiffness={p.stiffness}
      size={p.size}
    />
  ),
  exportJsx: p => `'use client';

import { ThermalTrail } from 'arie-js';

export default function Demo() {
  return (
    <ThermalTrail
      className="thermal"${
        p.logo
          ? `
      path="${pressPath}"
      viewBox={[0, 0, 55, 44]}`
          : ''
      }
      radius={${p.radius}}
      spread={${p.spread}}
      stiffness={${p.stiffness}}
      size={${p.size}}
    />
  );
}`,
  exportCss: () => `.thermal {
  cursor: crosshair;
}`,
};
