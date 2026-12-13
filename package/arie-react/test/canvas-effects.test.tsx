import { render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import {
  ArieProvider,
  ArieFluidType,
  Chladni,
  SlitScan,
  TileField,
} from '../src';
import { createTestBus, pointer, stubRect } from './helpers';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const rect = { left: 0, top: 0, width: 400, height: 300 };

function canvasMock() {
  const data = new Uint8ClampedArray(1344 * 420 * 4);
  data[(300 * 800 + 396) * 4 + 3] = 255;
  data[(212 * 1344 + 676) * 4 + 3] = 255;
  const ctx = {
    drawImage: vi.fn(),
    fillRect: vi.fn(),
    clearRect: vi.fn(),
    rect: vi.fn(),
    arc: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    fill: vi.fn(),
    moveTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    save: vi.fn(),
    restore: vi.fn(),
    fillText: vi.fn(),
    clip: vi.fn(),
    lineTo: vi.fn(),
    measureText: () => ({
      width: 300,
      actualBoundingBoxAscent: 200,
      actualBoundingBoxDescent: 0,
    }),
    getImageData: () => ({ data }),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D
  );
  return ctx;
}

it('provides accessible labels without requiring a canvas on the server', () => {
  const html = renderToString(
    <>
      <ArieFluidType text="Ink" />
      <SlitScan alt="Scan" />
      <Chladni alt="Plate" />
    </>
  );
  for (const name of ['Ink', 'Scan', 'Plate'])
    expect(html).toContain('aria-label="' + name + '"');
});

it('pulls the sampled glyph edge and releases the loop on unmount', () => {
  const ctx = canvasMock(),
    loop = createTestBus();
  const { getByRole, unmount } = render(
    <ArieProvider bus={loop.bus}>
      <ArieFluidType text="Ink" />
    </ArieProvider>
  );
  stubRect(getByRole('img'), rect);
  loop.flush();
  expect(ctx.arc).not.toHaveBeenCalled();
  pointer('move', 210, 125);
  loop.flush();
  expect(ctx.arc.mock.lastCall?.slice(0, 2)).toEqual([420, 250]);
  expect(ctx.quadraticCurveTo).toHaveBeenCalledTimes(2);
  unmount();
  expect(loop.bus.attached).toBe(false);
});

it('settles the requested grains and responds to a new pointer position', () => {
  const ctx = canvasMock(),
    loop = createTestBus();
  const { getByRole, unmount } = render(
    <ArieProvider bus={loop.bus}>
      <Chladni particles={20} />
    </ArieProvider>
  );
  stubRect(getByRole('img'), rect);
  loop.flush();
  expect(ctx.fillRect).toHaveBeenCalledTimes(20);
  for (let j = 0; j < 100; j++) loop.flush();
  expect(loop.pending()).toBe(false);
  ctx.fillRect.mockClear();
  pointer('move', 105, 120);
  loop.flush();
  expect(ctx.fillRect).toHaveBeenCalledTimes(20);
  expect(loop.pending()).toBe(true);
  unmount();
});

it('slices horizontally, pauses and stops drawing outside the viewport', () => {
  const ctx = canvasMock(),
    loop = createTestBus();
  const demo = (paused: boolean) => (
    <ArieProvider bus={loop.bus}>
      <SlitScan slices={3} axis="horizontal" paused={paused} />
    </ArieProvider>
  );
  const { getByRole, rerender, unmount } = render(demo(false));
  const canvas = getByRole('img');
  stubRect(canvas, rect);
  loop.flush();
  expect(ctx.drawImage.mock.calls.map(args => args.slice(-4))).toEqual([
    [0, 0, 480, 120],
    [0, 120, 480, 120],
    [0, 240, 480, 120],
  ]);
  rerender(demo(true));
  loop.flush();
  expect(loop.pending()).toBe(false);
  ctx.drawImage.mockClear();
  stubRect(canvas, { ...rect, top: 3000 });
  rerender(demo(false));
  loop.flush();
  expect(ctx.drawImage).not.toHaveBeenCalled();
  expect(loop.pending()).toBe(false);
  unmount();
});

it('reads older video frames in order, bounds the ring and releases the source', () => {
  const ctx = canvasMock(),
    loop = createTestBus();
  const video = document.createElement('video');
  Object.defineProperties(video, {
    readyState: { value: 3 },
    videoWidth: { value: 640 },
    videoHeight: { value: 480 },
  });
  const create = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation(tag =>
    tag === 'video' ? video : create(tag)
  );
  vi.spyOn(video, 'play').mockResolvedValue();
  vi.spyOn(video, 'pause').mockImplementation(() => {});
  vi.spyOn(video, 'load').mockImplementation(() => {});
  const { getByRole, unmount } = render(
    <ArieProvider bus={loop.bus}>
      <SlitScan src="/test.mp4" slices={2} />
    </ArieProvider>
  );
  stubRect(getByRole('img'), rect);
  const frames = new Set();
  for (let i = 0; i < 55; i++) {
    loop.flush(i * 40);
    frames.add(ctx.drawImage.mock.calls.at(-2)?.[0]);
  }
  expect(frames.size).toBe(46);
  expect(ctx.drawImage.mock.calls.at(-2)?.[0]).not.toBe(
    ctx.drawImage.mock.lastCall?.[0]
  );
  expect(video.play).toHaveBeenCalledTimes(1);
  unmount();
  expect(video.pause).toHaveBeenCalled();
  expect(video.hasAttribute('src')).toBe(false);
});

it('renders static studies with reduced motion', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  const ctx = canvasMock(),
    loop = createTestBus();
  const { getAllByRole, unmount } = render(
    <ArieProvider bus={loop.bus}>
      <ArieFluidType text="Ink" />
      <Chladni particles={10} />
      <TileField text="Tiles" columns={168} />
      <SlitScan slices={3} />
    </ArieProvider>
  );
  for (const canvas of getAllByRole('img')) stubRect(canvas, rect);
  pointer('move', 210, 125);
  loop.flush();
  expect(ctx.arc).toHaveBeenCalledTimes(1);
  expect(ctx.drawImage).toHaveBeenCalledTimes(4);
  for (let i = 0; i < 100; i++) loop.flush();
  expect(loop.pending()).toBe(false);
  expect(ctx.drawImage).toHaveBeenCalledTimes(4);
  unmount();
});

it('lights tiles between pointer samples and lets a frozen wave settle', () => {
  const ctx = canvasMock(),
    loop = createTestBus();
  const { getByRole, unmount } = render(
    <ArieProvider bus={loop.bus}>
      <TileField text="Tiles" columns={168} speed={0} radius={40} />
    </ArieProvider>
  );
  stubRect(getByRole('img', { name: 'Tiles' }), rect);
  loop.flush();
  const rest = ctx.rect.mock.calls[0][2];
  pointer('move', 50, 150);
  loop.flush();
  pointer('move', 350, 150);
  loop.flush();
  expect(ctx.rect.mock.lastCall?.[2]).toBeGreaterThan(rest);
  pointer('move', 500, 150);
  for (let i = 0; i < 180; i++) loop.flush();
  expect(ctx.rect.mock.lastCall?.[2]).toBe(rest);
  expect(loop.pending()).toBe(false);
  unmount();
  expect(loop.bus.attached).toBe(false);
});
