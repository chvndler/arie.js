import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { createSpring, createSpring2D } from '../core';
import { useArieBus } from './context';
import { useArieMotion } from './hooks';

type Source =
  | { text: string; src?: never; svg?: never; alt?: string }
  | { src: string; svg?: never; text?: never; alt: string }
  | { svg: string; src?: never; text?: never; alt: string };

export type PixelDissolveProps = Source & {
  width?: number;
  height?: number;
  /** Canvas font shorthand in logical pixels. */
  font?: string;
  letterSpacing?: number;
  color?: string;
  background?: string;
  size?: number;
  radius?: number;
  scatter?: number;
  /** Edge dissolution when idle, from 0 to 1. */
  idle?: number;
  className?: string;
  style?: CSSProperties;
  onError?: (error: Error) => void;
};

function loadImage(url: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => resolve(image);
    image.onerror = () =>
      reject(
        new Error(
          'PixelDissolve could not load the image. Check its URL and CORS settings.'
        )
      );
    image.src = url;
  });
}

// Cache samples and offsets so every fragment follows the same path back.
function sample(
  mask: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  step: number
) {
  const { width, height } = mask;
  const data = ctx.getImageData(0, 0, width, height).data;
  let seed = 1123;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const cells: {
    x: number;
    y: number;
    w: number;
    h: number;
    edge: number;
    threshold: number;
    dx: number;
    dy: number;
  }[] = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const w = Math.min(step, width - x),
        h = Math.min(step, height - y);
      // Check the whole tile so thin paths and anti-aliased edges survive.
      let visible = false;
      for (let row = y; row < y + h && !visible; row++) {
        for (let col = x; col < x + w; col++) {
          if (data[(row * width + col) * 4 + 3]) {
            visible = true;
            break;
          }
        }
      }
      if (!visible) continue;
      const side = x < width / 2 ? -1 : 1;
      const edge = (Math.abs(x / width - 0.5) - 0.156) / 0.227;
      cells.push({
        x,
        y,
        w,
        h,
        edge: Math.min(1, Math.max(0, edge)),
        threshold: random(),
        dx: side * (random() + random() - 0.65),
        dy: random() + random() - 1,
      });
    }
  }
  const distances = new Float32Array(cells.length);
  let lastIdle: number | undefined;
  let lastScatter: number | undefined;
  return (
    output: CanvasRenderingContext2D,
    point: { x: number; y: number },
    reach: number,
    mix: number,
    idle: number,
    scatter: number
  ) => {
    if (!mix && lastIdle === idle && lastScatter === scatter) return;
    lastIdle = mix ? undefined : idle;
    lastScatter = scatter;
    output.clearRect(0, 0, width, height);
    output.drawImage(mask, 0, 0);
    if (!scatter || (!mix && !idle)) return;
    // Clear before drawing so overlapping fragments never erase one another.
    for (let i = 0; i < cells.length; i++) {
      const cell = cells[i];
      const dx = cell.x - point.x,
        dy = cell.y - point.y;
      const falloff = Math.max(0, 1 - (dx * dx + dy * dy) / (reach * reach));
      const amount = cell.edge * idle * (1 - mix) + falloff * mix;
      distances[i] = amount > cell.threshold ? (amount * scatter) / step : 0;
      if (distances[i]) output.clearRect(cell.x, cell.y, cell.w, cell.h);
    }
    for (let i = 0; i < cells.length; i++) {
      const distance = distances[i];
      if (!distance) continue;
      const { x, y, w, h, dx, dy } = cells[i];
      output.drawImage(
        mask,
        x,
        y,
        w,
        h,
        x + Math.round(dx * distance) * step,
        y + Math.round(dy * distance) * step,
        w,
        h
      );
    }
  };
}

const positive = (n: number, fallback: number) =>
  Number.isFinite(n) && n > 0 ? n : fallback;

