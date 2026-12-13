import { SlitScan } from 'arie-js';
import type { Preset } from './types';

export const slitPreset: Preset = {
  id: 'slit-scan',
  title: 'Slit scan',
  hint: 'Move along the scan to shift time',
  kicker: 'Pointer × history',
  description: 'Rebuild each frame from strips of earlier frames.',
  signals: ['target.u', 'target.v', 'time'],
  params: [
    {
      key: 'axis',
      label: 'Strips',
      type: 'select',
      options: [
        { value: 0, label: 'Vertical' },
        { value: 1, label: 'Horizontal' },
      ],
    },
    {
      key: 'slices',
      label: 'Slices',
      type: 'range',
      min: 4,
      max: 180,
      step: 1,
    },
    {
      key: 'history',
      label: 'History',
      type: 'range',
      min: 0,
      max: 1500,
      step: 50,
      unit: 'ms',
    },
    { key: 'paused', label: 'Pause', type: 'toggle' },
  ],
  defaults: { axis: 0, slices: 96, history: 1200, paused: 0 },
  Stage: ({ params: p }) => (
    <SlitScan
      axis={p.axis ? 'horizontal' : 'vertical'}
      slices={p.slices}
      history={p.history}
      paused={!!p.paused}
    />
  ),
  exportJsx: p => `'use client';

import { SlitScan } from 'arie-js';

export default function Demo() {
  return (
    <SlitScan
      className="scan"
      axis="${p.axis ? 'horizontal' : 'vertical'}"
      slices={${p.slices}}
      history={${p.history}}
      paused={${!!p.paused}}
    />
  );
}`,
  exportCss: () => `.scan {
  cursor: crosshair;
}`,
};
