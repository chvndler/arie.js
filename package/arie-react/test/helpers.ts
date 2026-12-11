import { createArieBus, type ArieBus } from '../src/core/bus';

export interface FakeLoop {
  bus: ArieBus;
  /** Run the pending frame (if any) at `time` ms. Returns whether one ran. */
  flush(time?: number): boolean;
  pending(): boolean;
}

export const createTestBus = (): FakeLoop => {
  let queued: ((t: number) => void) | null = null;
  let clock = 0;
  const bus = createArieBus({
    window,
    requestFrame: cb => {
      queued = cb;
      return 1;
    },
    cancelFrame: () => {
      queued = null;
    },
  });
  return {
    bus,
    flush(time) {
      clock = time ?? clock + 16;
      const cb = queued;
      queued = null;
      cb?.(clock);
      return cb !== null;
    },
    pending: () => queued !== null,
  };
};

const hasPointerEvent =
  typeof window !== 'undefined' && 'PointerEvent' in window;

export const pointer = (
  type: 'move' | 'down' | 'up',
  x: number,
  y: number,
  init: Record<string, unknown> = {}
) => {
  const base = { clientX: x, clientY: y, bubbles: true, ...init };
  const event = hasPointerEvent
    ? new PointerEvent(`pointer${type}`, { pointerType: 'mouse', ...base })
    : new MouseEvent(`mouse${type}`, base);
  ((init.target as EventTarget | undefined) ?? window).dispatchEvent(event);
};

export const stubRect = (
  el: Element,
  rect: { left: number; top: number; width: number; height: number }
) => {
  el.getBoundingClientRect = () =>
    ({
      ...rect,
      x: rect.left,
      y: rect.top,
      right: rect.left + rect.width,
      bottom: rect.top + rect.height,
      toJSON: () => rect,
    }) as DOMRect;
};
