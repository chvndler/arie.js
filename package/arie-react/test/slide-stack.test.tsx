import { cleanup, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { ArieProvider, SlideStack, type SlideStackProps } from '../src';
import { createTestBus, pointer, stubRect } from './helpers';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const rect = { left: 0, top: 0, width: 400, height: 300 };

function setup(props: SlideStackProps = {}) {
  const gradient = { addColorStop: vi.fn() };
  const ctx = {
    canvas: {},
    setTransform: vi.fn(),
    fillRect: vi.fn(),
    stroke: vi.fn(),
    beginPath: vi.fn(),
    fill: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    closePath: vi.fn(),
    translate: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    fillText: vi.fn(),
    createPattern: vi.fn(),
    createImageData: () => ({ data: new Uint8ClampedArray(4) }),
    putImageData: vi.fn(),
    createLinearGradient: () => gradient,
    measureText: () => ({ width: 36 }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D
  );
  const loop = createTestBus();
  const demo = (settings: SlideStackProps) => (
    <ArieProvider bus={loop.bus}>
      <SlideStack {...settings} />
    </ArieProvider>
  );
  const { getByRole, rerender, unmount } = render(demo(props));
  const canvas = getByRole('img');
  stubRect(canvas, rect);
  loop.flush();
  return {
    loop,
    ctx,
    gradient,
    canvas,
    unmount,
    update: (next: SlideStackProps) => rerender(demo(next)),
  };
}

it('renders an accessible canvas on the server', () => {
  expect(renderToString(<SlideStack alt="Wave" />)).toContain(
    'aria-label="Wave"'
  );
});

it('draws a single hull behind five staggered rows and reverses the phase offset', () => {
  const { loop, ctx, gradient, update } = setup({
    paused: true,
    stagger: -0.1,
    rightLabel: 'Next',
  });
  expect(ctx.fill).toHaveBeenCalledTimes(1);
  expect(gradient.addColorStop).toHaveBeenCalledTimes(5);
  expect(ctx.fillRect).toHaveBeenCalledTimes(6);
  expect(ctx.fillText.mock.calls[0][0]).toBe('Next');
  const x = ctx.fillRect.mock.calls[2][0];
  expect(loop.pending()).toBe(false);
  ctx.fillRect.mockClear();
  update({ paused: true, stagger: 0.1 });
  loop.flush();
  expect(ctx.fillRect.mock.calls[2][0]).toBeGreaterThan(x);
  expect(loop.pending()).toBe(false);
});

it('reacts to the pointer, suspends offscreen and detaches', () => {
  const { loop, ctx, canvas, unmount } = setup({
    stagger: 0,
    traverse: 0.05,
    dwell: 5,
  });
  for (let i = 0; i < 12; i++) loop.flush();
  const x = ctx.fillRect.mock.lastCall?.[0];
  pointer('move', 390, 260);
  loop.flush();
  expect(ctx.fillRect.mock.lastCall?.[0]).toBeGreaterThan(x);
  expect(loop.pending()).toBe(true);
  stubRect(canvas, { ...rect, top: 2000 });
  loop.bus.invalidate();
  for (let i = 0; i < 60; i++) loop.flush();
  expect(loop.pending()).toBe(false);
  unmount();
  expect(loop.bus.attached).toBe(false);
});

it('keeps a single still during reduced motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const { ctx, loop } = setup();
  pointer('move', 120, 90);
  for (let i = 0; i < 60; i++) loop.flush();
  expect(ctx.fill).toHaveBeenCalledTimes(1);
  expect(loop.pending()).toBe(false);
});

it('freezes the last frame without clearing the wake and resumes', () => {
  const { loop, ctx, update } = setup();
  loop.flush();
  ctx.fill.mockClear();
  update({ paused: true });
  loop.flush();
  expect(ctx.fill).not.toHaveBeenCalled();
  expect(loop.pending()).toBe(false);
  update({ paused: false });
  loop.flush();
  expect(ctx.fill).toHaveBeenCalledTimes(1);
  expect(loop.pending()).toBe(true);
});
