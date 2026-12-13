import { useEffect, useRef } from 'react';
import { clamp, damp } from '../core';
import { useArieBus } from './context';
import { canvasStyle, watchCanvas, type CanvasProps } from './canvas-stage.js';

export interface ChladniProps extends CanvasProps {
  particles?: number;
  frequency?: readonly [number, number];
  amplitude?: number;
  color?: string;
}
const width = 800,
  height = 600;
export function Chladni({
  particles = 12000,
  frequency = [3, 7],
  amplitude = 1,
  color = '#fff9e7',
  alt = 'Vibrating sand plate',
  className,
  style,
}: ChladniProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bus = useArieBus();
  const [horizontal, vertical] = frequency;
  useEffect(() => {
    const canvas = ref.current,
      ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const points = new Float32Array(Math.floor(clamp(particles, 0, 30000)) * 2);
    for (let i = 0; i < points.length; i++) points[i] = Math.random();
    const baseX = clamp(horizontal, 1, 16),
      baseY = clamp(vertical, 1, 16);
    let m = baseX,
      n = baseY,
      remaining = 1.2,
      first = true;
    function step(dt: number, noise: number) {
      const a = m * Math.PI,
        b = n * Math.PI;
      for (let i = 0; i < points.length; i += 2) {
        const x = points[i],
          y = points[i + 1];
        // Project each grain toward a zero of the plate displacement along its gradient.
        const ax = Math.cos(a * x),
          by = Math.cos(b * y),
          bx = Math.cos(b * x),
          ay = Math.cos(a * y);
        const value = ax * by - bx * ay;
        const dx = -a * Math.sin(a * x) * by + b * Math.sin(b * x) * ay;
        const dy = -b * ax * Math.sin(b * y) + a * bx * Math.sin(a * y);
        const drift = (value * dt) / (dx * dx + dy * dy + 2);
        points[i] = (1 + x - drift * dx + (Math.random() - 0.5) * noise) % 1;
        points[i + 1] =
          (1 + y - drift * dy + (Math.random() - 0.5) * noise) % 1;
      }
    }
    return watchCanvas(bus, canvas, (frame, target, active) => {
      const gain = clamp(amplitude, 0, 3);
      const nextX = active ? clamp(baseX + target.nx * gain * 2, 1, 16) : baseX;
      const nextY = active ? clamp(baseY + target.ny * gain * 2, 1, 16) : baseY;
      if (Math.abs(nextX - m) + Math.abs(nextY - n) > 0.001) remaining = 1.2;
      if (!first && remaining <= 0 && !active) return false;
      m = frame.reducedMotion ? baseX : damp(m, nextX, 10, frame.dt);
      n = frame.reducedMotion ? baseY : damp(n, nextY, 10, frame.dt);
      if (first || frame.reducedMotion) {
        for (let j = 0; j < 10; j++) step(0.35, 0.006);
        first = false;
      }
      remaining = frame.reducedMotion ? 0 : Math.max(0, remaining - frame.dt);
      if (!frame.reducedMotion)
        step(
          Math.min(0.55, frame.dt * 15),
          Math.sqrt(frame.dt * 60) * 0.007 * (active ? gain : remaining)
        );
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = color;
      for (let j = 0; j < points.length; j += 2)
        ctx.fillRect(points[j] * width, points[j + 1] * height, 2, 2);
      return active || remaining > 0;
    });
  }, [bus, particles, horizontal, vertical, amplitude, color]);
  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      role="img"
      aria-label={alt}
      className={className}
      style={{ ...canvasStyle, background: '#151515', ...style }}
    />
  );
}
