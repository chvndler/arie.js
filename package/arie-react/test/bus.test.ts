import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeTarget, createArieBus } from '../src/core/bus';
import { createTestBus, pointer, stubRect } from './helpers';

const setViewport = (width: number, height: number) => {
  Object.defineProperty(window, 'innerWidth', {
    value: width,
    configurable: true,
  });
  Object.defineProperty(window, 'innerHeight', {
    value: height,
    configurable: true,
  });
};

beforeEach(() => setViewport(1000, 800));
afterEach(() => vi.restoreAllMocks());

describe('createArieBus', () => {
  it('attaches listeners lazily and detaches with the last consumer', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const remove = vi.spyOn(window, 'removeEventListener');
    const { bus } = createTestBus();
    expect(bus.attached).toBe(false);
    expect(add).not.toHaveBeenCalled();

    const offA = bus.subscribe(() => {});
    const offB = bus.onFrame(() => {});
    expect(bus.attached).toBe(true);
    const added = add.mock.calls.length;
    expect(added).toBeGreaterThan(0);

    offA();
    expect(bus.attached).toBe(true);
    offB();
    expect(bus.attached).toBe(false);
    expect(remove.mock.calls.length).toBe(added);
  });

  it('shares one listener set across many consumers', () => {
    const add = vi.spyOn(window, 'addEventListener');
    const { bus } = createTestBus();
    const offs = Array.from({ length: 5 }, () => bus.subscribe(() => {}));
    const once = add.mock.calls.length;
    offs.push(bus.onFrame(() => {}));
    expect(add.mock.calls.length).toBe(once);
    offs.forEach(off => off());
  });

  it('computes normalized, centered and polar pointer values in one frame', () => {
    const loop = createTestBus();
    const frames: number[] = [];
    loop.bus.subscribe(f => frames.push(f.frame));
    loop.flush(0);

    pointer('move', 750, 400);
    expect(loop.pending()).toBe(true);
    loop.flush(16);

    const { pointer: p } = loop.bus.getFrame();
    expect(p.x).toBe(750);
    expect(p.u).toBe(0.75);
    expect(p.v).toBe(0.5);
    expect(p.nx).toBe(0.5);
    expect(p.ny).toBe(0);
    expect(p.angle).toBe(0);
    expect(p.distance).toBe(250);
    expect(p.inside).toBe(true);
    expect(frames.length).toBe(2);
  });

  it('coalesces many events into a single frame', () => {
    const loop = createTestBus();
    const listener = vi.fn();
    loop.bus.subscribe(listener);
    loop.flush(0);
    listener.mockClear();
    for (let i = 0; i < 20; i++) pointer('move', i * 10, 10);
    loop.flush(16);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(loop.bus.getFrame().pointer.x).toBe(190);
  });

  it('tracks velocity and settles back to zero', () => {
    const loop = createTestBus();
    loop.bus.subscribe(() => {});
    pointer('move', 100, 100);
    loop.flush(0);
    pointer('move', 200, 100);
    loop.flush(16);
    expect(loop.bus.getFrame().pointer.vx).toBeGreaterThan(0);
    let t = 16;
    while (loop.pending() && t < 5000) loop.flush((t += 16));
    expect(loop.bus.getFrame().pointer.speed).toBe(0);
    expect(loop.pending()).toBe(false);
  });

  it('tracks press state and pressure', () => {
    const loop = createTestBus();
    loop.bus.subscribe(() => {});
    pointer('down', 10, 10, { pressure: 0.8 });
    loop.flush();
    expect(loop.bus.getFrame().pointer.down).toBe(true);
    expect(loop.bus.getFrame().pointer.pressure).toBeGreaterThan(0);
    pointer('up', 10, 10, { pressure: 0 });
    loop.flush();
    expect(loop.bus.getFrame().pointer.down).toBe(false);
  });

  it('records wheel direction and never throws on unknown input', () => {
    const loop = createTestBus();
    loop.bus.subscribe(() => {});
    window.dispatchEvent(new WheelEvent('wheel', { deltaY: 5 }));
    loop.flush();
    expect(loop.bus.getFrame().scroll.wheel).toBe(1);
    expect(() => window.dispatchEvent(new Event('scroll'))).not.toThrow();
  });

  it('computes scroll progress from the real scroll height', () => {
    Object.defineProperty(document.documentElement, 'scrollHeight', {
      value: 2800,
      configurable: true,
    });
    Object.defineProperty(window, 'scrollY', {
      value: 1000,
      configurable: true,
    });
    const loop = createTestBus();
    loop.bus.subscribe(() => {});
    window.dispatchEvent(new Event('scroll'));
    loop.flush();
    const { scroll } = loop.bus.getFrame();
    expect(scroll.maxY).toBe(2000);
    expect(scroll.progress).toBe(0.5);
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
  });

  it('keeps the loop alive while a frame callback asks for it', () => {
    const loop = createTestBus();
    let remaining = 3;
    loop.bus.onFrame(() => --remaining > 0);
    loop.flush();
    loop.flush();
    loop.flush();
    expect(remaining).toBe(0);
    expect(loop.pending()).toBe(false);
  });

  it('is inert without a window', () => {
    const bus = createArieBus({ window: undefined, requestFrame: undefined });
    expect(bus.getFrame().pointer.u).toBe(0.5);
  });
});

describe('targets', () => {
  it('reports element-relative state and ref-counts tracking', () => {
    const loop = createTestBus();
    const el = document.createElement('div');
    document.body.appendChild(el);
    stubRect(el, { left: 100, top: 100, width: 200, height: 100 });

    const a = loop.bus.track(el);
    const b = loop.bus.track(el);
    pointer('move', 300, 150);
    loop.flush();

    const t = a.get();
    expect(t).toBe(b.get());
    expect(t.u).toBe(1);
    expect(t.v).toBe(0.5);
    expect(t.nx).toBe(1);
    expect(t.angle).toBe(0);
    expect(t.distance).toBe(100);
    expect(t.hover).toBe(true);
    expect(t.visible).toBe(true);

    a.release();
    expect(loop.bus.attached).toBe(true);
    b.release();
    expect(loop.bus.attached).toBe(false);
    el.remove();
  });

  it('marks down only for presses that start inside the element', () => {
    const loop = createTestBus();
    const el = document.createElement('button');
    document.body.appendChild(el);
    stubRect(el, { left: 0, top: 0, width: 50, height: 50 });
    const h = loop.bus.track(el);
    pointer('down', 10, 10, { target: el });
    loop.flush();
    expect(h.get().down).toBe(true);
    pointer('up', 10, 10, { target: el });
    pointer('down', 10, 10, { target: document.body });
    loop.flush();
    expect(h.get().down).toBe(false);
    h.release();
    el.remove();
  });

  it('computeTarget handles empty rects without NaN', () => {
    const t = computeTarget(
      { x: 0, y: 0, inside: true, pressure: 0 },
      { left: 0, top: 0, width: 0, height: 0 },
      800,
      false
    );
    expect(Number.isNaN(t.nx)).toBe(false);
    expect(t.u).toBe(0.5);
  });
});
