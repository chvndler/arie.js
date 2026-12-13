import { useEffect, useRef, type CSSProperties } from 'react';
import { clamp } from '../../core';
import { watchStage } from '../canvas-stage';
import { useArieBus } from '../context';
import { BadgeTrailEngine } from './engine';
import { emotions } from './gesture';
import {
  badgeStyle,
  type BadgeTrailTheme,
  type BadgeTrailVariant,
} from './badges.js';
import {
  DESIGN_WIDTH,
  DROP_MS,
  FONT_PX,
  GROUND,
  MAX_LIVE,
  MIN_TRAVEL,
  PAD_X,
  PAD_Y,
} from './params';

export type { BadgeTrailTheme, BadgeTrailVariant } from './badges.js';

export interface BadgeTrailProps {
  theme?: BadgeTrailTheme;
  variant?: BadgeTrailVariant;
  words?: readonly string[];
  telemetry?: boolean;
  dropMs?: number;
  minTravel?: number;
  maxLive?: number;
  ghost?: boolean;
  paused?: boolean;
  alt?: string;
  className?: string;
  style?: CSSProperties;
}

export function BadgeTrail({
  theme = 'spectrum',
  variant = 'rounded',
  words = [],
  telemetry,
  dropMs = DROP_MS,
  minTravel = MIN_TRAVEL,
  maxLive = MAX_LIVE,
  ghost = true,
  paused = false,
  alt = 'A trail of colorful word badges',
  className,
  style,
}: BadgeTrailProps) {
  const host = useRef<HTMLDivElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const still = useRef<HTMLDivElement>(null);
  const bus = useArieBus();
  const vocabulary = words
    .map(word => word.trim().toUpperCase())
    .filter(Boolean);
  const labels = vocabulary.length
    ? vocabulary
    : [...emotions.slow, emotions.circle[0]];
  const key = JSON.stringify(vocabulary);
  const showData = telemetry ?? vocabulary.length === 0;
  const options = useRef({
    theme,
    variant,
    telemetry: showData,
    dropMs,
    minTravel,
    maxLive,
    ghost,
    paused,
  });
  useEffect(() => {
    options.current = {
      theme,
      variant,
      telemetry: showData,
      dropMs: clamp(dropMs, 16, 1000),
      minTravel: clamp(minTravel, 1, 300),
      maxLive: Math.round(clamp(maxLive, 1, 64)),
      ghost,
      paused,
    };
    bus.invalidate();
  }, [
    bus,
    theme,
    variant,
    showData,
    dropMs,
    minTravel,
    maxLive,
    ghost,
    paused,
  ]);

  useEffect(() => {
    const element = host.current,
      animated = layer.current,
      fallback = still.current;
    if (!element || !animated || !fallback) return;
    const terms: string[] = JSON.parse(key);
    let engine: BadgeTrailEngine | undefined;
    let width = 0,
      height = 0;
    function remeasure() {
      width = 0;
      bus.invalidate();
    }
    document.fonts?.addEventListener('loadingdone', remeasure);
    document.addEventListener('visibilitychange', bus.invalidate);
    const stop = watchStage(bus, element, (frame, target, active) => {
      if (document.hidden) return false;
      const settings = options.current;
      const scale = Math.max(1, target.rect.width / DESIGN_WIDTH);
      const w = target.rect.width / scale,
        h = target.rect.height / scale;
      if (frame.reducedMotion || (settings.paused && !engine)) {
        if (engine) {
          engine.destroy();
          engine = undefined;
        }
        fallback.style.display = 'flex';
        fallback.style.fontSize = FONT_PX * scale + 'px';
        return false;
      }
      if (settings.paused) {
        engine?.setAppearance(settings.theme, settings.variant);
        return false;
      }
      if (!engine || width !== w || height !== h) {
        engine?.destroy();
        width = w;
        height = h;
        const probe = document.createElement('span');
        probe.style.cssText =
          'position:absolute;visibility:hidden;white-space:pre';
        probe.textContent = 'M'.repeat(20);
        element.appendChild(probe);
        const charW = probe.getBoundingClientRect().width / 20 || FONT_PX * 0.6;
        probe.remove();
        engine = new BadgeTrailEngine(animated, terms, charW);
        fallback.style.display = 'none';
      }
      engine.setAppearance(settings.theme, settings.variant);
      animated.style.transform = `scale(${scale})`;
      return engine.advance(
        frame.dt,
        w,
        h,
        active
          ? {
              x: target.u * w,
              y: target.v * h,
              down: target.down,
              pointer: frame.pointer,
            }
          : null,
        settings
      );
    });
    return () => {
      stop();
      engine?.destroy();
      document.fonts?.removeEventListener('loadingdone', remeasure);
      document.removeEventListener('visibilitychange', bus.invalidate);
    };
  }, [bus, key]);

  return (
    <div
      ref={host}
      role="img"
      aria-label={alt}
      className={className}
      style={{
        position: 'relative',
        width: '100%',
        aspectRatio: '1344 / 620',
        overflow: 'hidden',
        userSelect: 'none',
        cursor: 'crosshair',
        touchAction: 'pan-y',
        background: GROUND,
        fontFamily: 'ui-monospace, monospace',
        fontSize: FONT_PX,
        lineHeight: 1,
        textTransform: 'uppercase',
        ...style,
      }}
    >
      <div
        ref={still}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          flexWrap: 'wrap',
          alignContent: 'center',
          justifyContent: 'center',
          gap: 8,
          pointerEvents: 'none',
        }}
      >
        {labels.slice(0, 4).map((label, i) => (
          <span
            key={i}
            style={{
              padding: `${PAD_Y}px ${PAD_X}px`,
              ...badgeStyle(theme, variant, i / 6, 0.7),
            }}
          >
            {label}
          </span>
        ))}
      </div>
      <div
        ref={layer}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          transformOrigin: '0 0',
          pointerEvents: 'none',
        }}
      />
    </div>
  );
}
