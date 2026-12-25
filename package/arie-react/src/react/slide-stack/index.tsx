import { useEffect, useMemo, useRef } from 'react';
import { clamp } from '../../core';
import { canvasStyle, watchCanvas, type CanvasProps } from '../canvas-stage.js';
import { useArieBus } from '../context';
import { SlideStackEngine, type StackSettings } from './engine.js';

export interface SlideStackProps extends CanvasProps, Partial<StackSettings> {
  paused?: boolean;
}

export function SlideStack({
  stagger = -0.083,
  traverse = 0.306,
  dwell = 0.316,
  pull = 0.028,
  ground = '#dedede',
  block = '#191919',
  accent = '#f0461e',
  leftLabel = 'LEFT',
  rightLabel = 'RIGHT',
  paused = false,
  alt = 'Five blocks sliding in a staggered wave',
  className,
  style,
}: SlideStackProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bus = useArieBus();
  const settings = useMemo(
    () => ({
      stagger: clamp(stagger, -0.5, 0.5),
      traverse: clamp(traverse, 0.05, 10),
      dwell: clamp(dwell, 0, 10),
      pull: clamp(pull, 0, 0.06),
      ground,
      block,
      accent: /^#[0-9a-f]{6}$/i.test(accent) ? accent : '#f0461e',
      leftLabel,
      rightLabel,
    }),
    [
      stagger,
      traverse,
      dwell,
      pull,
      ground,
      block,
      accent,
      leftLabel,
      rightLabel,
    ]
  );

  const options = useRef({ settings, paused });
  useEffect(() => {
    options.current = { settings, paused };
    bus.invalidate();
  }, [settings, paused, bus]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const engine = new SlideStackEngine(ctx);
    engine.family = getComputedStyle(canvas).fontFamily || 'system-ui';
    let painted: StackSettings | undefined;
    let reduced = false;
    function refresh() {
      painted = undefined;
      bus.invalidate();
    }
    document.fonts?.addEventListener('loadingdone', refresh);
    document.addEventListener('visibilitychange', bus.invalidate);
    const stop = watchCanvas(bus, canvas, (frame, target, active) => {
      if (document.hidden) return false;
      const { settings, paused } = options.current;
      const { width, height } = target.rect;
      const resized = engine.resize(width, height);
      if (paused || frame.reducedMotion) {
        if (painted !== settings || resized || reduced !== frame.reducedMotion)
          engine.renderStill(settings, frame.reducedMotion);
        painted = settings;
        reduced = frame.reducedMotion;
        return false;
      }
      painted = settings;
      reduced = false;
      engine.draw(
        settings,
        frame.dt,
        active ? { x: target.u, y: target.v } : null
      );
      return true;
    });
    return () => {
      document.fonts?.removeEventListener('loadingdone', refresh);
      document.removeEventListener('visibilitychange', bus.invalidate);
      stop();
      engine.destroy();
    };
  }, [bus]);

  return (
    <canvas
      ref={ref}
      role="img"
      aria-label={alt}
      width={1344}
      height={620}
      className={className}
      style={{
        ...canvasStyle,
        aspectRatio: '1344 / 620',
        fontFamily: 'inherit',
        ...style,
      }}
    />
  );
}
