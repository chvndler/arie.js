import { cleanup, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { ArieProvider, Orbit } from '../src';
import { createTestBus, pointer, stubRect } from './helpers';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const rect = { left: 0, top: 0, width: 400, height: 300 };
const cursors = [['Jo', '#543bfd']] as const;

function setup(scene: 'sphere' | 'cursors' = 'sphere') {
  vi.stubGlobal('Path2D', class {});
  const gradient = () => ({ addColorStop: vi.fn() });
  const ctx = {
    canvas: {},
    drawImage: vi.fn(),
    setTransform: vi.fn(),
    fillRect: vi.fn(),
    stroke: vi.fn(),
    arc: vi.fn(),
    beginPath: vi.fn(),
    fill: vi.fn(),
    rotate: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    fillText: vi.fn(),
    clip: vi.fn(),
    roundRect: vi.fn(),
    createLinearGradient: gradient,
    createRadialGradient: gradient,
    measureText: () => ({ width: 90 }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D
  );
  const loop = createTestBus();
  const demo = (paused: boolean) => (
    <ArieProvider bus={loop.bus}>
      <Orbit scene={scene} word="Together" cursors={cursors} paused={paused} />
    </ArieProvider>
  );
  const { getByRole, rerender, unmount } = render(demo(false));
  const canvas = getByRole('img');
  stubRect(canvas, rect);
  loop.flush();
  return {
    loop,
    ctx,
    canvas,
    unmount,
    pause: (value: boolean) => rerender(demo(value)),
  };
}

it('renders an accessible canvas on the server', () => {
  expect(renderToString(<Orbit alt="Team" />)).toContain('aria-label="Team"');
});

it('draws custom names, follows the pointer and suspends the loop', () => {
  const { loop, ctx, canvas, pause, unmount } = setup();
  expect(ctx.fillText.mock.calls[0][0]).toBe('Jo');
  pointer('down', 100, 100, { target: canvas });
  loop.flush();
  pointer('move', 180, 100);
  loop.flush();
  expect(ctx.fillText.mock.lastCall?.[0]).toBe('You');
  pointer('up', 180, 100);
  loop.flush();
  expect(loop.pending()).toBe(true);
  pause(true);
  loop.flush();
  // The shared bus continues until pointer velocity decays.
  ctx.stroke.mockClear();
  for (let i = 0; i < 60; i++) loop.flush();
  expect(ctx.stroke).not.toHaveBeenCalled();
  expect(loop.pending()).toBe(false);
  pause(false);
  loop.flush();
  expect(loop.pending()).toBe(true);
  stubRect(canvas, { ...rect, top: 2000 });
  loop.bus.invalidate();
  loop.flush();
  expect(loop.pending()).toBe(false);
  unmount();
  expect(loop.bus.attached).toBe(false);
});

it('draws once with reduced motion even as the pointer moves', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const { loop, ctx, unmount } = setup();
  pointer('move', 120, 90);
  for (let i = 0; i < 60; i++) loop.flush();
  expect(ctx.stroke).toHaveBeenCalledTimes(1);
  expect(loop.pending()).toBe(false);
  unmount();
});

it('reuses the glass while collaborators scatter and pause', () => {
  const { loop, ctx, pause, canvas } = setup('cursors');
  expect(canvas.getAttribute('aria-label')).toBe('Cursors around Together');
  const glass = ctx.drawImage.mock.calls[0][0];
  const [x, y] = ctx.translate.mock.calls.at(-2)!;
  pointer('move', x - 10, y);
  loop.flush();
  expect(ctx.translate.mock.calls.at(-2)?.[0]).toBeGreaterThan(x);
  expect(ctx.drawImage.mock.lastCall?.[0]).toBe(glass);
  expect(ctx.fillText.mock.lastCall?.[0]).toBe('Jo');
  pause(true);
  loop.flush();
  ctx.drawImage.mockClear();
  pointer('move', 30, 80);
  loop.flush();
  expect(ctx.drawImage).not.toHaveBeenCalled();
});

it('keeps the cursors scene still with reduced motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const { loop, ctx } = setup('cursors');
  pointer('move', 150, 120);
  for (let i = 0; i < 60; i++) loop.flush();
  expect(ctx.drawImage).toHaveBeenCalledTimes(1);
  expect(loop.pending()).toBe(false);
});
