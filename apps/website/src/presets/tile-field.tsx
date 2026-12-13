import { TileField } from 'arie-js';
import type { Preset } from './types';

export const tileFieldPreset: Preset = {
  id: 'tile-field',
  title: 'Tile field',
  hint: 'Brush across the letters to leave a trail',
  kicker: 'Pointer × interference',
  description: 'Waves of color ripple through a word built from tiny squares.',
  signals: ['target.u', 'target.v'],
  params: [
    {
      key: 'columns',
      label: 'Columns',
      type: 'range',
      min: 100,
      max: 480,
      step: 10,
    },
    {
      key: 'speed',
      label: 'Wave speed',
      type: 'range',
      min: 0,
      max: 3,
      step: 0.1,
    },
    {
      key: 'radius',
      label: 'Brush radius',
      type: 'range',
      min: 30,
      max: 300,
      step: 5,
    },
    {
      key: 'fade',
      label: 'Fade',
      type: 'range',
      min: 0.1,
      max: 3,
      step: 0.1,
      unit: 's',
    },
    {
      key: 'hue',
      label: 'Hue',
      type: 'range',
      min: 0,
      max: 360,
      step: 1,
      unit: '°',
    },
  ],
  defaults: { columns: 260, speed: 1, radius: 140, fade: 0.8, hue: 222 },
  Stage: ({ params: p }) => (
    <div className="stage-center">
      <TileField
        text="Arie.js"
        columns={p.columns}
        speed={p.speed}
        radius={p.radius}
        fade={p.fade}
        hue={p.hue}
      />
    </div>
  ),
  exportJsx: p => `'use client';

import { TileField } from 'arie-js';

export default function Demo() {
  return (
    <TileField
      className="tiles"
      text="Arie.js"
      columns={${p.columns}}
      speed={${p.speed}}
      radius={${p.radius}}
      fade={${p.fade}}
      hue={${p.hue}}
    />
  );
}`,
  exportCss: () => `.tiles {
  background: #fafafa;
  cursor: crosshair;
}`,
};
