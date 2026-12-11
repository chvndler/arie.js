import { describe, expect, it } from 'vitest';
import {
  clamp,
  damp,
  invLerp,
  lerp,
  magnetic,
  mapRange,
  normalize,
  parallax,
  pointInRect,
  polar,
  rectCenter,
  round,
  scrub,
  stickyProgress,
  viewProgress,
  wrapAngle,
} from '../src/core/math';

describe('clamp / lerp / invLerp', () => {
  it('clamps to [0, 1] by default', () => {
    expect(clamp(-1)).toBe(0);
    expect(clamp(2)).toBe(1);
    expect(clamp(0.3)).toBe(0.3);
    expect(clamp(15, 10, 12)).toBe(12);
  });

  it('interpolates and inverts', () => {
    expect(lerp(10, 20, 0.25)).toBe(12.5);
    expect(invLerp(10, 20, 12.5)).toBe(0.25);
    expect(invLerp(5, 5, 100)).toBe(0);
  });
});

describe('mapRange', () => {
  it('maps between ranges and clamps by default', () => {
    expect(mapRange(50, 0, 100, 0, 1)).toBe(0.5);
    expect(mapRange(150, 0, 100, 0, 1)).toBe(1);
    expect(mapRange(0.5, 0, 1, -30, 30)).toBe(0);
  });

  it('can extrapolate', () => {
    expect(mapRange(150, 0, 100, 0, 1, false)).toBe(1.5);
  });

  it('supports inverted output ranges', () => {
    expect(mapRange(0.25, 0, 1, 100, 0)).toBe(75);
  });
});

describe('normalize', () => {
  it('returns 0–1 and 0.5 for empty sizes', () => {
    expect(normalize(256, 1024)).toBe(0.25);
    expect(normalize(-10, 100)).toBe(0);
    expect(normalize(10, 0)).toBe(0.5);
  });
});

describe('polar', () => {
  it('measures clockwise degrees from +x in screen space', () => {
    expect(polar({ x: 10, y: 0 }).angle).toBe(0);
    expect(polar({ x: 0, y: 10 }).angle).toBe(90);
    expect(polar({ x: -10, y: 0 }).angle).toBe(180);
    expect(polar({ x: 0, y: -10 }).angle).toBe(270);
  });

  it('measures distance from an origin', () => {
    const p = polar({ x: 13, y: 14 }, { x: 10, y: 10 });
    expect(p.distance).toBe(5);
  });

  it('wraps any angle into [0, 360)', () => {
    expect(wrapAngle(-90)).toBe(270);
    expect(wrapAngle(720)).toBe(0);
    expect(Object.is(wrapAngle(-0), 0)).toBe(true);
  });
});

describe('rect helpers', () => {
  const rect = { left: 10, top: 20, width: 100, height: 50 };
  it('finds the center and containment', () => {
    expect(rectCenter(rect)).toEqual({ x: 60, y: 45 });
    expect(pointInRect({ x: 60, y: 45 }, rect)).toBe(true);
    expect(pointInRect({ x: 9, y: 45 }, rect)).toBe(false);
  });
});

describe('damp', () => {
  it('converges toward the target independent of frame rate', () => {
    let a = 0;
    for (let i = 0; i < 60; i++) a = damp(a, 1, 10, 1 / 60);
    let b = 0;
    for (let i = 0; i < 120; i++) b = damp(b, 1, 10, 1 / 120);
    expect(a).toBeCloseTo(b, 6);
    expect(a).toBeGreaterThan(0.99);
  });

  it('does not move with dt = 0', () => {
    expect(damp(0.2, 1, 10, 0)).toBe(0.2);
  });
});

describe('parallax', () => {
  it('scales a centered input by depth and range', () => {
    expect(parallax(1, 0.5, 40)).toBe(20);
    expect(parallax(-1, 1)).toBe(-40);
    expect(parallax(0, 3)).toBe(0);
  });
});

describe('magnetic', () => {
  const rect = { left: 0, top: 0, width: 100, height: 100 };

  it('pulls toward the pointer inside the radius', () => {
    const m = magnetic({ x: 80, y: 50 }, rect, { radius: 100, strength: 0.5 });
    expect(m.active).toBe(true);
    expect(m.x).toBeGreaterThan(0);
    expect(m.y).toBe(0);
  });

  it('is zero outside the radius', () => {
    expect(magnetic({ x: 500, y: 500 }, rect, { radius: 50 })).toEqual({
      x: 0,
      y: 0,
      active: false,
    });
  });

  it('falls off to zero at the edge', () => {
    const near = magnetic({ x: 60, y: 50 }, rect, { radius: 100, strength: 1 });
    const far = magnetic({ x: 190, y: 50 }, rect, { radius: 100, strength: 1 });
    expect(near.x / 10).toBeGreaterThan(far.x / 140);
  });
});

describe('scroll progress', () => {
  it('scrubs between two offsets, clamped', () => {
    expect(scrub(250, 0, 1000)).toBe(0.25);
    expect(scrub(-10, 0, 1000)).toBe(0);
    expect(scrub(2000, 0, 1000)).toBe(1);
  });

  it('computes view progress through the viewport', () => {
    expect(viewProgress({ top: 800, height: 200 }, 800)).toBe(0);
    expect(viewProgress({ top: 300, height: 200 }, 800)).toBe(0.5);
    expect(viewProgress({ top: -200, height: 200 }, 800)).toBe(1);
  });

  it('computes sticky progress for tall sections', () => {
    expect(stickyProgress({ top: 0, height: 3000 }, 1000)).toBe(0);
    expect(stickyProgress({ top: -1000, height: 3000 }, 1000)).toBe(0.5);
    expect(stickyProgress({ top: -5000, height: 3000 }, 1000)).toBe(1);
  });
});

describe('round', () => {
  it('rounds to decimals', () => {
    expect(round(1.23456)).toBe(1.235);
    expect(round(1.5, 0)).toBe(2);
  });
});
