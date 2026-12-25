import { ElasticInk, LiquidInk } from 'arie-js';
import { pressPath } from './press-path';
import type { Preset } from './types';

const font = '320px "Archivo Black", sans-serif';
function inkPreset(liquid: boolean): Preset {
  const name = liquid ? 'LiquidInk' : 'ElasticInk';
  return {
    ...(liquid
      ? {
          id: 'liquid-ink',
          title: 'Liquid ink',
          hint: 'Glide between strokes · press to merge',
          kicker: 'Pointer × liquid',
          description:
            'A moving spot rounds the edges of nearby strokes and joins them as the pointer passes.',
        }
      : {
          id: 'elastic-ink',
          title: 'Elastic ink',
          hint: 'Glide along the edges · press to expand',
          kicker: 'Pointer × displacement',
          description:
            'A soft lens stretches the ink and the spaces inside it.',
        }),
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
        key: liquid ? 'gooeyness' : 'strength',
        label: liquid ? 'Gooeyness' : 'Strength',
        type: 'range',
        min: 0,
        max: liquid ? 1 : 0.85,
        step: 0.05,
      },
      {
        key: 'stiffness',
        label: 'Stiffness',
        type: 'range',
        min: 80,
        max: 900,
        step: 10,
        drive: false,
      },
      ...(liquid
        ? [
            {
              key: 'softness',
              label: 'Softness',
              type: 'range' as const,
              min: 0,
              max: 1,
              step: 0.01,
            },
            {
              key: 'damping',
              label: 'Damping',
              type: 'range' as const,
              min: 4,
              max: 80,
              step: 1,
              drive: false,
            },
          ]
        : []),
    ],
    defaults: liquid
      ? {
          logo: 0,
          radius: 175,
          gooeyness: 0.65,
          softness: 0.12,
          stiffness: 420,
          damping: 28,
        }
      : { logo: 0, radius: 175, strength: 0.55, stiffness: 420 },
    Stage: ({ params: p }) => {
      const source = p.logo
        ? {
            path: pressPath,
            viewBox: [0, 0, 55, 44] as const,
            alt: 'Arie mark',
          }
        : { text: 'arie', font };
      const props = { ...source, radius: p.radius, stiffness: p.stiffness };
      return liquid ? (
        <LiquidInk
          {...props}
          gooeyness={p.gooeyness}
          softness={p.softness}
          damping={p.damping}
        />
      ) : (
        <ElasticInk {...props} strength={p.strength} />
      );
    },
    exportJsx: p => `'use client';

import { ${name} } from 'arie-js';${p.logo ? '' : "\nimport '@fontsource/archivo-black/latin-400.css';"}

export default function Demo() {
  return (
    <${name}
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
      ${
        liquid
          ? `gooeyness={${p.gooeyness}}
      softness={${p.softness}}
      damping={${p.damping}}`
          : `strength={${p.strength}}`
      }
      stiffness={${p.stiffness}}
    />
  );
}`,
    exportCss: () => `.ink {
  background: #fcfcfc;
  cursor: crosshair;
}`,
  };
}
export const elasticPreset = inkPreset(false);
export const liquidPreset = inkPreset(true);
