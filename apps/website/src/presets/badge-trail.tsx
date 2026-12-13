import { BadgeTrail } from 'arie-js';
import type { Preset } from './types';

const themes = ['spectrum', 'sunset', 'tide'] as const;
const variants = ['pill', 'rounded', 'square'] as const;
const options = (names: readonly string[]) =>
  names.map((name, value) => ({
    value,
    label: name[0].toUpperCase() + name.slice(1),
  }));

export const badgeTrailPreset: Preset = {
  id: 'badge-trail',
  title: 'Badge trail',
  hint: 'Move, circle or drag to change the mood',
  kicker: 'Pointer × gesture',
  description: 'Your gestures leave a trail of emotion words.',
  signals: ['target.u', 'target.v', 'target.down', 'time'],
  params: [
    { key: 'theme', label: 'Theme', type: 'select', options: options(themes) },
    {
      key: 'variant',
      label: 'Shape',
      type: 'select',
      options: options(variants),
    },
    {
      key: 'dropMs',
      label: 'Interval',
      type: 'range',
      min: 16,
      max: 250,
      step: 1,
      unit: 'ms',
    },
    {
      key: 'minTravel',
      label: 'Distance',
      type: 'range',
      min: 1,
      max: 100,
      step: 1,
      unit: 'px',
    },
    {
      key: 'maxLive',
      label: 'Badge limit',
      type: 'range',
      min: 1,
      max: 32,
      step: 1,
    },
    { key: 'ghost', label: 'Idle trail', type: 'toggle' },
    { key: 'paused', label: 'Pause', type: 'toggle' },
  ],
  defaults: {
    theme: 0,
    variant: 1,
    dropMs: 45,
    minTravel: 14,
    maxLive: 22,
    ghost: 1,
    paused: 0,
  },
  Stage: ({ params: p }) => (
    <BadgeTrail
      theme={themes[p.theme]}
      variant={variants[p.variant]}
      dropMs={p.dropMs}
      minTravel={p.minTravel}
      maxLive={p.maxLive}
      ghost={!!p.ghost}
      paused={!!p.paused}
    />
  ),
  exportJsx: p => `'use client';

import { BadgeTrail } from 'arie-js';

export default function Demo() {
  return (
    <BadgeTrail
      className="badges"
      theme="${themes[p.theme]}"
      variant="${variants[p.variant]}"
      dropMs={${p.dropMs}}
      minTravel={${p.minTravel}}
      maxLive={${p.maxLive}}
      ghost={${!!p.ghost}}
      paused={${!!p.paused}}
      style={{ aspectRatio: '4 / 3', fontFamily: 'var(--badge-font, monospace)' }}
    />
  );
}`,
  exportCss: () => `.badges {
  --badge-font: 'IBM Plex Mono', monospace;
}`,
};
