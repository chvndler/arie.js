import { ElasticInk } from 'arie-js';
import { pressPath } from './press-path';
import type { Preset } from './types';

const font = '320px "Archivo Black", sans-serif';
export const elasticPreset: Preset = {
  id: 'elastic-ink',
  title: 'Elastic ink',
  hint: 'Glide along the edges · press to expand',
  kicker: 'Pointer × displacement',
  description: 'A soft lens stretches the ink and the spaces inside it.',
  signals: ['target.u', 'target.v', 'target.down', 'spring2D'],
  params: [
    {
      key: 'logo',
      label: 'Source',
      type: 'select',
      options: [
        { value: 0, label: 'Text' },
        { value: 1, label: 'Logo' },
      ],
    },
    {
      key: 'radius',
      label: 'Radius',
      type: 'range',
      min: 60,
      max: 300,
      step: 5,
    },
    {
      key: 'strength',
      label: 'Strength',
      type: 'range',
      min: 0,
      max: 0.85,
      step: 0.05,
    },
    {
      key: 'stiffness',
      label: 'Stiffness',
      type: 'range',
      min: 80,
      max: 900,
      step: 10,
    },
  ],
  defaults: { logo: 0, radius: 175, strength: 0.55, stiffness: 420 },
  Stage: ({ params: p }) => (
    <ElasticInk
      {...(p.logo
        ? {
            path: pressPath,
            viewBox: [0, 0, 55, 44] as const,
            alt: 'Arie mark',
          }
        : { text: 'arie', font })}
      radius={p.radius}
      strength={p.strength}
      stiffness={p.stiffness}
    />
  ),
  exportJsx: p => `'use client';

import { ElasticInk } from 'arie-js';${p.logo ? '' : "\nimport '@fontsource/archivo-black/latin-400.css';"}

export default function Demo() {
  return (
    <ElasticInk
      className="ink"
      ${
        p.logo
          ? `path="${pressPath}"
      viewBox={[0, 0, 55, 44]}
      alt="Arie mark"`
          : `text="arie"
      font='${font}'`
      }
      radius={${p.radius}}
      strength={${p.strength}}
      stiffness={${p.stiffness}}
    />
  );
}`,
  exportCss: () => `.ink {
  background: #fcfcfc;
  cursor: crosshair;
}`,
};
