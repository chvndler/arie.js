import { useEffect, useId, useMemo, useRef, type CSSProperties } from 'react';
import { createSpring2D, damp } from '../core';
import { useArieMotion } from './hooks';
import { useArieBus } from './context';

type Point = { x: number; y: number };
export interface ThermalTrailProps {
  /** SVG path data. Takes precedence over src. */
  path?: string;
  /** Black silhouette with a transparent background, served from the same origin or with CORS. */
  src?: string;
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

// Sample alpha boundaries once, including holes and separate parts of an SVG.
function imageContour(image: HTMLImageElement, w: number, h: number) {
  const mask = document.createElement('canvas');
  mask.width = width;
  mask.height = height;
  const ctx = mask.getContext('2d');
  if (!ctx) return [];
  ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  const alpha = ctx.getImageData(0, 0, width, height).data;
  const edges: Point[] = [];
  // One sample per three-unit cell approximates the path sampling density.
  const occupied = new Set<number>();
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = (y * width + x) * 4 + 3;
      if (
        alpha[i] >= 128 &&
        (alpha[i - 4] < 128 ||
          alpha[i + 4] < 128 ||
          alpha[i - width * 4] < 128 ||
          alpha[i + width * 4] < 128)
      ) {
        const cell = Math.floor(y / 3) * width + Math.floor(x / 3);
        if (occupied.has(cell)) continue;
        occupied.add(cell);
        edges.push({ x, y });
      }
    }
  }
  if (edges.length <= 1024) return edges;
  return Array.from(
    { length: 1024 },
    (_, i) => edges[Math.floor((i * edges.length) / 1024)]
  );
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
    [383 / 256, 0, 1, 3],
    [1.5, 0, 0, 0],
  ];
  const colors = new Uint8ClampedArray(4 * 385);
  let j = 0;
  for (let i = 0; i < 385; i++) {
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
    shapeScale: number,
    contact: number
  ) => {
    heat.fill(0);
    // Keep pigment under the moving core even when it is clear of the artwork.
    points.forEach((point, i) =>
      deposit(point, radius * (1 - i * 0.065), contour ? 0.27 * contact : 0.34)
    );
    if (contour) {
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
        deposit(edge, bloom, (2.2 * strength) / bloom);
      }
    } else {
      // Overlapping samples make a continuous wake. Only touched dots bleed.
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

    // SVG artwork reaches pure black. Preserve the original ring palette.
    const peak = contour ? Math.round(219 + 165 * contact) : 383;
    for (let i = 0; i < heat.length; i++) {
      const at = Math.min(peak, Math.floor(heat[i] * 256)) * 4;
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
  src,
  viewBox = [0, 0, 100, 100],
  alt = path || src
    ? 'Move across the shape to light up its edges'
    : 'Move across the dots to paint a thermal trail',
  className,
  style,
}: ThermalTrailProps) {
  const [x, y, w, h] = viewBox;
  const cx = x + w / 2,
    cy = y + h / 2;
  const shapeSize = positive(size, 7.2);
  const filterId = useId();
  const contact = useRef(0);
  const core = useRef<SVGGElement>(null);
  const shapeScale = path || src ? shapeSize * 0.4 : 0;
  const scale = (shapeScale * 55) / positive(Math.max(w, h), 100);
  const tension = positive(stiffness, 380);
  const pathRef = useRef<SVGPathElement>(null);
  const contour = useRef<Point[] | null>(null);
  const idlePainted = useRef(false);
  const bus = useArieBus();
  const imageWidth = positive(w, 100) * scale,
    imageHeight = positive(h, 100) * scale;
  useEffect(() => {
    if (!path && src) {
      contour.current = [];
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => {
        contour.current = imageContour(image, imageWidth, imageHeight);
        idlePainted.current = false;
        bus.invalidate();
      };
      image.src = src;
      return () => {
        image.onload = null;
      };
    }
    contour.current = pathRef.current
      ? sampleContour(pathRef.current, scale, cx, cy)
      : null;
    return undefined;
  }, [bus, path, src, imageWidth, imageHeight, scale, cx, cy]);
  useEffect(() => {
    idlePainted.current = false;
    bus.invalidate();
  }, [bus, path, src, scale, cx, cy, radius, spread, tension, shapeSize]);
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
    const brush = positive(radius, 37) * (target.down ? 1.25 : 1);
    const goal = tracking && shapeScale ? 1 : 0;
    contact.current =
      frame.reducedMotion || !shapeScale
        ? goal
        : damp(contact.current, goal, goal ? 28 : 16, frame.dt);
    if (Math.abs(contact.current - goal) < 0.005) contact.current = goal;
    if (core.current) {
      // Bypass filtering at rest so the original silhouette is untouched.
      const group = core.current.parentElement;
      if (contact.current && !group?.hasAttribute('filter'))
        group?.setAttribute('filter', `url(#${filterId})`);
      else if (!contact.current) group?.removeAttribute('filter');
      const circles = core.current.children;
      points.forEach(({ x, y }, i) => {
        const circle = circles[i];
        circle.setAttribute('cx', String(x));
        circle.setAttribute('cy', String(y));
        circle.setAttribute(
          'r',
          String(contact.current * brush * (0.37 - i * 0.03))
        );
      });
    }
    render.current ??= createField();
    render.current(
      ctx,
      points,
      brush,
      positive(spread, 24),
      contour.current,
      shapeScale,
      contact.current
    );
    const active = contact.current !== goal || springs.some(s => !s.resting);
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
        {path || src ? (
          <>
            {/* Threshold the combined alpha so nearby shapes bridge, then restore
                the source artwork to keep corners and small details sharp. */}
            <defs>
              <filter
                id={filterId}
                filterUnits="userSpaceOnUse"
                x="0"
                y="0"
                width={width}
                height={height}
                colorInterpolationFilters="sRGB"
              >
                <feGaussianBlur in="SourceAlpha" stdDeviation="5.5" />
                <feColorMatrix
                  type="matrix"
                  values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 22 -10"
                />
                <feMerge>
                  <feMergeNode />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <g>
              {path ? (
                <path
                  ref={pathRef}
                  d={path}
                  transform={`translate(168 126) scale(${scale}) translate(${-cx} ${-cy})`}
                />
              ) : (
                <image
                  href={src}
                  crossOrigin="anonymous"
                  x={(width - imageWidth) / 2}
                  y={(height - imageHeight) / 2}
                  width={imageWidth}
                  height={imageHeight}
                />
              )}
              <g ref={core}>
                {rest.map((_, i) => (
                  <circle key={i} />
                ))}
              </g>
            </g>
          </>
        ) : (
          dots.map(({ x, y }, i) => (
            <circle key={i} cx={x} cy={y} r={shapeSize} />
          ))
        )}
      </svg>
    </div>
  );
}
