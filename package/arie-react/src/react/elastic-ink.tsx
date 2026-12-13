import { useEffect, useRef } from 'react';
import { clamp, createSpring, createSpring2D } from '../core';
import { createLiquid } from './liquid.js';
import { useArieBus } from './context';
import { canvasStyle, watchCanvas, type CanvasProps } from './canvas-stage.js';

type InkProps = CanvasProps &
  (
    | { text: string; font?: string; path?: never; viewBox?: never }
    | {
        path: string;
        viewBox: readonly [number, number, number, number];
        alt: string;
        text?: never;
        font?: never;
      }
  ) & {
    color?: string;
    radius?: number;
    stiffness?: number;
  };

export type ElasticInkProps = InkProps & { strength?: number };
export type LiquidInkProps = InkProps & {
  gooeyness?: number;
  softness?: number;
  damping?: number;
};

export function ElasticInk({ strength = 0.56, ...props }: ElasticInkProps) {
  return <InkCanvas {...props} strength={strength} />;
}

export function LiquidInk({
  gooeyness = 0.65,
  softness = 0.12,
  damping = 28,
  ...props
}: LiquidInkProps) {
  return (
    <InkCanvas
      {...props}
      strength={gooeyness}
      softness={softness}
      damping={damping}
    />
  );
}

const width = 1000,
  height = 750;

// Inverse sampling keeps holes open and moves both sides of a stroke together.
// The squared falloff joins the untouched artwork with zero slope at the rim.
function bulge(
  source: ImageData,
  output: ImageData,
  x: number,
  y: number,
  r: number,
  power: number
) {
  const pixels = source.data,
    result = output.data;
  result.set(pixels);
  const left = Math.max(0, Math.floor(x - r)),
    right = Math.min(width, Math.ceil(x + r));
  const bottom = Math.min(height, Math.ceil(y + r));
  for (let row = Math.max(0, Math.floor(y - r)); row < bottom; row++) {
    const dy = row - y;
    for (let col = left; col < right; col++) {
      const dx = col - x;
      const falloff = 1 - (dx * dx + dy * dy) / (r * r);
      if (falloff <= 0) continue;
      const pull = power * falloff * falloff;
      const sx = clamp(col - dx * pull, 0, width - 1),
        sy = clamp(row - dy * pull, 0, height - 1);
      const u = Math.floor(sx),
        v = Math.floor(sy),
        fx = sx - u,
        fy = sy - v;
      const a = (v * width + u) * 4,
        b = a + (u < width - 1 ? 4 : 0),
        stride = v < height - 1 ? width * 4 : 0;
      const top = pixels[a + 3] * (1 - fx) + pixels[b + 3] * fx;
      const base =
        pixels[a + stride + 3] * (1 - fx) + pixels[b + stride + 3] * fx;
      const index = (row * width + col) * 4;
      result[index + 3] = top * (1 - fy) + base * fy;
      // Reuse the solid ink color from a covered neighbor, including on transparent edges.
      const ink = pixels[a + 3]
        ? a
        : pixels[b + 3]
          ? b
          : pixels[a + stride + 3]
            ? a + stride
            : b + stride;
      result[index] = pixels[ink];
      result[index + 1] = pixels[ink + 1];
      result[index + 2] = pixels[ink + 2];
    }
  }
}

function InkCanvas({
  text,
  font = '900 320px Arial, sans-serif',
  path,
  viewBox,
  color = '#141414',
  radius = 175,
  strength,
  softness,
  damping,
  stiffness = 420,
  alt = text,
  style,
  className,
}: InkProps & { strength: number; softness?: number; damping?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bus = useArieBus();
  const [minX, minY, w, h] = viewBox ?? [0, 0, width, height];
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const spring = clamp(stiffness, 80, 1000);
    const config = {
      stiffness: spring,
      damping:
        damping === undefined
          ? 1.55 * Math.sqrt(spring)
          : clamp(damping, 4, 80),
    };
    const point = createSpring2D({ x: 0, y: 0 }, { ...config, precision: 0.1 });
    const force = createSpring(0, config);
    const output = ctx.createImageData(width, height);
    let disposed = false,
      dirty = true;
    function paint() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.fillStyle = color;
      ctx.translate(width / 2, height / 2);
      if (path !== undefined) {
        const scale = Math.min((0.83 * width) / w, (0.78 * height) / h);
        ctx.scale(scale, scale);
        ctx.translate(-minX - w / 2, -minY - h / 2);
        ctx.fill(new Path2D(path));
      } else if (text) {
        ctx.font = font;
        ctx.textAlign = 'center';
        const metrics = ctx.measureText(text);
        const heightOfText =
          metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
        const scale = Math.min(
          830 / Math.max(1, metrics.width),
          490 / Math.max(1, heightOfText)
        );
        ctx.scale(scale, scale);
        ctx.fillText(
          text,
          0,
          (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) /
            2
        );
      }
      ctx.restore();
      dirty = true;
      return ctx.getImageData(0, 0, width, height);
    }
    let source = paint();
    let liquid: ReturnType<typeof createLiquid> | undefined;
    if (text && document.fonts && !document.fonts.check(font, text)) {
      void document.fonts.load(font, text).then(
        () => {
          if (!disposed) {
            source = paint();
            liquid = undefined;
            bus.invalidate();
          }
        },
        () => {}
      );
    }
    const stop = watchCanvas(bus, canvas, (frame, target, active) => {
      if (!source) return false;
      const goal = active
        ? clamp(
            strength * (target.down ? 1.35 : 1),
            0,
            softness === undefined ? 0.88 : 1
          )
        : 0;
      const x = target.u * (width - 1),
        y = target.v * (height - 1);
      if (
        !dirty &&
        force.resting &&
        force.value === goal &&
        (!goal || (point.resting && point.x.value === x && point.y.value === y))
      )
        return false;
      dirty = false;
      if (!force.value && active) {
        point.x.set(x);
        point.y.set(y);
      }
      if (active) point.step(frame.dt, { x, y });
      if (frame.reducedMotion) force.set(0);
      const power = clamp(
        force.step(frame.dt, goal),
        0,
        softness === undefined ? 0.92 : 1
      );
      if (power) {
        const r = clamp(radius, 1, 500);
        if (softness === undefined) {
          bulge(source, output, point.x.value, point.y.value, r, power);
        } else {
          liquid ??= createLiquid(source);
          liquid(
            output,
            point.x.value,
            point.y.value,
            r,
            power,
            clamp(softness, 0, 1)
          );
        }
        ctx.putImageData(output, 0, 0);
      } else ctx.putImageData(source, 0, 0);
      return !force.resting || (active && !point.resting);
    });
    return () => {
      disposed = true;
      stop();
    };
  }, [
    bus,
    text,
    font,
    path,
    minX,
    minY,
    w,
    h,
    color,
    radius,
    strength,
    softness,
    damping,
    stiffness,
  ]);
  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      style={{ ...canvasStyle, ...style }}
      className={className}
      role="img"
      aria-label={alt}
    >
      {alt}
    </canvas>
  );
}
