import { BadgeTrail, Liquid } from 'arie-js';
import { liquidDefaults, liquidOptions, liquidProps } from './liquid';
import type { Preset } from './types';

import { themes } from '../motion/trails';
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
  signals: [
    'target.u',
    'target.v',
    'target.down',
    'pointer.speed',
    'pointer.x',
    'pointer.y',
    'time',
  ],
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
      drive: false,
    },
    { key: 'telemetry', label: 'Motion data', type: 'toggle' },
    { key: 'ghost', label: 'Idle trail', type: 'toggle' },
    { key: 'paused', label: 'Pause', type: 'toggle' },
  ],
  defaults: {
    ...liquidDefaults,
    liquid: 0,
    theme: 0,
    variant: 1,
    dropMs: 45,
    minTravel: 14,
    maxLive: 22,
    telemetry: 1,
    ghost: 1,
    paused: 0,
  },
  Stage: ({ params: p }) => (
    <Liquid {...liquidOptions(p)}>
      <BadgeTrail
        className="badge-artwork"
        theme={themes[p.theme]}
        variant={variants[p.variant]}
        dropMs={p.dropMs}
        minTravel={p.minTravel}
        maxLive={p.maxLive}
        telemetry={!!p.telemetry}
        ghost={!!p.ghost}
        paused={!!p.paused}
      />
    </Liquid>
  ),
  exportJsx: p => `'use client';

import { BadgeTrail, Liquid } from 'arie-js';

export default function Demo() {
  return (
    <div style={{ background: 'white' }}>
      <Liquid ${liquidProps(p)}>
        <BadgeTrail
          className="badges"
          theme="${themes[p.theme]}"
          variant="${variants[p.variant]}"
          dropMs={${p.dropMs}}
          minTravel={${p.minTravel}}
          maxLive={${p.maxLive}}
          telemetry={${!!p.telemetry}}
          ghost={${!!p.ghost}}
          paused={${!!p.paused}}
          style={{ background: 'transparent', aspectRatio: '4 / 3', fontFamily: 'var(--badge-font, monospace)' }}
        />
      </Liquid>
    </div>
  );
}`,
  exportCss: () => `.badges {
  --badge-font: 'Paper Mono', monospace;
}`,
};
