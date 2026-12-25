import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { ArieProvider, ElasticInk } from '../src';
import { createTestBus, pointer, stubRect } from './helpers';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('provides accessible text and path markup on the server', () => {
  expect(renderToString(<ElasticInk text="arie" />)).toContain(
    'aria-label="arie"'
  );
  expect(
    renderToString(
      <ElasticInk path="M0 0L10 10" viewBox={[0, 0, 10, 10]} alt="Mark" />
    )
  ).toContain('aria-label="Mark"');
});

function setup() {
  const pixels = () => ({ data: new Uint8ClampedArray(1000 * 750 * 4) });
  const original = pixels(),
    output = pixels();
  // Black ink with a transparent counter, 80 pixels wide.
  const alpha = (x: number) => (375 * 1000 + x) * 4 + 3;
  for (let x = 0; x < 1000; x++)
    if (Math.abs(x - 500) > 40) original.data[alpha(x)] = 255;
  const draw = vi.fn();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
    createImageData: () => output,
    getImageData: () => original,
    putImageData: draw,
    clearRect: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    fillText: vi.fn(),
    measureText: () => ({
      width: 240,
      actualBoundingBoxAscent: 200,
      actualBoundingBoxDescent: 10,
    }),
  } as unknown as CanvasRenderingContext2D);
  const loop = createTestBus();
  const { getByRole, unmount } = render(
    <ArieProvider bus={loop.bus}>
      <ElasticInk text="O" />
    </ArieProvider>
  );
  stubRect(getByRole('img'), { left: 0, top: 0, width: 999, height: 749 });
  loop.flush();
  pointer('move', 500, 375);
  for (let i = 0; i < 80; i++) loop.flush();
  return { draw, alpha, original, output, loop, unmount };
}

it('expands counters locally, sleeps and restores the exact original on leave', () => {
  const { draw, alpha, original, output, loop, unmount } = setup();
  expect(original.data[alpha(555)]).toBe(255);
  expect(output.data[alpha(555)]).toBe(0);
  expect(output.data[alpha(750)]).toBe(255);
  expect(loop.pending()).toBe(false);
  pointer('move', 1005, 375);
  for (let i = 0; i < 100; i++) loop.flush();
  expect(draw.mock.lastCall?.[0]).toBe(original);
  expect(loop.pending()).toBe(false);
  unmount();
  expect(loop.bus.attached).toBe(false);
});

it('keeps the original artwork for reduced motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const { draw, original, unmount } = setup();
  expect(draw).toHaveBeenCalledTimes(1);
  expect(draw.mock.lastCall?.[0]).toBe(original);
  unmount();
});
