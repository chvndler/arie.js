import { describe, expect, it, vi } from 'vitest';
import { setCssVars, toCssVars, toTransform } from '../src/core/output';
import { createSpring, createSpring2D } from '../src/core/spring';
import { createStore } from '../src/core/store';

describe('createSpring', () => {
  it('settles on the target and snaps to rest', () => {
    const s = createSpring(0, { stiffness: 200, damping: 20 });
    for (let i = 0; i < 240; i++) s.step(1 / 60, 100);
    expect(s.value).toBe(100);
    expect(s.velocity).toBe(0);
    expect(s.resting).toBe(true);
  });

  it('overshoots when under-damped', () => {
    const s = createSpring(0, { stiffness: 300, damping: 5 });
    let max = 0;
    for (let i = 0; i < 120; i++) max = Math.max(max, s.step(1 / 60, 1));
    expect(max).toBeGreaterThan(1);
  });

  it('is stable at different frame rates', () => {
    const a = createSpring(0);
    const b = createSpring(0);
    for (let i = 0; i < 30; i++) a.step(1 / 30, 1);
    for (let i = 0; i < 120; i++) b.step(1 / 120, 1);
    expect(a.value).toBeCloseTo(b.value, 3);
  });

  it('set() jumps without velocity', () => {
    const s = createSpring(0);
    s.step(1 / 60, 10);
    s.set(5);
    expect(s.value).toBe(5);
    expect(s.velocity).toBe(0);
    expect(s.target).toBe(5);
  });

  it('works in 2D', () => {
    const s = createSpring2D({ x: 0, y: 0 });
    for (let i = 0; i < 300; i++) s.step(1 / 60, { x: 10, y: -10 });
    expect(s.x.value).toBe(10);
    expect(s.y.value).toBe(-10);
    expect(s.resting).toBe(true);
  });
});

describe('createStore', () => {
  it('notifies on change only', () => {
    const store = createStore(1);
    const listener = vi.fn();
    store.subscribe(listener);
    store.set(1);
    expect(listener).not.toHaveBeenCalled();
    store.set(2);
    expect(listener).toHaveBeenCalledWith(2, 1);
    store.set(p => p + 1);
    expect(store.get()).toBe(3);
  });

  it('fires onActive / onIdle around the subscriber lifecycle', () => {
    const onActive = vi.fn();
    const onIdle = vi.fn();
    const store = createStore(0, { onActive, onIdle });
    const a = store.subscribe(() => {});
    const b = store.subscribe(() => {});
    expect(onActive).toHaveBeenCalledTimes(1);
    a();
    a();
    expect(onIdle).not.toHaveBeenCalled();
    b();
    expect(onIdle).toHaveBeenCalledTimes(1);
    expect(store.size).toBe(0);
  });

  it('tolerates unsubscribing during notification', () => {
    const store = createStore(0);
    const calls: string[] = [];
    const offA = store.subscribe(() => {
      calls.push('a');
      offA();
    });
    store.subscribe(() => calls.push('b'));
    store.set(1);
    store.set(2);
    expect(calls).toEqual(['a', 'b', 'b']);
  });
});

describe('output', () => {
  it('builds CSS variables with rounding and booleans', () => {
    expect(toCssVars({ u: 0.123456, hover: true, label: 'x' })).toEqual({
      '--arie-u': '0.123',
      '--arie-hover': '1',
      '--arie-label': 'x',
    });
    expect(toCssVars({ u: 1 }, 'fx')).toEqual({ '--fx-u': '1' });
  });

  it('writes CSS variables to an element', () => {
    const el = document.createElement('div');
    setCssVars(el, { progress: 0.5, down: false });
    expect(el.style.getPropertyValue('--arie-progress')).toBe('0.5');
    expect(el.style.getPropertyValue('--arie-down')).toBe('0');
    setCssVars(null, { a: 1 });
  });

  it('builds transforms', () => {
    expect(toTransform({})).toBe('none');
    expect(toTransform({ x: 1.23456, rotate: 45, scale: 2 })).toBe(
      'translate3d(1.235px, 0px, 0px) rotate(45deg) scale(2)'
    );
  });
});
