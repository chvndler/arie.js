import { useEffect, useMemo, useRef, type CSSProperties } from 'react';
import { createSpring2D } from '../core';
import { useArieMotion } from './hooks';
import { useArieBus } from './context';

type Point = { x: number; y: number };
export interface ThermalTrailProps {
  /** SVG path data. Omit to draw the twelve-dot ring. */
  path?: string;
  /** Source coordinates for the path, default [0, 0, 100, 100]. */
  viewBox?: readonly [number, number, number, number];
  radius?: number;
  spread?: number;
  stiffness?: number;
  size?: number;
  alt?: string;
  className?: string;
  style?: CSSProperties;
}

// Sample the soft pigment at a lower resolution than the sharp SVG dots.
const width = 336;
const height = 252;
const dots: Point[] = [];
for (const offset of [-19.4, 0, 19.4]) {
  for (const edge of [-38.8, 38.8]) {
    dots.push(
      { x: 168 + offset, y: 126 + edge },
      { x: 168 + edge, y: 126 + offset }
    );
  }
}
const ringRest = [
  { x: 149, y: 164 },
  { x: 168, y: 164 },
  { x: 187, y: 163 },
  { x: 202, y: 151 },
  { x: 210, y: 137 },
  { x: 221, y: 128 },
  { x: 235, y: 130 },
];

// Resting wake in a 55-unit square relative to the center of the path.
const pathRest = [
  { x: 4, y: 11 },
  { x: 10, y: 14 },
  { x: 16, y: 13 },
  { x: 21, y: 9 },
  { x: 24, y: 4 },
  { x: 27, y: -1 },
  { x: 31, y: -3 },
];
function placeOnPath({ x, y }: Point, scale: number) {
  return { x: width / 2 + x * scale, y: height / 2 + y * scale };
}

function sampleContour(
  path: SVGPathElement,
  scale: number,
  cx: number,
  cy: number
) {
  const length = path.getTotalLength();
  // Bound sampling work for complex multi-contour paths.
  const count = Math.min(1024, Math.ceil((length * scale) / 3));
  return Array.from({ length: count }, (_, i) => {
    const { x, y } = path.getPointAtLength((i * length) / count);
    return placeOnPath({ x: x - cx, y: y - cy }, scale);
  });
}

