export interface SpringConfig {
  /** Spring constant. Higher = faster. Default 170. */
  stiffness?: number;
  /** Friction. Higher = less bounce. Default 26. */
  damping?: number;
  /** Mass of the moving body. Default 1. */
  mass?: number;
  /** Below this velocity and distance the spring snaps to rest. Default 0.001. */
  precision?: number;
}

export interface Spring {
  value: number;
  velocity: number;
  target: number;
  /** Advance by `dt` seconds toward `target` (if given). Returns the new value. */
  step(dt: number, target?: number): number;
  /** Jump to `value` with zero velocity. */
  set(value: number): void;
  readonly resting: boolean;
}

const MAX_SUBSTEP = 1 / 120;

/**
 * Damped harmonic oscillator integrated with semi-implicit Euler and fixed
 * sub-steps, so behaviour is stable across 30/60/120 Hz displays.
 */
export const createSpring = (
  initial = 0,
  {
    stiffness = 170,
    damping = 26,
    mass = 1,
    precision = 0.001,
  }: SpringConfig = {}
): Spring => {
  const spring: Spring = {
    value: initial,
    velocity: 0,
    target: initial,
    get resting() {
      return (
        Math.abs(spring.velocity) < precision &&
        Math.abs(spring.target - spring.value) < precision
      );
    },
    step(dt, target) {
      if (target !== undefined) spring.target = target;
      let remaining = Math.min(Math.max(dt, 0), 0.1);
      while (remaining > 0) {
        const h = Math.min(remaining, MAX_SUBSTEP);
        const force =
          -stiffness * (spring.value - spring.target) -
          damping * spring.velocity;
        spring.velocity += (force / mass) * h;
        spring.value += spring.velocity * h;
        remaining -= h;
      }
      if (spring.resting) {
        spring.value = spring.target;
        spring.velocity = 0;
      }
      return spring.value;
    },
    set(value) {
      spring.value = value;
      spring.target = value;
      spring.velocity = 0;
    },
  };
  return spring;
};

export interface Spring2D {
  x: Spring;
  y: Spring;
  step(dt: number, target?: { x: number; y: number }): { x: number; y: number };
  readonly resting: boolean;
}

export const createSpring2D = (
  initial: { x: number; y: number } = { x: 0, y: 0 },
  config?: SpringConfig
): Spring2D => {
  const x = createSpring(initial.x, config);
  const y = createSpring(initial.y, config);
  return {
    x,
    y,
    step(dt, target) {
      return { x: x.step(dt, target?.x), y: y.step(dt, target?.y) };
    },
    get resting() {
      return x.resting && y.resting;
    },
  };
};
