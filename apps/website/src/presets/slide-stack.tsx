import { SlideStack } from 'arie-js';
import type { Preset } from './types';

export const slideStackPreset: Preset = {
  id: 'slide-stack',
  title: 'Slide stack',
  hint: 'Move across the rows to pull them',
  kicker: 'Phase × pointer',
  description: 'Five staggered blocks trace a shifting silhouette.',
  signals: ['time', 'target.u', 'target.v'],
  params: [
    {
      key: 'stagger',
      label: 'Stagger',
      type: 'range',
      min: -0.25,
      max: 0.25,
      step: 0.001,
    },
    {
      key: 'traverse',
      label: 'Travel',
      type: 'range',
      min: 100,
      max: 1200,
      step: 1,
      unit: 'ms',
    },
    {
      key: 'dwell',
      label: 'Dwell',
      type: 'range',
      min: 0,
      max: 1200,
      step: 1,
      unit: 'ms',
    },
    {
      key: 'pull',
      label: 'Pull',
      type: 'range',
      min: 0,
      max: 0.06,
      step: 0.001,
    },
    { key: 'paused', label: 'Pause', type: 'toggle' },
  ],
  defaults: {
    stagger: -0.083,
    traverse: 306,
    dwell: 316,
    pull: 0.028,
    paused: 0,
  },
  Stage: ({ params: p }) => (
    <SlideStack
      stagger={p.stagger}
      traverse={p.traverse / 1000}
      dwell={p.dwell / 1000}
      pull={p.pull}
      paused={!!p.paused}
    />
  ),
  exportJsx: p => `'use client';

import { SlideStack } from 'arie-js';

export default function Demo() {
  return (
    <SlideStack
      className="stack"
      stagger={${p.stagger}}
      traverse={${p.traverse / 1000}}
      dwell={${p.dwell / 1000}}
      pull={${p.pull}}
      paused={${!!p.paused}}
      style={{ aspectRatio: '4 / 3' }}
    />
  );
}`,
  exportCss: () => `.stack {
  cursor: crosshair;
}`,
};
