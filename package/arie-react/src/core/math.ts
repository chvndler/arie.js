/**
 * Pure math primitives. No DOM access, safe on the server and in workers.
 */

export interface Vec2 {
  x: number;
  y: number;
}

export interface Polar {
  /** Degrees in `[0, 360)`, 0 = +x (right), increasing clockwise in screen space. */
  angle: number;
  /** Euclidean distance in the input's units. */
  distance: number;
}

export interface RectLike {
  left: number;
  top: number;
  width: number;
  height: number;
}

export const clamp = (value: number, min = 0, max = 1): number =>
  value < min ? min : value > max ? max : value + 0; // `+ 0` turns -0 into 0

export const lerp = (from: number, to: number, t: number): number =>
  from + (to - from) * t;

/** Inverse of `lerp`: where `value` sits between `from` and `to` (unclamped). */
export const invLerp = (from: number, to: number, value: number): number =>
  from === to ? 0 : (value - from) / (to - from);

/**
 * Re-map `value` from `[inMin, inMax]` to `[outMin, outMax]`.
 * Clamped to the output range unless `clamped` is `false`.
 */
export const mapRange = (
  value: number,
  inMin: number,
  inMax: number,
  outMin = 0,
  outMax = 1,
  clamped = true
): number => {
  const t = invLerp(inMin, inMax, value);
  return lerp(outMin, outMax, clamped ? clamp(t) : t);
};

/** 0–1 position of `value` inside `[0, size]`. Returns 0.5 for empty ranges. */
export const normalize = (value: number, size: number): number =>
  size > 0 ? clamp(value / size) : 0.5;

export const toDegrees = (radians: number): number => (radians * 180) / Math.PI;
export const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Wrap any angle into `[0, 360)`. */
export const wrapAngle = (degrees: number): number => {
  const a = degrees % 360;
  return a < 0 ? a + 360 : a === 0 ? 0 : a;
};

/**
 * Angle and distance of `point` measured from `origin`.
 * The angle can be fed straight into CSS `rotate()` to aim an element's +x axis at the point.
 */
export const polar = (point: Vec2, origin: Vec2 = { x: 0, y: 0 }): Polar => {
  const dx = point.x - origin.x;
  const dy = point.y - origin.y;
  return {
    angle: wrapAngle(toDegrees(Math.atan2(dy, dx))),
    distance: Math.hypot(dx, dy),
  };
};

export const rectCenter = (rect: RectLike): Vec2 => ({
  x: rect.left + rect.width / 2,
  y: rect.top + rect.height / 2,
});

export const pointInRect = (point: Vec2, rect: RectLike): boolean =>
  point.x >= rect.left &&
  point.x <= rect.left + rect.width &&
  point.y >= rect.top &&
  point.y <= rect.top + rect.height;

/**
 * Frame-rate independent exponential smoothing.
 * `lambda` is the decay rate per second (higher = snappier); `dt` is in seconds.
 */
export const damp = (
  current: number,
  target: number,
  lambda: number,
  dt: number
): number => lerp(current, target, 1 - Math.exp(-lambda * dt));

/**
 * Offset for a parallax layer. `input` is a centered signal in `[-1, 1]`
 * (e.g. `pointer.nx`), `depth` scales it, `range` is the max travel in px.
 */
export const parallax = (input: number, depth: number, range = 40): number =>
  input * depth * range;

export interface MagneticOptions {
  /** Pull radius in px measured from the edge-inclusive center. Default 120. */
  radius?: number;
  /** 0–1 share of the pointer offset the element follows. Default 0.35. */
  strength?: number;
}

/**
 * Offset that pulls an element toward the pointer while it is inside `radius`
 * of the element's center, easing to zero at the edge of the radius.
 */
export const magnetic = (
  pointer: Vec2,
  rect: RectLike,
  { radius = 120, strength = 0.35 }: MagneticOptions = {}
): Vec2 & { active: boolean } => {
  const c = rectCenter(rect);
  const dx = pointer.x - c.x;
  const dy = pointer.y - c.y;
  const reach = radius + Math.max(rect.width, rect.height) / 2;
  const d = Math.hypot(dx, dy);
  if (d >= reach) return { x: 0, y: 0, active: false };
  const falloff = 1 - d / reach;
  return {
    x: dx * strength * falloff,
    y: dy * strength * falloff,
    active: true,
  };
};

/**
 * Scroll progress (0–1) between two scroll offsets. Clamped.
 */
export const scrub = (scroll: number, start: number, end: number): number =>
  clamp(invLerp(start, end, scroll));

/**
 * How far an element has travelled through the viewport:
 * 0 when its top touches the viewport bottom, 1 when its bottom leaves the top.
 */
export const viewProgress = (
  rect: Pick<RectLike, 'top' | 'height'>,
  viewportHeight: number
): number => scrub(viewportHeight - rect.top, 0, viewportHeight + rect.height);

/**
 * Progress of a tall (e.g. sticky) section: 0 when its top reaches the viewport top,
 * 1 when its bottom reaches the viewport bottom.
 */
export const stickyProgress = (
  rect: Pick<RectLike, 'top' | 'height'>,
  viewportHeight: number
): number => scrub(-rect.top, 0, Math.max(1, rect.height - viewportHeight));

/** Round to a fixed number of decimals without string allocation. */
export const round = (value: number, decimals = 3): number => {
  const f = 10 ** decimals;
  return Math.round(value * f) / f;
};
