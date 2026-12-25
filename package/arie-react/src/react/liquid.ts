import { clamp } from '../core/index.js';

// A running box average with transparent edges. Transposing on write makes
// the same pass work on both axes without reading down columns.
function blur(
  input: Float32Array,
  output: Float32Array,
  w: number,
  h: number,
  r: number
) {
  const scale = 1 / (2 * r + 1);
  for (let y = 0; y < h; y++) {
    const start = y * w;
    let sum = 0;
    for (let x = -r; x < w; x++) {
      if (x + r < w) sum += input[start + x + r];
      if (x > r) sum -= input[start + x - r - 1];
      if (x >= 0) output[x * h + y] = sum * scale;
    }
  }
}

// Cache progressively softer silhouettes once per drawing. Interpolate the
// blur radius before thresholding so bridges form without a ghost outline.
export function createLiquid(source: ImageData) {
  const { width, height, data } = source;
  const alpha = new Uint8Array(width * height);
  let ink = 0;
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = data[i * 4 + 3];
    if (alpha[i] > alpha[ink]) ink = i;
  }
  // Only the blurred levels need caching. Half resolution keeps the first
  // pointer frame cheap while the original stays at full resolution.
  const w = Math.ceil(width / 2),
    h = Math.ceil(height / 2);
  const small = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = 2 * (y * width + x);
      const right = x * 2 + 1 < width ? 1 : 0;
      const below = y * 2 + 1 < height ? width : 0;
      small[y * w + x] =
        (alpha[i] +
          alpha[i + right] +
          alpha[i + below] +
          alpha[i + below + right]) /
        4;
    }
  }
  const levels = [small];
  const temp = new Float32Array(small.length);
  for (const r of [2, 3, 7, 14, 28]) {
    const next = new Float32Array(small.length);
    let input = levels[levels.length - 1];
    // Three box passes approximate a Gaussian.
    for (let pass = 0; pass < 3; pass++) {
      blur(input, temp, w, h, r);
      blur(temp, next, h, w, r);
      input = next;
    }
    levels.push(next);
  }
  function sample(level: number, x: number, y: number) {
    const pixels = levels[level];
    const u = clamp(x * 0.5 - 0.25, 0, w - 1),
      v = clamp(y * 0.5 - 0.25, 0, h - 1);
    const col = Math.floor(u),
      row = Math.floor(v);
    const i = row * w + col,
      j = i + (col + 1 < w ? 1 : 0),
      stride = row + 1 < h ? w : 0;
    const a = pixels[i] + (pixels[j] - pixels[i]) * (u - col);
    const b =
      pixels[i + stride] +
      (pixels[j + stride] - pixels[i + stride]) * (u - col);
    return a + (b - a) * (v - row);
  }
  const max = alpha[ink];
  const rgb = ink * 4;
  return (
    output: ImageData,
    x: number,
    y: number,
    radius: number,
    power: number,
    softness: number
  ) => {
    const result = output.data;
    result.set(data);
    if (!max || !power) return;
    const left = Math.max(0, Math.floor(x - radius)),
      right = Math.min(width, Math.ceil(x + radius));
    const bottom = Math.min(height, Math.ceil(y + radius));
    // A fixed alpha band spreads across several pixels in broad blurs.
    // Keep the antialiasing band narrow and let Softness add feathering.
    const feather = softness * softness * 0.22;
    for (let row = Math.max(0, Math.floor(y - radius)); row < bottom; row++) {
      const dy = row - y;
      for (let col = left; col < right; col++) {
        const dx = col - x;
        const t = 1 - (dx * dx + dy * dy) / (radius * radius);
        if (t <= 0) continue;
        const amount = power * t * t * (3 - 2 * t);
        const i = row * width + col;
        const size = amount * 52;
        const lo = size < 4 ? 0 : Math.min(4, Math.floor(Math.log2(size)) - 1);
        const mix = lo === 0 ? size / 4 : size / (2 << lo) - 1;
        const a = lo === 0 ? alpha[i] : sample(lo, col, row),
          b = sample(lo + 1, col, row);
        const density = (a + (b - a) * mix) / max;
        // Lower the cutoff as pressure increases, swelling strokes in place.
        const threshold = 0.5 - 0.36 * amount;
        const edge = 0.18 / Math.max(4, size) + feather;
        const coverage = clamp((density - threshold) / (2 * edge) + 0.5, 0, 1);
        const offset = i * 4;
        result[offset + 3] =
          alpha[i] + (coverage * max - alpha[i]) * Math.min(1, size / 4);
        // Low-alpha pixels can have rounded RGB after canvas readback.
        // Restore the solid ink when they become part of a bridge.
        if (result[offset + 3] > alpha[i]) {
          result[offset] = data[rgb];
          result[offset + 1] = data[rgb + 1];
          result[offset + 2] = data[rgb + 2];
        }
      }
    }
  };
}
