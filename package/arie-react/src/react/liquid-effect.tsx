import {
  useId,
  useRef,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from 'react';
import { useArieBus, useIsomorphicLayoutEffect } from './context.js';
import { useArieMotion } from './hooks.js';
import { clamp } from '../core/index.js';

export interface LiquidOptions {
  enabled?: boolean;
  mode?: 'spot' | 'goo';
  /** Spot radius in CSS pixels. */
  radius?: number;
  /** Contribution of the blurred silhouette, in percent. */
  strength?: number;
  /** Blur diameter in CSS pixels. */
  blur?: number;
  /** Alpha cutoff in percent. */
  threshold?: number;
}

export interface LiquidProps extends LiquidOptions {
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
}

const spot =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><radialGradient id="a"><stop offset=".65" stop-color="white"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient><rect width="256" height="256" fill="url(#a)"/></svg>'
  );

function active({
  enabled = true,
  blur = 16,
  strength = 80,
  mode = 'spot',
  radius = 120,
}: LiquidOptions) {
  return enabled && blur > 0 && strength > 0 && (mode === 'goo' || radius > 0);
}

/** SVG equivalent for a group with a known center in local user units. */
export function LiquidFilter({
  id,
  center,
  maskRef,
  ...options
}: LiquidOptions & {
  id: string;
  center?: { x: number; y: number };
  maskRef?: Ref<SVGFEImageElement>;
}) {
  const {
    mode = 'spot',
    radius = 120,
    strength = 80,
    blur = 16,
    threshold = 55,
  } = options;
  if (!active(options))
    return (
      <filter id={id}>
        <feOffset />
      </filter>
    );
  // Compensate for the density lost when blurring small, tapered shapes.
  // Keep the ramp above zero so empty pixels always stay transparent.
  const cutoff = Math.max(1 / 64, clamp(threshold / 100) ** 2);
  const amount = clamp(strength / 100);
  return (
    <filter id={id} colorInterpolationFilters="sRGB">
      <feGaussianBlur stdDeviation={blur / 2} result="blurred" />
      <feComposite
        in="blurred"
        in2="SourceGraphic"
        operator="arithmetic"
        k2={amount}
        k3={1 - amount}
        result="density"
      />
      {mode === 'spot' && (
        <>
          <feImage
            ref={maskRef}
            href={spot}
            x={(center?.x ?? 0) - radius}
            y={(center?.y ?? 0) - radius}
            width={2 * radius}
            height={2 * radius}
            result="spot"
          />
          <feComposite in="density" in2="spot" operator="in" />
        </>
      )}
      <feComponentTransfer>
        <feFuncA type="linear" slope={32} intercept={0.5 - 32 * cutoff} />
      </feComponentTransfer>
      <feMerge>
        <feMergeNode />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  );
}

/** Connect nearby silhouettes while retaining the original detail on top. */
export function Liquid({
  children,
  className,
  style,
  ...options
}: LiquidProps) {
  const id = 'arie-liquid-' + useId().replace(/:/g, '');
  const root = useRef<HTMLDivElement>(null);
  const mask = useRef<SVGFEImageElement>(null);
  const enabled = active(options);
  const radius = options.radius ?? 120;
  const track = enabled && options.mode !== 'goo';
  const bus = useArieBus();
  useIsomorphicLayoutEffect(() => {
    if (track) bus.invalidate();
  }, [bus, track, radius]);
  useArieMotion(track ? root : null, ({ target }) => {
    if (!target || !mask.current) return;
    mask.current.setAttribute('x', String(target.x - radius));
    mask.current.setAttribute('y', String(target.y - radius));
  });
  return (
    <div
      ref={root}
      className={className}
      style={{ ...style, filter: enabled ? 'url(#' + id + ')' : style?.filter }}
    >
      {children}
      {enabled && (
        <svg width="0" height="0" aria-hidden style={{ position: 'absolute' }}>
          <defs>
            <LiquidFilter id={id} {...options} maskRef={mask} />
          </defs>
        </svg>
      )}
    </div>
  );
}
