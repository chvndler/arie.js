import type { CSSProperties } from 'react';
import type { ArieBus, ArieFrame, TargetState } from '../core/index.js';

export interface CanvasProps {
  alt?: string;
  className?: string;
  style?: CSSProperties;
}

export const canvasStyle: CSSProperties = {
  display: 'block',
  width: '100%',
  height: 'auto',
  touchAction: 'pan-y',
};

// Use the bus's measured rect for both visibility and hit testing.
export function watchStage(
  bus: ArieBus,
  element: HTMLElement,
  draw: (
    frame: ArieFrame,
    target: TargetState,
    active: boolean
  ) => boolean | void,
  suspend?: () => void
) {
  const handle = bus.track(element);
  const resize =
    typeof ResizeObserver === 'undefined'
      ? null
      : new ResizeObserver(bus.invalidate);
  resize?.observe(element);
  const visibility =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(bus.invalidate);
  visibility?.observe(element);
  const unsubscribe = bus.onFrame(frame => {
    const target = handle.get();
    const { width, left, height } = target.rect;
    if (
      !target.visible ||
      !width ||
      !height ||
      left + width <= 0 ||
      left >= frame.viewport.width
    ) {
      suspend?.();
      return false;
    }
    const active =
      !frame.reducedMotion &&
      (target.down ||
        (target.hover &&
          frame.pointer.inside &&
          frame.pointer.pointerType !== 'touch'));
    return draw(frame, target, active);
  });
  bus.invalidate();
  return () => {
    visibility?.disconnect();
    resize?.disconnect();
    unsubscribe();
    handle.release();
  };
}

export { watchStage as watchCanvas };
