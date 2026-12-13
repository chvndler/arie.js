import { useEffect, useRef } from 'react';
import { clamp, damp } from '../core';
import { useArieBus } from './context';
import { canvasStyle, watchCanvas, type CanvasProps } from './canvas-stage.js';

export interface TileFieldProps extends CanvasProps {
  text: string;
  columns?: number;
  speed?: number;
  radius?: number;
  fade?: number;
  hue?: number;
  color?: string;
  fontFamily?: string;
  fontWeight?: number;
}

const width = 1344,
  height = 420;
type Tile = { x: number; y: number; phase: number; heat: number; size: number };

function sample(text: string, font: string, pitch: number) {
  const mask = document.createElement('canvas');
  mask.width = width;
  mask.height = height;
  const ctx = mask.getContext('2d');
  const tiles: Tile[] = [];
  if (!ctx || !text.trim()) return tiles;
  ctx.font = font;
  ctx.textAlign = 'center';
  const metrics = ctx.measureText(text);
  const scale = Math.min(
    (width * 0.92) / metrics.width,
    (height * 0.82) /
      (metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent)
  );
  ctx.translate(width / 2, height / 2);
  ctx.scale(scale, scale);
  ctx.fillText(
    text,
    0,
    (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
  );
  const rgba = ctx.getImageData(0, 0, width, height).data;
  for (let y = pitch / 2; y < height; y += pitch)
    for (let x = pitch / 2; x < width; x += pitch) {
      if (rgba[(Math.floor(y) * width + Math.floor(x)) * 4 + 3] > 127)
        tiles.push({
          x,
          y,
          phase: (x * 17.31 + y * 3.71) % (2 * Math.PI),
          heat: 0,
          size: 0,
        });
    }
  return tiles;
}

export function TileField({
  text,
  columns = 320,
  speed = 1,
  radius = 125,
  fade = 0.8,
  hue = 222,
  color = '#85878e',
  fontFamily = 'Arial, sans-serif',
  fontWeight = 700,
  alt = text,
  className,
  style,
}: TileFieldProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bus = useArieBus();
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const pitch = width / clamp(Math.round(columns), 48, 480);
    const font = `${fontWeight} 300px ${fontFamily}`;
    let tiles = sample(text, font, pitch);
    let disposed = false,
      dirty = true,
      time = 0,
      previous: { x: number; y: number } | undefined;
    if (document.fonts && !document.fonts.check(font, text))
      void document.fonts.load(font, text).then(
        () => {
          if (disposed) return;
          tiles = sample(text, font, pitch);
          dirty = true;
          bus.invalidate();
        },
        () => {}
      );
    const buckets = Array.from({ length: 24 }, (_, i) => ({
      ink: `hsl(${hue + ((i % 4) - 1.5) * 6} 90% 43%)`,
      tiles: [] as Tile[],
    }));
    const stop = watchCanvas(
      bus,
      canvas,
      (frame, target, active) => {
        const moving = !frame.reducedMotion && speed > 0;
        if (!dirty && !active && !moving) return false;
        const dt = frame.dt;
        if (moving) time += dt * clamp(speed, 0, 5);
        const t = frame.reducedMotion ? 0 : time;
        const x = target.u * width,
          y = target.v * height;
        const dx = x - (previous?.x ?? x),
          dy = y - (previous?.y ?? y);
        const length2 = dx * dx + dy * dy;
        const reach =
          clamp(radius, 0, width) *
          (1 + 0.45 * clamp(Math.sqrt(length2) / Math.max(dt, 0.001) / 2400));
        previous = active ? { x, y } : undefined;
        const decay = Math.exp((-3 * dt) / clamp(fade, 0.05, 5));
        let fading = false;
        ctx.clearRect(0, 0, width, height);
        ctx.beginPath();
        for (const tile of tiles) {
          // Project onto the last stroke so fast moves don't leave gaps.
          let light = 0;
          if (active && reach) {
            const u = length2
              ? clamp(((x - tile.x) * dx + (y - tile.y) * dy) / length2)
              : 0;
            const a = tile.x - x + dx * u,
              b = tile.y - y + dy * u;
            if (a * a + b * b < reach * reach * 1.6) {
              const angle = Math.atan2(b, a);
              const lobe =
                1 +
                0.15 * Math.sin(3 * angle + t * 2) +
                0.1 * Math.cos(5 * angle - t);
              light = clamp(
                1.5 - (1.5 * Math.sqrt(a * a + b * b)) / (reach * lobe)
              );
            }
          }
          tile.heat = frame.reducedMotion
            ? 0
            : Math.max(tile.heat * decay, damp(tile.heat, light, 65, dt));
          if (tile.heat < 0.003) tile.heat = 0;
          fading ||= tile.heat > 0;
          const a = tile.x / 115,
            b = tile.y / 80;
          const wave =
            Math.sin(a + t) +
            Math.cos(b - t * 0.74) +
            Math.sin(a * 0.6 + b + t * 0.47) +
            Math.cos(a * 1.4 - b * 0.7 - t * 1.2);
          const k = clamp((wave + 0.45) / 2.9);
          const wake = Math.max(tile.heat, k * k * (3 - 2 * k));
          const size = (tile.size =
            pitch * (0.34 + 0.04 * Math.sin(tile.phase + t) + 0.56 * wake));
          ctx.rect(tile.x - size / 2, tile.y - size / 2, size, size);
          if (wake > 0.05) {
            const tint = Math.floor(1.99 * (1 + Math.sin(a - b + t)));
            buckets[Math.round(wake * 5) * 4 + tint].tiles.push(tile);
          }
        }
        ctx.fillStyle = color;
        ctx.fill();
        for (const [i, bucket] of buckets.entries()) {
          if (!bucket.tiles.length) continue;
          ctx.beginPath();
          for (const { x, y, size } of bucket.tiles)
            ctx.rect(x - size / 2, y - size / 2, size, size);
          ctx.globalAlpha = (1 + Math.floor(i / 4)) / 6;
          ctx.fillStyle = bucket.ink;
          ctx.fill();
          bucket.tiles.length = 0;
        }
        ctx.globalAlpha = 1;
        dirty = moving || fading;
        return tiles.length > 0 && (dirty || active);
      },
      () => {
        previous = undefined;
      }
    );
    return () => {
      disposed = true;
      stop();
    };
  }, [
    bus,
    text,
    columns,
    speed,
    radius,
    fade,
    hue,
    color,
    fontFamily,
    fontWeight,
  ]);
  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      role="img"
      aria-label={alt}
      className={className}
      style={{ ...canvasStyle, ...style }}
    />
  );
}
