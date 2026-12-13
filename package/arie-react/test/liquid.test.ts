import { expect, it } from 'vitest';
import { createLiquid } from '../src/react/liquid';

it('bridges a local gap in colored ink without changing pixels outside the spot', () => {
  const width = 241,
    height = 201;
  const image = () => ({
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4),
    colorSpace: 'srgb' as const,
  });
  const source = image(),
    output = image();
  const offset = (x: number, y: number) => (y * width + x) * 4;
  const color = [255, 96, 32, 255];
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (Math.abs(x - 120) > 14) source.data.set(color, offset(x, y));
    }
  // Simulate a near-transparent antialiased pixel with rounded RGB.
  const seam = offset(106, 100);
  source.data.set([255, 0, 0, 1], seam);
  const render = createLiquid(source);
  const center = offset(120, 100);
  render(output, 120, 100, 75, 0.65, 0.12);
  expect(output.data.slice(center, center + 4)).toEqual(
    new Uint8ClampedArray(color)
  );
  expect(output.data.slice(seam, seam + 4)).toEqual(
    new Uint8ClampedArray(color)
  );
  expect(source.data[center + 3]).toBe(0);
  expect(output.data.slice(0, offset(0, 25))).toEqual(
    source.data.slice(0, offset(0, 25))
  );
  render(output, 120, 100, 75, 0, 0.12);
  expect(output.data[center + 3]).toBe(0);
  render(output, 120, 100, 75, 0.1, 0.12);
  expect(output.data[center + 3]).toBe(0);
});
