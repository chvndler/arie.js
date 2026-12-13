import { RansomNote } from 'arie-js';
import type { Preset } from './types';

export const ransomNotePreset: Preset = {
  id: 'ransom-note',
  title: 'Ransom note',
  hint: 'Hover or press to hold a phrase',
  kicker: 'Type × timing',
  description: 'Cut-paper letters rise into place, then lift away.',
  signals: ['target.hover', 'target.down'],
  params: [
    { key: 'seed', label: 'Seed', type: 'range', min: 0, max: 100, step: 1 },
    {
      key: 'jitter',
      label: 'Jitter',
      type: 'range',
      min: 0,
      max: 2,
      step: 0.05,
    },
    {
      key: 'holdMs',
      label: 'Hold',
      type: 'range',
      min: 800,
      max: 5000,
      step: 100,
      unit: 'ms',
    },
    { key: 'paused', label: 'Pause', type: 'toggle' },
  ],
  defaults: { seed: 0, jitter: 1, holdMs: 1800, paused: 0 },
  Stage: ({ params: p }) => (
    <RansomNote
      className="ransom-note"
      seed={p.seed}
      jitter={p.jitter}
      holdMs={p.holdMs}
      paused={!!p.paused}
    />
  ),
  exportJsx: p => `'use client';

import { RansomNote } from 'arie-js';

export default function Demo() {
  return (
    <RansomNote
      className="ransom-note"
      seed={${p.seed}}
      jitter={${p.jitter}}
      holdMs={${p.holdMs}}
      paused={${!!p.paused}}
      style={{ aspectRatio: '4 / 3' }}
    />
  );
}`,
  exportCss: () => `.ransom-note {
  --visual-wide: 'Archivo Black', sans-serif;
  --visual-mono: 'IBM Plex Mono', monospace;
  --visual-sans: 'Inter Variable', sans-serif;
}`,
};
