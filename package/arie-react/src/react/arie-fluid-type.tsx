import { useEffect, useRef } from 'react';
import { clamp, damp } from '../core';
import { useArieBus } from './context';
import { canvasStyle, watchCanvas, type CanvasProps } from './canvas-stage.js';

export interface ArieFluidTypeProps extends CanvasProps {
  text: string;
  color?: string;
  fontFamily?: string;
  fontWeight?: number;
  radius?: number;
  strength?: number;
  viscosity?: number;
}

const width = 800,
  height = 600;

export function ArieFluidType({
  text,
  color = '#141414',
  fontFamily = 'Arial, sans-serif',
  fontWeight = 900,
  radius = 210,
  strength = 1,
  viscosity = 0.45,
  alt = text,
  className,
  style,
}: ArieFluidTypeProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bus = useArieBus();
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const glyphs = document.createElement('canvas');
    glyphs.width = width;
    glyphs.height = height;
    const mask = glyphs.getContext('2d', { willReadFrequently: true });
    if (!mask) return;
    const edges: { x: number; y: number; phase: number }[] = [];
    let dirty = true,
      disposed = false;
    const font = `${fontWeight} 300px ${fontFamily}`;
    function sample() {
      if (!mask || disposed) return;
      mask.clearRect(0, 0, width, height);
      mask.font = font;
      mask.fillStyle = color;
      mask.textAlign = 'center';
      const metrics = mask.measureText(text);
      const scale = Math.min(1, 704 / Math.max(1, metrics.width));
      mask.save();
      mask.translate(width / 2, height / 2);
      mask.scale(scale, scale);
      mask.fillText(
        text,
        0,
        (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2
      );
      mask.restore();
      const pixels = mask.getImageData(0, 0, width, height).data;
      edges.length = 0;
      // Cache only samples at the boundary, including counters inside letters.
      for (let y = 12; y < height - 12; y += 8)
        for (let x = 12; x < width - 12; x += 8) {
          const i = (y * width + x) * 4 + 3;
          if (
            pixels[i] > 80 &&
            [32, -32, width * 32, -width * 32].some(d => pixels[i + d] < 80)
          ) {
            edges.push({ x, y, phase: x * 13.7 + y * 3.1 });
          }
        }
      dirty = true;
      bus.invalidate();
    }
    sample();
    if (document.fonts && !document.fonts.check(font, text))
      void document.fonts.load(font, text).then(sample, () => {});
    let x = 0,
      y = 0,
      power = 0;
    const reach = clamp(radius, 1, 800),
      rate = 36 - 30 * clamp(viscosity);
    const stop = watchCanvas(bus, canvas, (frame, target, active) => {
      const goal = active ? clamp(strength, 0, 2) * (target.down ? 1.3 : 1) : 0;
      if (!dirty && !goal && !power) return false;
      dirty = false;
      if (active) {
        x = power
          ? damp(x, target.u * width, rate, frame.dt)
          : target.u * width;
        y = power
          ? damp(y, target.v * height, rate, frame.dt)
          : target.v * height;
      }
      power = frame.reducedMotion ? 0 : damp(power, goal, rate, frame.dt);
      if (!goal && power < 0.01) power = 0;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(glyphs, 0, 0);
      if (!power) return false;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 16 * power, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      for (const edge of edges) {
        const dx = x - edge.x,
          dy = y - edge.y,
          d = Math.hypot(dx, dy);
        if (d >= reach || d < 1) continue;
        const pull = Math.min(
          1,
          power *
            (1 - d / reach) *
            (1.1 + 0.85 * Math.sin(edge.phase + frame.time * 0.003))
        );
        const tx = edge.x + dx * pull,
          ty = edge.y + dy * pull;
        const bx = (-dy / d) * 10,
          by = (dx / d) * 10;
        ctx.moveTo(edge.x + bx, edge.y + by);
        ctx.quadraticCurveTo(
          edge.x + dx * pull * 0.25,
          edge.y + dy * pull * 0.25,
          tx,
          ty
        );
        ctx.quadraticCurveTo(
          edge.x + dx * pull * 0.25,
          edge.y + dy * pull * 0.25,
          edge.x - bx,
          edge.y - by
        );
        ctx.closePath();
      }
      ctx.fill();
      return true;
    });
    return () => {
      disposed = true;
      stop();
    };
  }, [bus, text, fontFamily, fontWeight, color, radius, strength, viscosity]);
  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      role="img"
      aria-label={alt}
      className={className}
      style={{ ...canvasStyle, ...style }}
    >
      {text}
    </canvas>
  );
}
