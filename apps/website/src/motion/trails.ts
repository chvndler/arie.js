import {
  damp,
  createBadgeSimulation,
  createSpring2D,
  toDegrees,
} from 'arie-js';
import type { Params } from '../presets/types';

export type Trail = 'trail' | 'badge-trail';
export type Sample = { t: number; x: number; y: number; down: boolean };
export type Take = {
  width: number;
  height: number;
  seed: number;
  samples: Sample[];
};
export type Item = {
  id: number;
  x: number;
  y: number;
  sx: number;
  sy: number;
  rotation: number;
  opacity: number;
  width: number;
  height: number;
  radius: number;
  color: number[];
  text?: string;
  display?: string;
  outlined?: boolean;
};
export const themes = ['spectrum', 'sunset', 'tide'] as const;

export function cursorStep(
  { count, stiffness, damping, falloff, stretch }: Params,
  start = { x: 0, y: 0 }
) {
  const springs = Array.from({ length: count }, () =>
    createSpring2D(start, { stiffness, damping })
  );
  return (dt: number, lead: { x: number; y: number }, reduced = false) => {
    let active = false;
    const dots = springs.map((spring, i) => {
      if (reduced) {
        spring.x.set(lead.x);
        spring.y.set(lead.y);
      }
      lead = spring.step(dt, lead);
      active ||= !spring.resting;
      const scale = 1 - (i / count) * falloff;
      const head = i === 0 && stretch > 0;
      const speed = Math.hypot(spring.x.velocity, spring.y.velocity);
      return {
        ...lead,
        scaleX: head
          ? scale * (1 + Math.min(speed / 1600, 1.6) * stretch)
          : scale,
        scaleY: scale,
        rotate: head
          ? toDegrees(Math.atan2(spring.y.velocity, spring.x.velocity))
          : 0,
      };
    });
    return { dots, active };
  };
}

// Convert HSL to AE's normalized RGB channels.
function rgb(h: number, s: number, l: number) {
  const light = l / 100,
    a = (s / 100) * Math.min(light, 1 - light);
  return [0, 8, 4].map(n => {
    const k = (n + h / 30) % 12;
    return light - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
  });
}

// Scrubbing and simulation share the same interpolation between pointer events.
export function pointAt(samples: Sample[], t: number): Sample {
  let index = 0,
    end = samples.length;
  while (index + 1 < end) {
    const mid = Math.floor((index + end) / 2);
    if (samples[mid].t <= t) index = mid;
    else end = mid;
  }
  const a = samples[index],
    b = samples[index + 1] ?? a;
  const k = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0;
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    down: a.down,
    t,
  };
}

export function simulate(take: Take, kind: Trail, p: Params) {
  const { width, height, samples, seed } = take;
  const last = samples[samples.length - 1];
  const cursor = kind === 'trail' ? cursorStep(p, samples[0]) : null;
  const badges =
    kind === 'badge-trail'
      ? createBadgeSimulation({
          width,
          height,
          seed,
          theme: themes[p.theme],
          dropMs: p.dropMs,
          minTravel: p.minTravel,
          maxLive: p.maxLive,
          telemetry: !!p.telemetry,
        })
      : null;
  let prev = samples[0],
    vx = 0,
    vy = 0,
    angle = 0;
  // Resample irregular pointer events before running either simulation.
  return Array.from(
    { length: Math.ceil(last.t * 60) + 55 },
    (_, frame): Item[] => {
      const t = frame / 60;
      const point = pointAt(samples, t);
      vx = damp(vx, (point.x - prev.x) * 60, 18, 1 / 60);
      vy = damp(vy, (point.y - prev.y) * 60, 18, 1 / 60);
      const speed = Math.hypot(vx, vy);
      prev = point;
      if (badges) {
        return badges(t <= last.t ? { ...point, speed } : null).map(b => ({
          id: b.born,
          x: b.x,
          y: b.y,
          sx: b.scale,
          sy: b.scale,
          rotation: b.rotation,
          opacity: b.opacity,
          width: b.width,
          height: b.height,
          radius: [b.height / 2, 3, 0][p.variant],
          text: b.text,
          display: b.display,
          outlined: b.outlined,
          color: b.outlined
            ? rgb(b.from, 68, 30)
            : rgb((b.from + b.to) / 2, b.saturation, b.lightness + 3),
        }));
      }
      return cursor!(1 / 60, point).dots.map((dot, id) => {
        // Ellipses repeat every half turn. Avoid spins across the angle boundary.
        if (!id)
          angle +=
            dot.rotate - angle - 180 * Math.round((dot.rotate - angle) / 180);
        const mix = id / Math.max(1, p.count - 1);
        return {
          id,
          x: dot.x,
          y: dot.y,
          sx: dot.scaleX,
          sy: dot.scaleY,
          rotation: id ? 0 : angle,
          opacity: 1,
          width: p.size,
          height: p.size,
          radius: p.size / 2,
          color: [36 + 36 * mix, 37 + 49 * mix, 38 + 15 * mix].map(
            c => c / 255
          ),
        };
      });
    }
  );
}
