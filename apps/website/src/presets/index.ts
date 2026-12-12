import { dissolvePreset } from './dissolve';
import { thermalPreset } from './thermal';
import { springPreset } from './spring-response';
import { trailPreset } from './cursor-trail';
import { fieldPreset } from './vector-field';
import { magneticPreset } from './magnetic-button';
import { parallaxPreset } from './parallax-stack';
import { scrubPreset } from './scrub-type';
import type { Preset } from './types';

export const presets: Preset[] = [
  thermalPreset,
  dissolvePreset,
  springPreset,
  fieldPreset,
  scrubPreset,
  trailPreset,
  parallaxPreset,
  magneticPreset,
];

export type { Preset, Params, ParamDef } from './types';
