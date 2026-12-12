import { act, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { ArieProvider, ThermalTrail } from '../src';
import { createTestBus, pointer, stubRect } from './helpers';

afterEach(() => vi.restoreAllMocks());

it('renders the ring or custom artwork without canvas access on the server', () => {
  const ring = renderToString(<ThermalTrail />);
  expect(ring.match(/<circle/g)).toHaveLength(12);
  const shape = renderToString(
    <ThermalTrail path="M0 0H100V100Z" alt="Triangle" />
  );
  expect(shape).toContain('aria-label="Triangle"');
  expect(shape).toContain('<path');
  expect(shape).not.toContain('<circle');
});

function mockCanvas() {
  class Pixels {
    data: Uint8ClampedArray;
    constructor(w: number, h: number) {
      this.data = new Uint8ClampedArray(w * h * 4);
    }
  }
  vi.stubGlobal('ImageData', Pixels);
  const putImageData = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    putImageData,
  } as unknown as CanvasRenderingContext2D);
  return putImageData;
}
afterEach(() => vi.unstubAllGlobals());

it('paints the default wake and responds to movement and press', () => {
  const draw = mockCanvas();
  const loop = createTestBus();
  const { getByRole, unmount } = render(
    <ArieProvider bus={loop.bus}>
      <ThermalTrail />
    </ArieProvider>
  );
  const canvas = getByRole('img');
  stubRect(canvas, { left: 0, top: 0, width: 336, height: 252 });
  const painted = () =>
    draw.mock.lastCall![0].data.filter(
      (v: number, i: number) => i % 4 === 0 && v < 240
    ).length;
  act(() => {
    loop.flush();
  });
  const rest = painted();
  expect(rest).toBeGreaterThan(0);
  act(() => {
    pointer('move', 60, 60, { target: canvas });
    for (let i = 0; i < 90; i++) loop.flush();
  });
  const moved = painted();
  expect(moved).not.toBe(rest);
  act(() => {
    pointer('down', 60, 60, { target: canvas });
    loop.flush();
  });
  expect(painted()).toBeGreaterThan(moved);
  act(() => {
    pointer('up', 60, 60, { target: canvas });
    loop.flush();
  });
  unmount();
});

it('resamples when path geometry changes but reuses it across bloom edits', () => {
  mockCanvas();
  const length = vi.fn(() => 100);
  const point = vi.fn((x: number) => ({ x, y: 20 }));
  const create = document.createElementNS.bind(document);
  vi.spyOn(document, 'createElementNS').mockImplementation((ns, name) => {
    const el = create(ns, name);
    if (name === 'path')
      Object.assign(el, { getTotalLength: length, getPointAtLength: point });
    return el;
  });
  const loop = createTestBus();
  const demo = (path: string, spread: number) => (
    <ArieProvider bus={loop.bus}>
      <ThermalTrail path={path} viewBox={[10, 20, 100, 40]} spread={spread} />
    </ArieProvider>
  );
  const { container, rerender, unmount } = render(demo('M10 20H110V60Z', 20));
  expect(container.querySelector('path')?.getAttribute('transform')).toContain(
    'translate(-60 -40)'
  );
  expect(point).toHaveBeenCalled();
  const samples = length.mock.calls.length;
  rerender(demo('M10 20H110V60Z', 40));
  expect(length).toHaveBeenCalledTimes(samples);
  rerender(demo('M10 20V60H110Z', 40));
  expect(length).toHaveBeenCalledTimes(samples + 1);
  unmount();
});

it('skips unrelated frames at rest and repaints when settings change', () => {
  const draw = mockCanvas();
  const loop = createTestBus();
  const demo = (spread: number) => (
    <ArieProvider bus={loop.bus}>
      <ThermalTrail spread={spread} />
    </ArieProvider>
  );
  const { getByRole, rerender, unmount } = render(demo(24));
  stubRect(getByRole('img'), { left: 0, top: 0, width: 336, height: 252 });
  act(() => {
    loop.flush();
  });
  expect(draw).toHaveBeenCalledTimes(1);
  act(() => {
    pointer('move', 500, 300);
    loop.flush();
  });
  expect(draw).toHaveBeenCalledTimes(1);
  rerender(demo(36));
  act(() => {
    loop.flush();
  });
  expect(draw).toHaveBeenCalledTimes(2);
  unmount();
});
