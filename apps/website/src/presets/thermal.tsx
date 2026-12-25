import { ThermalTrail } from 'arie-js';
import { pressPath } from './press-path';
import type { Preset } from './types';

const kit = '/kit-k-black.svg';
const kitBox = [0, 0, 320, 346.402] as const;

export const thermalPreset: Preset = {
  id: 'thermal',
  asset: p => (p.logo === 2 ? kit : undefined),
  title: 'Thermal trail',
  hint: 'Move across the shape · press to bloom',
  kicker: 'Pointer × falloff',
  description:
    'A chain of springs carries color across a ring, the Arie.js logo or the Kit K mark.',
  signals: ['target.u', 'target.v', 'target.down', 'spring2D'],
  params: [
    {
      key: 'logo',
      label: 'Shape',
      type: 'select',
      options: [
        { value: 0, label: 'Ring' },
        { value: 1, label: 'Logo' },
        { value: 2, label: 'Kit K' },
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
      drive: false,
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
      path={p.logo === 1 ? pressPath : undefined}
      src={p.logo === 2 ? kit : undefined}
      viewBox={p.logo === 2 ? kitBox : [0, 0, 55, 44]}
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
        p.logo === 2
          ? `
      src="${kit}"
      viewBox={[${kitBox.join(', ')}]}`
          : p.logo === 1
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
