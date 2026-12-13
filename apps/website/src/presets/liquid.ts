import type { LiquidOptions } from 'arie-js';
import type { Params, ParamDef } from './types';

export const liquidDefaults = {
  liquid: 1,
  liquidMode: 0,
  liquidRadius: 120,
  liquidStrength: 80,
  liquidBlur: 16,
  liquidThreshold: 55,
};

const controls: ParamDef[] = [
  { type: 'toggle', key: 'liquid', label: 'Liquid' },
  {
    type: 'select',
    key: 'liquidMode',
    label: 'Mode',
    options: [
      { value: 0, label: 'Spot' },
      { value: 1, label: 'Goo' },
    ],
  },
  {
    type: 'range',
    key: 'liquidRadius',
    label: 'Radius',
    min: 10,
    max: 400,
    step: 1,
    unit: 'px',
  },
  {
    type: 'range',
    key: 'liquidStrength',
    label: 'Strength',
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
  },
  {
    type: 'range',
    key: 'liquidBlur',
    label: 'Blur',
    min: 0,
    max: 48,
    step: 1,
    unit: 'px',
  },
  {
    type: 'range',
    key: 'liquidThreshold',
    label: 'Threshold',
    min: 1,
    max: 100,
    step: 1,
    unit: '%',
  },
];

export function liquidControls(p: Params) {
  if (!p.liquid) return controls.slice(0, 1);
  return p.liquidMode
    ? controls.filter(c => c.key !== 'liquidRadius')
    : controls;
}

export function liquidOptions(p: Params): LiquidOptions {
  return {
    enabled: !!p.liquid,
    mode: p.liquidMode ? 'goo' : 'spot',
    radius: p.liquidRadius,
    strength: p.liquidStrength,
    blur: p.liquidBlur,
    threshold: p.liquidThreshold,
  };
}

export function liquidProps(p: Params) {
  const { enabled, mode, radius, strength, blur, threshold } = liquidOptions(p);
  return `${enabled ? '' : 'enabled={false} '}mode="${mode}"${mode === 'spot' ? ` radius={${radius}}` : ''} strength={${strength}} blur={${blur}} threshold={${threshold}}`;
}