function palette() {
  const stops = [
    [0, 240, 240, 240],
    [0.055, 240, 240, 240],
    [0.17, 159, 216, 250],
    [0.3, 34, 209, 210],
    [0.53, 0, 222, 149],
    [0.78, 0, 224, 34],
    [1, 0, 160, 13],
    [1.25, 0, 35, 9],
    [1.48, 0, 1, 3],
  ];
  const colors = new Uint8ClampedArray(4 * 384);
  let j = 0;
  for (let i = 0; i < 384; i++) {
    const t = i / 256;
    while (j < stops.length - 2 && t > stops[j + 1][0]) j++;
    const a = stops[j],
      b = stops[j + 1];
    const mix = Math.min(1, (t - a[0]) / (b[0] - a[0]));
    for (let c = 0; c < 3; c++)
      colors[4 * i + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * mix;
    colors[4 * i + 3] = 255;
  }
  return colors;
}

function createField() {
  const colors = palette();
  const heat = new Float32Array(width * height);
  const pixels = new ImageData(width, height);
  function deposit({ x, y }: Point, r: number, power: number) {
    const left = Math.max(0, Math.floor(x - r)),
      right = Math.min(width, Math.ceil(x + r));
    const bottom = Math.min(height, Math.ceil(y + r));
    for (let row = Math.max(0, Math.floor(y - r)); row < bottom; row++) {
      const dy = (row - y) / r;
      for (let col = left; col < right; col++) {
        const dx = (col - x) / r;
        const falloff = 1 - dx * dx - dy * dy;
        if (falloff > 0) heat[row * width + col] += power * falloff * falloff;
      }
    }
  }
  return (
    ctx: CanvasRenderingContext2D,
    points: Point[],
    radius: number,
    spread: number,
    contour: Point[] | null,
    shapeScale: number
  ) => {
    heat.fill(0);
    if (contour) {
      // The wake excites the outline, never the empty space around the mark.
      // Include the depth of the solid interior so central strokes reach the rim.
      const reach = radius + shapeScale * 10;
      for (const edge of contour) {
        let exposure = 0;
        for (let i = 0; i < points.length; i++) {
          const dx = edge.x - points[i].x,
            dy = edge.y - points[i].y;
          const falloff = 1 - (dx * dx + dy * dy) / (reach * reach);
          if (falloff > 0) exposure += falloff * falloff * (1 - i * 0.065);
        }
        if (!exposure) continue;
        const strength = 1 - Math.exp(-exposure * 0.95);
        const bloom = spread * (0.65 + 0.75 * strength);
        // Compensate for the number of overlapping samples as bloom grows.
        deposit(edge, bloom, (2.55 * strength) / bloom);
      }
    } else {
      // Overlapping samples make a continuous wake. Only touched dots bleed.
      points.forEach((point, i) =>
        deposit(point, radius * (1 - i * 0.065), 0.34)
      );
      const exposure = dots.map(
        ({ x, y }) => heat[Math.round(y) * width + Math.round(x)]
      );
      dots.forEach((dot, i) => {
        const hit = Math.min(1, exposure[i] * 1.85);
        if (hit > 0) {
          deposit(dot, spread, hit * 0.59);
          deposit(dot, spread * 0.54, hit * 0.86);
        }
      });
    }
    // Keep the darkest tone inside the vector, even at tight corners.
    const maxColor = contour ? 219 : 383;
    for (let i = 0; i < heat.length; i++) {
      const at = Math.min(maxColor, Math.floor(heat[i] * 256)) * 4;
      const out = 4 * i;
      pixels.data[out] = colors[at];
      pixels.data[out + 1] = colors[at + 1];
      pixels.data[out + 2] = colors[at + 2];
      pixels.data[out + 3] = colors[at + 3];
    }
    ctx.putImageData(pixels, 0, 0);
  };
}

const layer: CSSProperties = {
  position: 'absolute',
  inset: 0,
  width: '100%',
  height: '100%',
};
const positive = (value: number, fallback: number) =>
  Number.isFinite(value) && value > 0 ? value : fallback;

/** A spring-driven heat field under a dot ring or the outline of an SVG path. */
export function ThermalTrail({
  radius = 37,
  spread = 24,
  stiffness = 380,
  size = 7.2,
  path,
  viewBox = [0, 0, 100, 100],
  alt = path
    ? 'Move across the shape to light up its edges'
    : 'Move across the dots to paint a thermal trail',
  className,
  style,
}: ThermalTrailProps) {
  const [x, y, w, h] = viewBox;
  const cx = x + w / 2,
    cy = y + h / 2;
  const shapeSize = positive(size, 7.2);
  const shapeScale = path ? shapeSize * 0.4 : 0;
  const scale = (shapeScale * 55) / positive(Math.max(w, h), 100);
  const tension = positive(stiffness, 380);
  const pathRef = useRef<SVGPathElement>(null);
  const contour = useRef<Point[] | null>(null);
  const idlePainted = useRef(false);
  const bus = useArieBus();
  useEffect(() => {
    contour.current = pathRef.current
      ? sampleContour(pathRef.current, scale, cx, cy)
      : null;
  }, [path, scale, cx, cy]);
  useEffect(() => {
    idlePainted.current = false;
    bus.invalidate();
  }, [bus, path, scale, cx, cy, radius, spread, tension, shapeSize]);
  const rest = useMemo(
    () =>
      shapeScale
        ? pathRest.map(point => placeOnPath(point, shapeScale))
        : ringRest,
    [shapeScale]
  );
  const ref = useRef<HTMLCanvasElement>(null);
  const render = useRef<ReturnType<typeof createField> | null>(null);
  const springs = useMemo(
    () =>
      rest.map(p =>
        createSpring2D(p, {
          stiffness: tension,
          damping: 1.8 * Math.sqrt(tension),
        })
      ),
    [tension, rest]
  );
  useArieMotion(ref, ({ frame, target }) => {
    if (!target?.visible) return;
    const tracking = target.down || target.hover;
    if (!tracking && idlePainted.current) return;
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    let lead = { x: target.u * width, y: target.v * height };
    const points = springs.map((spring, i) => {
      const goal = tracking ? lead : rest[i];
      if (frame.reducedMotion) {
        spring.x.set(goal.x);
        spring.y.set(goal.y);
      }
      lead = spring.step(frame.dt, goal);
      return lead;
    });
    render.current ??= createField();
    render.current(
      ctx,
      points,
      positive(radius, 37) * (target.down ? 1.25 : 1),
      positive(spread, 24),
      contour.current,
      shapeScale
    );
    const active = springs.some(s => !s.resting);
    idlePainted.current = !tracking && !active;
    return { active };
  });
  return (
    <div
      className={className}
      style={{
        position: 'relative',
        aspectRatio: '4 / 3',
        minHeight: 0,
        ...style,
      }}
    >
      <canvas
        width={width}
        height={height}
        ref={ref}
        style={{ ...layer, touchAction: 'none' }}
        role={alt ? 'img' : 'presentation'}
        aria-label={alt || undefined}
      />
      <svg
        style={{ ...layer, pointerEvents: 'none' }}
        fill="black"
        viewBox="0 0 336 252"
        aria-hidden
      >
        {path ? (
          <path
            ref={pathRef}
            d={path}
            transform={`translate(168 126) scale(${scale}) translate(${-cx} ${-cy})`}
          />
        ) : (
          dots.map(({ x, y }, i) => (
            <circle key={i} cx={x} cy={y} r={shapeSize} />
          ))
        )}
      </svg>
    </div>
  );
}
