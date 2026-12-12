// Framework-agnostic core (also available from `arie-js/core`).
export * from './core';

// React adapter.
export {
  ArieProvider,
  useArieBus,
  useIsomorphicLayoutEffect,
  type ArieProviderProps,
} from './react/context';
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
} from './react/hooks';
export {
  Arie,
  ArieCursorPosition,
  AriePosition,
  ArieDot,
  type ArieDotProps,
  type CoordinateSpace,
} from './react/components';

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
} from './react/compat';
export { PixelDissolve, type PixelDissolveProps } from './react/pixel-dissolve';
export { ThermalTrail, type ThermalTrailProps } from './react/thermal-trail';
