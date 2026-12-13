import { ArieFluidType } from 'arie-js';
import type { Preset } from './types';

export const fluidPreset: Preset = {
  id: 'fluid-type',
  title: 'Fluid type',
  hint: 'Trace the edges · press to stretch',
  kicker: 'Pointer × viscosity',
  description: 'Pull ink from the contours of live type.',
  signals: ['target.u', 'target.v', 'target.down'],
  params: [
    {
      key: 'radius',
      label: 'Reach',
      type: 'range',
      min: 60,
      max: 380,
      step: 5,
    },
    {
      key: 'strength',
      label: 'Strength',
      type: 'range',
      min: 0,
      max: 2,
      step: 0.05,
    },
    {
      key: 'viscosity',
      label: 'Viscosity',
      type: 'range',
      min: 0,
      max: 1,
      step: 0.05,
    },
  ],
  defaults: { radius: 210, strength: 1, viscosity: 0.45 },
  Stage: ({ params: p }) => (
    <ArieFluidType
      text="ARIE"
      radius={p.radius}
      strength={p.strength}
      viscosity={p.viscosity}
    />
  ),
  exportJsx: p => `'use client';

import { ArieFluidType } from 'arie-js';

export default function Demo() {
  return (
    <ArieFluidType
      className="fluid"
      text="ARIE"
      radius={${p.radius}}
      strength={${p.strength}}
      viscosity={${p.viscosity}}
    />
  );
}`,
  exportCss: () => `.fluid {
  background: #ffdc32;
  cursor: crosshair;
}`,
};
