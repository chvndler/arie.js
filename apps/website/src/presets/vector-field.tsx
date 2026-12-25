'use client';
import { createSpring2D, useArieMotion } from 'arie-js';
import { useMemo, useRef, type CSSProperties } from 'react';
import type { Params, Preset } from './types';

function VectorField({ params }: { params: Params }) {
  const { spacing, length, radius, twist, stiffness, damping } = params;
  const ref = useRef<HTMLDivElement>(null);
  const spring = useMemo(
    () => createSpring2D({ x: 0.5, y: 0.5 }, { stiffness, damping }),
    [stiffness, damping]
  );
  useArieMotion(ref, ({ frame, target, element }) => {
    if (!target || !target.visible) return;
    const { width, height } = target.rect;
    const goal = target.hover
      ? { x: target.u, y: target.v }
      : { x: 0.5, y: 0.5 };
    const point = frame.reducedMotion ? goal : spring.step(frame.dt, goal);
    const paths = ['', '', ''];
    const step = width < 500 ? spacing * 0.72 : spacing;
    const reach = radius * (target.down ? 1.5 : 1);
    for (
      let y = ((height % step) + step) / 2;
      y < height - step / 2 + 0.01;
      y += step
    ) {
      for (
        let x = ((width % step) + step) / 2;
        x < width - step / 2 + 0.01;
        x += step
      ) {
        const dx = point.x * width - x,
          dy = point.y * height - y;
        const t = Math.max(0, 1 - Math.hypot(dx, dy) / reach);
        const angle = Math.atan2(dy, dx) + (twist * t * Math.PI) / 180;
        const size = Math.min(length, step * 0.86) * (0.34 + 0.16 * t);
        const a = Math.cos(angle) * size,
          b = Math.sin(angle) * size;
        paths[t > 0.4 ? 2 : t > 0 ? 1 : 0] +=
          `M${(x - a).toFixed(1)} ${(y - b).toFixed(1)}L${(x + a).toFixed(1)} ${(y + b).toFixed(1)}`;
      }
    }
    element
      .querySelectorAll('path')
      .forEach((path, i) => path.setAttribute('d', paths[i]));
    return { active: !frame.reducedMotion && !spring.resting };
  });
  return (
    <div
      ref={ref}
      className="field"
      style={{ '--weight': params.weight } as CSSProperties}
    >
      <svg width="100%" height="100%" aria-hidden>
        <path />
        <path />
        <path />
      </svg>
    </div>
  );
}

export const fieldPreset: Preset = {
  id: 'field',
  title: 'Vector field',
  kicker: 'Pointer × spring',
  description:
    'One spring follows the pointer. Each line rotates toward the same point, with more twist as it gets closer. Press to expand the radius.',
  signals: ['target.u', 'target.v', 'target.down', 'spring2D'],
  hint: 'Move to steer · press to expand',
  params: [
    {
      key: 'spacing',
      label: 'Spacing',
      type: 'range',
      min: 16,
      max: 48,
      step: 1,
      unit: 'px',
    },
    {
      key: 'length',
      label: 'Length',
      type: 'range',
      min: 4,
      max: 32,
      step: 1,
      unit: 'px',
    },
    {
      key: 'weight',
      label: 'Stroke',
      type: 'range',
      min: 1,
      max: 5,
      step: 0.1,
      unit: 'px',
    },
    {
      key: 'radius',
      label: 'Radius',
      type: 'range',
      min: 40,
      max: 320,
      step: 1,
      unit: 'px',
    },
    {
      key: 'twist',
      label: 'Twist',
      type: 'range',
      min: -180,
      max: 180,
      step: 1,
      unit: '°',
    },
    {
      key: 'stiffness',
      label: 'Stiffness',
      type: 'range',
      min: 40,
      max: 600,
      step: 10,
      drive: false,
    },
    {
      key: 'damping',
      label: 'Damping',
      type: 'range',
      min: 4,
      max: 60,
      step: 1,
      drive: false,
    },
  ],
  defaults: {
    spacing: 26,
    length: 21,
    weight: 2.4,
    radius: 148,
    twist: 135,
    stiffness: 220,
    damping: 21,
  },
  Stage: VectorField,
  exportCss: p => `.field {
  --weight: ${p.weight};
  position: relative;
  aspect-ratio: 4 / 3;
  touch-action: none;
  background: #e8ffa7;
}
.field svg {
  position: absolute;
  inset: 0;
  stroke: #c9d5b5;
  stroke-width: var(--weight);
  stroke-linecap: round;
  fill: none;
}
.field path:nth-child(2) { stroke: #5c5148; }
.field path:last-child { stroke: #242526; }`,
  exportJsx: p => `'use client';
import { useRef } from 'react';
import { useArieMotion, useArieSpring2D } from 'arie-js';

// Pair with the field CSS.
export function VectorField() {
  const ref = useRef<HTMLDivElement>(null);
  const spring = useArieSpring2D({ x: 0.5, y: 0.5 }, {
    stiffness: ${p.stiffness}, damping: ${p.damping}
  });
  useArieMotion(ref, ({ frame, target, element }) => {
    if (!target || !target.visible) return;
    const { width: w, height: h } = target.rect;
    const goal = target.hover ? { x: target.u, y: target.v } : { x: .5, y: .5 };
    const point = frame.reducedMotion ? goal : spring.step(frame.dt, goal);
    const step = ${p.spacing} * (w < 500 ? .72 : 1);
    const radius = ${p.radius} * (target.down ? 1.5 : 1);
    const paths = ['', '', ''];
    for (let y = (h % step + step)/2; y < h-step/2+.01; y += step) {
      for (let x = (w % step + step)/2; x < w-step/2+.01; x += step) {
        const dx = point.x*w-x, dy = point.y*h-y;
        const t = Math.max(0, 1-Math.hypot(dx,dy)/radius);
        const angle = Math.atan2(dy,dx) + (${p.twist})*t*Math.PI/180;
        const size = Math.min(${p.length}, step*.86)*(.34+.16*t);
        const a = Math.cos(angle)*size, b = Math.sin(angle)*size;
        paths[t>.4 ? 2 : t>0 ? 1 : 0] += 'M'+(x-a)+' '+(y-b)+'L'+(x+a)+' '+(y+b);
      }
    }
    element.querySelectorAll('path').forEach((path,i) => path.setAttribute('d', paths[i]));
    return { active: !frame.reducedMotion && !spring.resting };
  });
  return <div className="field" ref={ref}>
    <svg width="100%" height="100%" aria-hidden><path/><path/><path/></svg>
  </div>;
}`,
};
