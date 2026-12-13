import { useEffect, useRef } from 'react';
import { clamp } from '../../core';
import { useArieBus } from '../context';
import { canvasStyle, watchCanvas, type CanvasProps } from '../canvas-stage.js';
import { OrbitEngine } from './engine';
import {
  CAST,
  COLLABORATORS,
  MAG_FORCE,
  RING_COLOR,
  THROW_FRICTION,
} from './params';

export interface OrbitProps extends CanvasProps {
  scene?: 'sphere' | 'cursors';
  word?: string;
  cursors?: readonly (readonly [name: string, color: string])[];
  speed?: number;
  force?: number;
  friction?: number;
  ringColor?: string;
  paused?: boolean;
}

export function Orbit({
  scene = 'sphere',
  word = 'Multiplayer',
  cursors = scene === 'sphere' ? CAST : COLLABORATORS,
  speed = 1,
  force = MAG_FORCE,
  friction = THROW_FRICTION,
  ringColor = RING_COLOR,
  paused = false,
  alt = scene === 'cursors'
    ? `Cursors around ${word}`
    : 'Colorful cursors orbiting a ring',
  className,
  style,
}: OrbitProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const bus = useArieBus();
  const options = useRef({ speed, force, friction, ringColor, paused });
  useEffect(() => {
    options.current = { speed, force, friction, ringColor, paused };
    bus.invalidate();
  }, [bus, speed, force, friction, ringColor, paused]);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || typeof Path2D === 'undefined') return;
    const engine = new OrbitEngine(
      ctx,
      cursors,
      scene === 'cursors' ? word : undefined
    );
    let dirty = true;
    let still = false;
    let disposed = false;
    function measure() {
      if (disposed || !canvas) return;
      engine.setFont(getComputedStyle(canvas).fontFamily || 'system-ui');
      dirty = true;
      bus.invalidate();
    }
    measure();
    document.fonts?.ready.then(measure);
    document.addEventListener('visibilitychange', bus.invalidate);
    const stop = watchCanvas(
      bus,
      canvas,
      (frame, target) => {
        if (document.hidden) {
          engine.dragEnd();
          return false;
        }
        const { width, height } = target.rect;
        const resized = engine.resize(width, height);
        const config = options.current;
        engine.speed = clamp(config.speed, 0, 3);
        engine.force = clamp(config.force, 0, 12);
        engine.friction = clamp(config.friction, 0.1, 6);
        const colorChanged = engine.ringColor !== config.ringColor;
        engine.ringColor = config.ringColor;
        if (config.paused || frame.reducedMotion) {
          engine.dragEnd();
          if (!still || dirty || resized || colorChanged) engine.renderStill();
          still = true;
          dirty = false;
          return false;
        }
        still = false;
        const track =
          target.down ||
          (frame.pointer.inside &&
            (scene === 'sphere' || target.hover) &&
            frame.pointer.pointerType !== 'touch');
        engine.advance(
          frame.dt,
          track ? { x: target.x / width, y: target.y / height } : null,
          target.down
        );
        return true;
      },
      () => engine.dragEnd()
    );
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', bus.invalidate);
      stop();
      engine.destroy();
    };
  }, [bus, cursors, scene, word]);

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
