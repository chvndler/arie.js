import { Chladni } from 'arie-js';
import type { Preset } from './types';

export const chladniPreset: Preset = {
  id: 'chladni',
  title: 'Chladni',
  hint: 'Move across the plate to retune it',
  kicker: 'Pointer × frequency',
  description: 'Grains gather along the quiet lines of a vibrating plate.',
  signals: ['target.nx', 'target.ny'],
  params: [
    {
      key: 'particles',
      label: 'Grains',
      type: 'range',
      min: 1000,
      max: 30000,
      step: 500,
      drive: false,
    },
    { key: 'm', label: 'Mode A', type: 'range', min: 1, max: 5, step: 1 },
    { key: 'n', label: 'Mode B', type: 'range', min: 6, max: 12, step: 1 },
    {
      key: 'amplitude',
      label: 'Amplitude',
      type: 'range',
      min: 0,
      max: 2,
      step: 0.1,
    },
  ],
  defaults: { particles: 12000, m: 3, n: 7, amplitude: 1 },
  Stage: ({ params: p }) => (
    <Chladni
      particles={p.particles}
      frequency={[p.m, p.n]}
      amplitude={p.amplitude}
    />
  ),
  exportJsx: p => `'use client';

import { Chladni } from 'arie-js';

export default function Demo() {
  return (
    <Chladni
      className="plate"
      particles={${p.particles}}
      frequency={[${p.m}, ${p.n}]}
      amplitude={${p.amplitude}}
    />
  );
}`,
  exportCss: () => `.plate {
  cursor: crosshair;
}`,
};
