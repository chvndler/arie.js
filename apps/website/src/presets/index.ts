import { badgeTrailPreset } from './badge-trail';
import { slideStackPreset } from './slide-stack';
import { orbitPreset } from './orbit';
import { elasticPreset, liquidPreset } from './elastic-ink';
import { fluidPreset } from './fluid-type';
import { slitPreset } from './slit-scan';
import { tileFieldPreset } from './tile-field';
import { chladniPreset } from './chladni';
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
  fluidPreset,
  elasticPreset,
  liquidPreset,
  slitPreset,
  tileFieldPreset,
  chladniPreset,
  orbitPreset,
  slideStackPreset,
  badgeTrailPreset,
  springPreset,
  fieldPreset,
  scrubPreset,
  trailPreset,
  parallaxPreset,
  magneticPreset,
];

export type { Preset, Params, ParamDef, RangeParam } from './types';
