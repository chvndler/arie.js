import type { ComponentType } from 'react';

export type Params = Record<string, number>;

export interface RangeParam {
  key: string;
  label: string;
  type: 'range';
  min: number;
  max: number;
  step: number;
  unit?: string;
}

export interface ToggleParam {
  key: string;
  label: string;
  type: 'toggle';
}

export interface SelectParam {
  key: string;
  label: string;
  type: 'select';
  options: { value: number; label: string }[];
}

export type ParamDef = RangeParam | ToggleParam | SelectParam;

export interface Preset {
  id: string;
  title: string;
  kicker: string;
  description: string;
  /** Signals the preset reads, shown as chips. */
  signals: string[];
  params: ParamDef[];
  defaults: Params;
  Stage: ComponentType<{ params: Params }>;
  /** Stage interaction hint. */
  hint: string;
  /** Local asset used by the example code. */
  asset?: string | ((params: Params) => string | undefined);
  exportJsx(params: Params): string;
  exportCss(params: Params): string;
}
