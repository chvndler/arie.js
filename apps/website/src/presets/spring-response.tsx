'use client';
import { Button } from '@ui-sdk/react/button';

import {
  createSpring2D,
  createSpring,
  useArieMotion,
  useArieBus,
} from 'arie-js';
import { useMemo, useRef } from 'react';
import type { Params, Preset } from './types';

function SpringResponse({ params }: { params: Params }) {
  const ref = useRef<HTMLButtonElement>(null);
  const { stiffness, damping, stretch, size } = params;
  const follow = useMemo(
    () => createSpring2D({ x: 0, y: 0 }, { stiffness, damping }),
    [stiffness, damping]
  );
  const drop = useMemo(
    () => createSpring(0, { stiffness: 360, damping: 25 }),
    []
  );
  const held = useRef(false);
  const bus = useArieBus();
  function hold(value: boolean) {
    held.current = value;
    bus.invalidate();
  }
  useArieMotion(ref, ({ target, frame }) => {
    if (!target) return;
    const down = target.down || held.current;
    const goal = down
      ? {
          x: held.current ? 0.45 : target.u - 0.5,
          y: held.current ? -0.35 : target.v - 0.5,
        }
      : { x: 0, y: 0 };
    const point = frame.reducedMotion ? goal : follow.step(frame.dt, goal);
    const amount = frame.reducedMotion
      ? Number(down)
      : drop.step(frame.dt, Number(down));
    const strength = frame.reducedMotion ? 0.1 : stretch;
    return {
      vars: {
        x: point.x * strength,
        y: point.y * strength,
        dx: point.x,
        dy: point.y,
        size: Math.max(0, amount) * size,
        filter: down || !drop.resting ? 'url(#liquid)' : 'none',
      },
      active: !frame.reducedMotion && (!follow.resting || !drop.resting),
    };
  });
  return (
    <Button
      ref={ref}
      type="button"
      className="spring"
      aria-label="Stretch the spring. Drag or hold Space, then release."
      onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
      onKeyDown={e => {
        if (e.key === ' ' || e.key === 'Enter') {
          hold(true);
        }
      }}
      onKeyUp={e => {
        if (e.key === ' ' || e.key === 'Enter') hold(false);
      }}
      onBlur={() => {
        hold(false);
      }}
    >
      <span className="spring__liquid" aria-hidden>
        <span className="spring__wave" />
        <span className="spring__drop" />
      </span>
    </Button>
  );
}

export const springPreset: Preset = {
  id: 'spring',
  title: 'Spring response',
  kicker: 'Drag × spring',
  description: 'Stretch a soft shape and release it to see the spring settle.',
  signals: ['target.u', 'target.v', 'target.down', 'spring2D'],
  hint: 'Drag to stretch · release to settle',
  params: [
    {
      key: 'stiffness',
      label: 'Stiffness',
      type: 'range',
      min: 40,
      max: 500,
      step: 10,
      drive: false,
    },
    {
      key: 'damping',
      label: 'Damping',
      type: 'range',
      min: 6,
      max: 50,
      step: 1,
      drive: false,
    },
    {
      key: 'stretch',
      label: 'Stretch',
      type: 'range',
      min: 0.1,
      max: 1,
      step: 0.05,
    },
    {
      key: 'size',
      label: 'Drop size',
      type: 'range',
      min: 8,
      max: 24,
      step: 1,
      unit: '%',
    },
  ],
  defaults: { stiffness: 180, damping: 14, stretch: 0.65, size: 16 },
  Stage: SpringResponse,
  asset: '/spring.svg',
  exportJsx: p => `'use client';
import {useRef} from 'react';
import {
  useArieMotion, useArieSpring2D, useArieSpring
} from 'arie-js';

export function SpringResponse() {
  const stage = useRef<HTMLDivElement>(null);
  const follow = useArieSpring2D({ x: 0, y: 0 }, {
    stiffness: ${p.stiffness}, damping: ${p.damping}
  });
  const drop = useArieSpring(0, { stiffness: 360, damping: 25 });
  useArieMotion(stage, ({ frame, target }) => {
    if (!target) return;
    const { down, u, v } = target;
    const goal = down ? { x: u - .5, y: v - .5 } : { x: 0, y: 0 };
    const point = frame.reducedMotion ? goal : follow.step(frame.dt, goal);
    const amount = frame.reducedMotion ? Number(down) : drop.step(frame.dt, Number(down));
    const strength = frame.reducedMotion ? .1 : ${p.stretch};
    return {
      vars: {
        x: point.x * strength, y: point.y * strength,
        dx: point.x, dy: point.y, size: Math.max(0, amount) * ${p.size}
      },
      active: !frame.reducedMotion && (!follow.resting || !drop.resting)
    };
  });

  return (
    <div className="spring" ref={stage}>
      <svg width="0" height="0" aria-hidden>
        <filter id="liquid" colorInterpolationFilters="sRGB">
          <feGaussianBlur stdDeviation="5" />
          <feColorMatrix type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
        </filter>
      </svg>
      <span className="spring__liquid">
        <span className="spring__wave" />
        <span className="spring__drop" />
      </span>
    </div>
  );
}`,
  exportCss: () => `/* Use a transparent SVG at /spring.svg. */
.spring {
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  background: #e8ffa7;
  touch-action: none;
}
.spring__liquid { position: absolute; inset: 0; filter: url(#liquid); }
.spring__wave, .spring__drop {
  position: absolute;
  background: #242526;
}
.spring__wave {
  inset: 0;
  mask: url(/spring.svg) center / contain no-repeat;
  transform: translate(calc(25% * var(--arie-x,0)), calc(34% * var(--arie-y,0)))
    skewY(calc(24deg * var(--arie-y,0)))
    skewX(calc(-20deg * var(--arie-x,0)))
    scale(calc(1 + .35 * abs(var(--arie-x,0))), calc(1 + .34 * abs(var(--arie-y,0))));
}
.spring__drop {
  left: calc(50% + 90% * var(--arie-dx,0));
  top: calc(50% + 90% * var(--arie-dy,0));
  width: calc(1% * var(--arie-size,0));
  aspect-ratio: 1;
  border-radius: 50%;
  translate: -50% -50%;
}`,
};
