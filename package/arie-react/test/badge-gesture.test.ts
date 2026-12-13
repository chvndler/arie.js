import { expect, it } from 'vitest';
import { GestureTracker } from '../src/react/badge-trail/gesture';

it('distinguishes slow travel, fast movement, a turn and repeated reversals', () => {
  const tracker = new GestureTracker();
  const move = (x: number, t: number) => tracker.sample(x, 0, t, false);
  expect(move(0, 0)).toBe('slow');
  expect(move(10, 60)).toBe('slow');
  expect(move(60, 100)).toBe('fast');
  expect(move(20, 140)).toBe('turn');
  expect(move(60, 180)).toBe('shake');
  expect(move(20, 220)).toBe('shake');
  expect(move(21, 340)).toBe('stop');
  expect(move(30, 420)).toBe('slow');
});

it.each([1, -1])(
  'detects circular motion in direction %i across the angle boundary',
  sign => {
    const tracker = new GestureTracker();
    const step = (i: number) =>
      tracker.sample(
        100 + 80 * Math.cos((sign * i * Math.PI) / 8),
        100 + 80 * Math.sin((sign * i * Math.PI) / 8),
        i * 40,
        false
      );
    for (let i = 0; i < 16; i++) step(i);
    expect(step(16)).toBe('circle');
    for (let i = 17; i < 48; i++) expect(step(i)).toBe('circle');
  }
);

it('prioritizes drag over reversals and ignores tiny movements after release', () => {
  const tracker = new GestureTracker();
  tracker.sample(10, 10, 0, false);
  expect(tracker.sample(100, 10, 16, true)).toBe('drag');
  expect(tracker.sample(10, 10, 32, true)).toBe('drag');
  expect(tracker.sample(20, 10, 90, false)).toBe('slow');
  expect(tracker.sample(19, 11, 240, false)).toBe('slow');
});

it('picks up a one-frame flick after a long pause', () => {
  const tracker = new GestureTracker();
  tracker.sample(20, 20, 0, false);
  expect(tracker.sample(200, 20, 950, false)).toBe('fast');
  expect(tracker.sample(200, 20, 1060, false)).toBe('stop');
});
