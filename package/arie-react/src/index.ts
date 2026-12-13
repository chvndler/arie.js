// Framework-agnostic core (also available from `arie-js/core`).
export * from './core/index.js';

// React adapter.
export {
  ArieProvider,
  useArieBus,
  useIsomorphicLayoutEffect,
  type ArieProviderProps,
} from './react/context.js';
export {
  useArieFrame,
  useArieEffect,
  useArieTarget,
  useArieMotion,
  useArieVars,
  useArieSpring,
  useArieSpring2D,
  shallowEqual,
  resolveElement,
  type ArieTargetRef,
  type MotionContext,
  type MotionOutput,
  type MotionOptions,
  type VarsOptions,
} from './react/hooks.js';
export {
  Arie,
  ArieCursorPosition,
  AriePosition,
  ArieDot,
  type ArieDotProps,
  type CoordinateSpace,
} from './react/components.js';

// 1.x compatibility wrappers (deprecated).
export {
  useArie,
  useArieCursor,
  useArieDot,
  useAriePosition,
  useArieScroll,
  type Cursor,
  type SelectedElement,
  type CursorDot,
  type CursorDotPosition,
} from './react/compat.js';
export {
  PixelDissolve,
  type PixelDissolveProps,
} from './react/pixel-dissolve.js';
export { ThermalTrail, type ThermalTrailProps } from './react/thermal-trail.js';
export {
  ArieFluidType,
  type ArieFluidTypeProps,
} from './react/arie-fluid-type.js';
export { Chladni, type ChladniProps } from './react/chladni.js';
export { SlitScan, type SlitScanProps } from './react/slit-scan.js';
export {
  ElasticInk,
  type ElasticInkProps,
  LiquidInk,
  type LiquidInkProps,
} from './react/elastic-ink.js';
export { Orbit, type OrbitProps } from './react/orbit/index.js';
export { SlideStack, type SlideStackProps } from './react/slide-stack/index.js';
export {
  BadgeTrail,
  type BadgeTrailProps,
  type BadgeTrailTheme,
  type BadgeTrailVariant,
} from './react/badge-trail/index.js';
export { TileField, type TileFieldProps } from './react/tile-field.js';

export { createBadgeSimulation } from './react/badge-trail/engine.js';
export {
  Liquid,
  LiquidFilter,
  type LiquidProps,
  type LiquidOptions,
} from './react/liquid-effect.js';
