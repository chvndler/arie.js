import { round } from './math';
import type { ArieFrame, TargetState } from './types.js';

export type VarValues = Record<string, number | string | boolean>;

/**
 * Convert values into CSS custom properties: `{ u: 0.5 }` → `{ '--arie-u': '0.5' }`.
 * Numbers are unitless (multiply in CSS: `calc(var(--arie-x) * 1px)`), booleans become 0/1.
 */
export const toCssVars = (
  values: VarValues,
  prefix = 'arie'
): Record<`--${string}`, string> => {
  const out: Record<`--${string}`, string> = {};
  for (const key in values) {
    out[`--${prefix}-${key}`] = formatVar(values[key]);
  }
  return out;
};

const formatVar = (value: number | string | boolean): string =>
  typeof value === 'number'
    ? String(round(value, 3))
    : typeof value === 'boolean'
      ? value
        ? '1'
        : '0'
      : value;

/** Write custom properties straight to an element. Skips writes when unchanged. */
export const setCssVars = (
  element: { style: CSSStyleDeclaration } | null | undefined,
  values: VarValues,
  prefix = 'arie'
): void => {
  if (!element) return;
  const style = element.style;
  for (const key in values) {
    const name = `--${prefix}-${key}`;
    const next = formatVar(values[key]);
    if (style.getPropertyValue(name) !== next) style.setProperty(name, next);
  }
};

export const pointerVars = ({ pointer }: Pick<ArieFrame, 'pointer'>) => ({
  x: pointer.x,
  y: pointer.y,
  u: pointer.u,
  v: pointer.v,
  nx: pointer.nx,
  ny: pointer.ny,
  angle: pointer.angle,
  distance: pointer.distance,
  vx: pointer.vx,
  vy: pointer.vy,
  speed: pointer.speed,
  pressure: pointer.pressure,
  down: pointer.down,
});

export const scrollVars = ({ scroll }: Pick<ArieFrame, 'scroll'>) => ({
  'scroll-y': scroll.y,
  'scroll-progress': scroll.progress,
  'scroll-velocity': scroll.velocity,
  'scroll-direction': scroll.direction,
});

export const targetVars = (target: TargetState) => ({
  u: target.u,
  v: target.v,
  nx: target.nx,
  ny: target.ny,
  angle: target.angle,
  distance: target.distance,
  hover: target.hover,
  pressure: target.pressure,
  down: target.down,
  progress: target.progress,
  sticky: target.sticky,
});

export interface TransformValues {
  /** px */
  x?: number;
  y?: number;
  z?: number;
  /** deg */
  rotate?: number;
  rotateX?: number;
  rotateY?: number;
  scale?: number;
  scaleX?: number;
  scaleY?: number;
  /** deg */
  skewX?: number;
  skewY?: number;
}

/** Build a CSS `transform` string. Omitted values are left out entirely. */
export const toTransform = (t: TransformValues): string => {
  const parts: string[] = [];
  if (t.x !== undefined || t.y !== undefined || t.z !== undefined) {
    parts.push(
      `translate3d(${round(t.x ?? 0)}px, ${round(t.y ?? 0)}px, ${round(t.z ?? 0)}px)`
    );
  }
  if (t.rotate !== undefined) parts.push(`rotate(${round(t.rotate)}deg)`);
  if (t.rotateX !== undefined) parts.push(`rotateX(${round(t.rotateX)}deg)`);
  if (t.rotateY !== undefined) parts.push(`rotateY(${round(t.rotateY)}deg)`);
  if (t.scale !== undefined) parts.push(`scale(${round(t.scale)})`);
  if (t.scaleX !== undefined) parts.push(`scaleX(${round(t.scaleX)})`);
  if (t.scaleY !== undefined) parts.push(`scaleY(${round(t.scaleY)})`);
  if (t.skewX !== undefined) parts.push(`skewX(${round(t.skewX)}deg)`);
  if (t.skewY !== undefined) parts.push(`skewY(${round(t.skewY)}deg)`);
  return parts.length ? parts.join(' ') : 'none';
};
