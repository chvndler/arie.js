import { trailPreset } from './cursor-trail';
import { gazePreset } from './gaze';
import { magneticPreset } from './magnetic-button';
import { parallaxPreset } from './parallax-stack';
import { scrubPreset } from './scrub-type';
import type { Preset } from './types';

export const presets: Preset[] = [
  gazePreset,
  scrubPreset,
  trailPreset,
  parallaxPreset,
  magneticPreset,
];

export type { Preset, Params, ParamDef, RangeParam } from './types';
