import { act, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { ArieProvider, PixelDissolve } from '../src';
import { createTestBus, stubRect, pointer } from './helpers';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function mockCanvas() {
  const ctx = {
    clearRect: vi.fn(),
    drawImage: vi.fn(),
    fillText: vi.fn(),
    scale: vi.fn(),
    measureText: () => ({
      actualBoundingBoxAscent: 10,
      actualBoundingBoxDescent: 2,
    }),
    getImageData: vi.fn(() => ({
      data: new Uint8ClampedArray(40 * 40 * 4).fill(255),
    })),
  };
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D
  );
  return ctx;
}

it('renders an accessible canvas on the server', () => {
  expect(renderToString(<PixelDissolve text="Hello" />)).toContain(
    'aria-label="Hello"'
  );
  expect(renderToString(<PixelDissolve src="/art.png" alt="" />)).toContain(
    'role="presentation"'
  );
});

it('samples text once and scatters tiles on pointer input', async () => {
  const ctx = mockCanvas();
  const loop = createTestBus();
  const { getByRole, unmount } = render(
    <ArieProvider bus={loop.bus}>
      <PixelDissolve text="A" width={20} height={20} idle={0} />
    </ArieProvider>
  );
  stubRect(getByRole('img'), { left: 0, top: 0, width: 20, height: 20 });
  await act(async () => {
    await Promise.resolve();
    loop.flush();
  });
  expect(ctx.fillText).toHaveBeenCalledWith('A', 10, 14, 20);
  ctx.drawImage.mockClear();
  act(() => {
    pointer('move', 10, 10);
    for (let i = 0; i < 15; i++) loop.flush();
  });
  expect(ctx.drawImage.mock.calls.some(call => call.length === 9)).toBe(true);
  expect(ctx.getImageData).toHaveBeenCalledTimes(1);
  unmount();
});

it('contains SVG artwork, ignores superseded image loads and reports errors', async () => {
  const ctx = mockCanvas();
  const images: HTMLImageElement[] = [];
  vi.stubGlobal(
    'Image',
    class {
      naturalWidth = 20;
      naturalHeight = 10;
      constructor() {
        images.push(this as unknown as HTMLImageElement);
      }
    }
  );
  const onError = vi.fn();
  const { rerender, unmount } = render(
    <PixelDissolve src="/photo.jpg" alt="Photo" />
  );
  rerender(
    <PixelDissolve
      svg='<svg xmlns="http://www.w3.org/2000/svg"/>'
      alt="Mark"
      width={20}
      height={20}
    />
  );
  expect(images[0].crossOrigin).toBe('anonymous');
  expect(images[1].src).toMatch(/^data:image\/svg\+xml/);
  await act(async () => {
    images[1].onload?.(new Event('load'));
    images[0].onload?.(new Event('load'));
  });
  expect(ctx.drawImage).toHaveBeenCalledWith(images[1], 0, 10, 40, 20);
  expect(ctx.getImageData).toHaveBeenCalledTimes(1);
  rerender(<PixelDissolve src="/missing" alt="Missing" onError={onError} />);
  await act(async () => {
    images[2].onerror?.(new Event('error'));
  });
  expect(onError).toHaveBeenCalledWith(expect.any(Error));
  unmount();
});
