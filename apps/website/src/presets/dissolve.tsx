import { pressPath } from './press-path';
import { PixelDissolve, type PixelDissolveProps } from 'arie-js';
import type { Preset } from './types';

const examples: PixelDissolveProps[] = [
  {
    text: 'arie.js',
    font: '130px "Archivo Black", sans-serif',
    letterSpacing: -8,
    color: '#14230e',
    background: '#a2d59b',
  },
  { src: '/stripes.svg', alt: 'Wavy stripes', background: '#beaaf6', idle: 0 },
  {
    src: '/static/img/og.jpg',
    alt: 'arie.js spring poster',
    background: '#f6f0e6',
    idle: 0.65,
  },
  {
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="568" height="426" viewBox="0 0 55 44"><path fill="#242526" d="${pressPath}"/></svg>`,
    alt: 'Arie mark',
    background: '#ffccb6',
  },
];

export const dissolvePreset: Preset = {
  id: 'dissolve',
  asset: p => examples[p.source].src,
  title: 'Pixel dissolve',
  hint: 'Brush across the surface · press to widen',
  kicker: 'Pointer × pixels',
  description:
    'A spring moves a brush that scatters pixels and lets them settle back into place.',
  signals: ['target.u', 'target.v', 'target.down', 'spring2D'],
  params: [
    {
      key: 'source',
      label: 'Source',
      type: 'select',
      options: [
        { value: 0, label: 'Text' },
        { value: 2, label: 'Image' },
        { value: 3, label: 'SVG' },
        { value: 1, label: 'Stripes' },
      ],
    },
    {
      key: 'size',
      label: 'Pixel size',
      type: 'range',
      min: 2,
      max: 8,
      step: 1,
    },
    {
      key: 'radius',
      label: 'Brush radius',
      type: 'range',
      min: 36,
      max: 190,
      step: 1,
    },
    {
      key: 'scatter',
      label: 'Scatter',
      type: 'range',
      min: 8,
      max: 138,
      step: 1,
    },
  ],
  defaults: { source: 0, size: 3, radius: 100, scatter: 78 },
  Stage: ({ params: p }) => (
    <PixelDissolve
      {...examples[p.source]}
      className="dissolve"
      size={p.size}
      radius={p.radius}
      scatter={p.scatter}
    />
  ),
  exportJsx: p => {
    const props = Object.entries(examples[p.source])
      .map(([key, value]) => `${key}={${JSON.stringify(value)}}`)
      .join('\n      ');
    return `'use client';

import { PixelDissolve } from 'arie-js';
${p.source === 0 ? "// Install @fontsource/archivo-black for this example.\nimport '@fontsource/archivo-black/latin-400.css';\n" : ''}
export default function Demo() {
  return (
    <PixelDissolve
      className="dissolve"
      ${props}
      size={${p.size}}
      radius={${p.radius}}
      scatter={${p.scatter}}
    />
  );
}`;
  },
  exportCss: () => `.dissolve {
  cursor: crosshair;
}`,
};