/** Interactive, spring-driven canvas for one line of text, an image URL or SVG markup. */
export function PixelDissolve({
  text,
  src,
  svg,
  alt,
  width = 568,
  height = 426,
  font = 'bold 112px sans-serif',
  letterSpacing = 0,
  color = '#242526',
  background = 'transparent',
  size = 3,
  radius = 100,
  scatter = 78,
  idle = 1,
  className,
  style,
  onError,
}: PixelDissolveProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const render = useRef<ReturnType<typeof sample> | null>(null);
  const errorHandler = useRef(onError);
  useEffect(() => {
    errorHandler.current = onError;
  }, [onError]);
  const bus = useArieBus();
  const w = positive(width, 568),
    h = positive(height, 426);
  // Cap backing-store and grid sizes even for large user-supplied dimensions.
  const scale = Math.min(2, 2048 / Math.max(w, h));
  const cols = Math.max(1, Math.round(w * scale)),
    rows = Math.max(1, Math.round(h * scale));
  const step = Math.max(
    Math.ceil(Math.max(cols, rows) / 568),
    Math.round(positive(size, 3) * scale)
  );
  const brush = useMemo(() => createSpring2D({ x: 0, y: 0 }), []);
  const blend = useMemo(() => createSpring(0), []);
  useEffect(() => {
    let cancelled = false;
    const output = ref.current?.getContext('2d');
    output?.clearRect(0, 0, cols, rows);
    async function prepare() {
      const mask = document.createElement('canvas');
      mask.width = cols;
      mask.height = rows;
      const ctx = mask.getContext('2d');
      if (!ctx || !output) throw new Error('PixelDissolve requires Canvas 2D.');
      if (text !== undefined) {
        await document.fonts?.load(font, text).catch(() => undefined);
        if (cancelled) return;
        ctx.scale(scale, scale);
        ctx.font = font;
        ctx.textAlign = 'center';
        ctx.fillStyle = color;
        ctx.letterSpacing = letterSpacing + 'px';
        const metrics = ctx.measureText(text);
        ctx.fillText(
          text,
          w / 2,
          (h +
            metrics.actualBoundingBoxAscent -
            metrics.actualBoundingBoxDescent) /
            2,
          w
        );
      } else {
        const image = await loadImage(
          svg !== undefined
            ? 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
            : src
        );
        if (cancelled) return;
        const ratio = Math.min(
          cols / image.naturalWidth,
          rows / image.naturalHeight
        );
        const dw = image.naturalWidth * ratio,
          dh = image.naturalHeight * ratio;
        ctx.drawImage(image, (cols - dw) / 2, (rows - dh) / 2, dw, dh);
      }
      render.current = sample(mask, ctx, step);
      bus.invalidate();
    }
    void prepare().catch(error => {
      if (!cancelled) errorHandler.current?.(error);
    });
    return () => {
      cancelled = true;
      render.current = null;
    };
  }, [
    bus,
    cols,
    rows,
    scale,
    w,
    h,
    step,
    text,
    src,
    svg,
    color,
    font,
    letterSpacing,
  ]);
  useEffect(() => {
    bus.invalidate();
  }, [bus, radius, scatter, idle]);
  useArieMotion(ref, ({ frame, target }) => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx || !target?.visible || !render.current) return;
    const tracking = target.hover || target.down;
    const goal = { x: target.u * cols, y: target.v * rows };
    if (frame.reducedMotion || blend.value === 0) {
      brush.x.set(goal.x);
      brush.y.set(goal.y);
    }
    if (frame.reducedMotion) blend.set(Number(tracking));
    const mix = blend.step(frame.dt, Number(tracking));
    const point = brush.step(frame.dt, goal);
    render.current(
      ctx,
      point,
      positive(radius, 100) * scale * (target.down ? 1.5 : 1),
      mix,
      Math.min(1, Math.max(0, idle)),
      scatter * scale
    );
    return { active: !blend.resting || !brush.resting };
  });
  return (
    <canvas
      ref={ref}
      className={className}
      width={cols}
      height={rows}
      style={{
        display: 'block',
        width: w,
        maxWidth: '100%',
        height: 'auto',
        touchAction: 'none',
        background,
        ...style,
      }}
      role={alt === '' ? 'presentation' : 'img'}
      aria-label={alt ?? text}
    />
  );
}
