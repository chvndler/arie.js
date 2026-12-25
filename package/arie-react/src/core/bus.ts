import {
  clamp,
  damp,
  normalize,
  pointInRect,
  polar,
  stickyProgress,
  viewProgress,
} from './math';
import { createStore, type ReadableStore, type Store } from './store.js';
import type {
  ArieFrame,
  FrameCallback,
  PointerKind,
  PointerState,
  TargetState,
} from './types.js';

export interface ArieBusOptions {
  /** Window to listen on. Defaults to the global `window` when present. */
  window?: Window;
  /** Injected scheduler for tests or custom loops. Defaults to `requestAnimationFrame`. */
  requestFrame?: (cb: (time: number) => void) => number;
  cancelFrame?: (id: number) => void;
  /** Exponential smoothing rate for velocities (per second). Default 18. */
  velocitySmoothing?: number;
}

export interface ArieBus {
  /** Latest frame snapshot. */
  getFrame(): ArieFrame;
  /** Subscribe to frame snapshots. Attaches DOM listeners on first subscriber. */
  subscribe(listener: (frame: ArieFrame) => void): () => void;
  /**
   * Run `callback` inside the shared rAF loop after the frame is computed.
   * Ideal for writing transforms / CSS variables without React renders.
   */
  onFrame(callback: FrameCallback): () => void;
  /** Track an element. Ref-counted: every call must release via the returned store's `release`. */
  track(element: Element): TargetHandle;
  /** Request a frame, e.g. after layout changed without any input event. */
  invalidate(): void;
  /** `true` while DOM listeners are attached. */
  readonly attached: boolean;
  destroy(): void;
}

export interface TargetHandle extends ReadableStore<TargetState> {
  release(): void;
}

const SETTLE_SPEED = 0.5;

const createPointer = (width: number, height: number): PointerState => ({
  x: width / 2,
  y: height / 2,
  pageX: width / 2,
  pageY: height / 2,
  screenX: 0,
  screenY: 0,
  u: 0.5,
  v: 0.5,
  nx: 0,
  ny: 0,
  angle: 0,
  distance: 0,
  vx: 0,
  vy: 0,
  speed: 0,
  pressure: 0,
  pointerType: '',
  down: false,
  inside: false,
});

export const createInitialFrame = (width = 0, height = 0): ArieFrame => ({
  time: 0,
  dt: 0,
  frame: 0,
  pointer: createPointer(width, height),
  scroll: {
    x: 0,
    y: 0,
    maxX: 0,
    maxY: 0,
    progress: 0,
    progressX: 0,
    velocity: 0,
    direction: 0,
    wheel: 0,
  },
  viewport: { width, height },
  event: '',
  reducedMotion: false,
});

export const createInitialTarget = (): TargetState => ({
  x: 0,
  y: 0,
  u: 0.5,
  v: 0.5,
  nx: 0,
  ny: 0,
  angle: 0,
  distance: 0,
  hover: false,
  pressure: 0,
  down: false,
  rect: { left: 0, top: 0, width: 0, height: 0 },
  progress: 0,
  sticky: 0,
  visible: false,
});

const sameTarget = (a: TargetState, b: TargetState): boolean =>
  a.x === b.x &&
  a.y === b.y &&
  a.hover === b.hover &&
  a.down === b.down &&
  a.pressure === b.pressure &&
  a.rect.left === b.rect.left &&
  a.rect.top === b.rect.top &&
  a.rect.width === b.rect.width &&
  a.rect.height === b.rect.height &&
  a.visible === b.visible;

export const computeTarget = (
  pointer: Pick<PointerState, 'x' | 'y' | 'inside' | 'pressure'>,
  rect: { left: number; top: number; width: number; height: number },
  viewportHeight: number,
  pressedHere: boolean
): TargetState => {
  const x = pointer.x - rect.left;
  const y = pointer.y - rect.top;
  const halfW = rect.width / 2 || 1;
  const halfH = rect.height / 2 || 1;
  const { angle, distance } = polar(
    { x, y },
    { x: rect.width / 2, y: rect.height / 2 }
  );
  const hover = pointer.inside && pointInRect(pointer, rect);
  return {
    x,
    y,
    u: normalize(x, rect.width),
    v: normalize(y, rect.height),
    nx: (x - halfW) / halfW,
    ny: (y - halfH) / halfH,
    angle,
    distance,
    hover,
    pressure: hover ? pointer.pressure : 0,
    down: pressedHere,
    rect: {
      left: rect.left,
      top: rect.top,
      width: rect.width,
      height: rect.height,
    },
    progress: viewProgress(rect, viewportHeight),
    sticky: stickyProgress(rect, viewportHeight),
    visible: rect.top < viewportHeight && rect.top + rect.height > 0,
  };
};

interface TrackedTarget {
  store: Store<TargetState>;
  count: number;
}

/**
 * Create a signal bus. One set of DOM listeners and one rAF loop feed every
 * subscriber, frame callback and tracked element. Listeners are attached on
 * first use and removed when the last consumer leaves.
 */
export const createArieBus = (options: ArieBusOptions = {}): ArieBus => {
  const win: Window | undefined =
    options.window ?? (typeof window !== 'undefined' ? window : undefined);
  const requestFrame =
    options.requestFrame ??
    (win
      ? (cb: (t: number) => void) => win.requestAnimationFrame(cb)
      : undefined);
  const cancelFrame =
    options.cancelFrame ??
    (win ? (id: number) => win.cancelAnimationFrame(id) : undefined);
  const smoothing = options.velocitySmoothing ?? 18;

  const frameStore = createStore<ArieFrame>(
    createInitialFrame(win?.innerWidth ?? 0, win?.innerHeight ?? 0)
  );
  const callbacks = new Set<FrameCallback>();
  const targets = new Map<Element, TrackedTarget>();

  let attached = false;
  let destroyed = false;
  let rafId: number | null = null;
  let lastTime: number | null = null;
  let detachers: Array<() => void> = [];

  // Raw input, written by event handlers and consumed once per frame.
  const raw = {
    x: NaN,
    y: NaN,
    pageX: 0,
    pageY: 0,
    screenX: 0,
    screenY: 0,
    pressure: 0,
    pointerType: '' as PointerKind,
    down: false,
    inside: false,
    wheel: 0 as -1 | 0 | 1,
    event: '',
    downTarget: null as EventTarget | null,
    reducedMotion: false,
  };
  let prevX = NaN;
  let prevY = NaN;
  let prevScrollY = NaN;

  const consumers = () => frameStore.size + callbacks.size + targets.size;

  const schedule = () => {
    if (!attached || rafId !== null || !requestFrame) return;
    rafId = requestFrame(tick);
  };

  const tick = (time: number) => {
    rafId = null;
    if (!win) return;
    const dt =
      lastTime === null ? 1 / 60 : clamp((time - lastTime) / 1000, 0, 0.1);
    lastTime = time;

    const prev = frameStore.get();
    const width = win.innerWidth;
    const height = win.innerHeight;
    const doc = win.document.documentElement;
    const maxY = Math.max(0, doc.scrollHeight - height);
    const maxX = Math.max(0, doc.scrollWidth - width);
    const scrollY = win.scrollY;
    const scrollX = win.scrollX;

    const hasPointer = !Number.isNaN(raw.x);
    const x = hasPointer ? raw.x : width / 2;
    const y = hasPointer ? raw.y : height / 2;

    const rawVx = Number.isNaN(prevX) || dt === 0 ? 0 : (x - prevX) / dt;
    const rawVy = Number.isNaN(prevY) || dt === 0 ? 0 : (y - prevY) / dt;
    prevX = x;
    prevY = y;
    let vx = damp(prev.pointer.vx, rawVx, smoothing, dt);
    let vy = damp(prev.pointer.vy, rawVy, smoothing, dt);
    let speed = Math.hypot(vx, vy);
    if (speed < SETTLE_SPEED && rawVx === 0 && rawVy === 0) {
      vx = 0;
      vy = 0;
      speed = 0;
    }

    const rawScrollV =
      Number.isNaN(prevScrollY) || dt === 0 ? 0 : (scrollY - prevScrollY) / dt;
    prevScrollY = scrollY;
    let scrollVelocity = damp(prev.scroll.velocity, rawScrollV, smoothing, dt);
    if (Math.abs(scrollVelocity) < SETTLE_SPEED && rawScrollV === 0)
      scrollVelocity = 0;

    const center = { x: width / 2, y: height / 2 };
    const fromCenter = polar({ x, y }, center);

    const frame: ArieFrame = {
      time,
      dt,
      frame: prev.frame + 1,
      pointer: {
        x,
        y,
        pageX: hasPointer ? raw.pageX : x + scrollX,
        pageY: hasPointer ? raw.pageY : y + scrollY,
        screenX: raw.screenX,
        screenY: raw.screenY,
        u: normalize(x, width),
        v: normalize(y, height),
        nx: width > 0 ? clamp((x - center.x) / center.x, -1, 1) : 0,
        ny: height > 0 ? clamp((y - center.y) / center.y, -1, 1) : 0,
        angle: fromCenter.angle,
        distance: fromCenter.distance,
        vx,
        vy,
        speed,
        pressure: raw.pressure,
        pointerType: raw.pointerType,
        down: raw.down,
        inside: raw.inside,
      },
      scroll: {
        x: scrollX,
        y: scrollY,
        maxX,
        maxY,
        progress: maxY > 0 ? clamp(scrollY / maxY) : 0,
        progressX: maxX > 0 ? clamp(scrollX / maxX) : 0,
        velocity: scrollVelocity,
        direction:
          scrollY > prev.scroll.y
            ? 1
            : scrollY < prev.scroll.y
              ? -1
              : prev.scroll.direction,
        wheel: raw.wheel,
      },
      viewport: { width, height },
      event: raw.event,
      reducedMotion: raw.reducedMotion,
    };

    frameStore.set(frame);

    for (const [element, tracked] of targets) {
      const pressedHere =
        raw.down &&
        raw.downTarget instanceof Node &&
        element.contains(raw.downTarget);
      const next = computeTarget(
        frame.pointer,
        element.getBoundingClientRect(),
        height,
        pressedHere
      );
      if (!sameTarget(tracked.store.get(), next)) tracked.store.set(next);
    }

    let keepAlive = speed > 0 || scrollVelocity !== 0;
    for (const callback of [...callbacks]) {
      if (callback(frame) === true) keepAlive = true;
    }
    if (keepAlive) schedule();
    else lastTime = null;
  };

  const listen = (
    target: EventTarget,
    type: string,
    handler: (e: Event) => void,
    opts: AddEventListenerOptions = { passive: true }
  ) => {
    target.addEventListener(type, handler, opts);
    detachers.push(() => target.removeEventListener(type, handler, opts));
  };

  const readPosition = (e: {
    clientX: number;
    clientY: number;
    pageX: number;
    pageY: number;
    screenX: number;
    screenY: number;
  }) => {
    raw.x = e.clientX;
    raw.y = e.clientY;
    raw.pageX = e.pageX;
    raw.pageY = e.pageY;
    raw.screenX = e.screenX;
    raw.screenY = e.screenY;
    raw.inside = true;
  };

  const onPointer = (e: Event) => {
    const pe = e as PointerEvent;
    raw.event = e.type;
    readPosition(pe);
    raw.pointerType = (pe.pointerType as PointerKind) || 'mouse';
    if (e.type === 'pointerdown') {
      raw.down = true;
      raw.downTarget = e.target;
    } else if (e.type === 'pointerup' || e.type === 'pointercancel') {
      raw.down = false;
      raw.downTarget = null;
      if (pe.pointerType === 'touch') raw.inside = false;
    }
    raw.pressure =
      typeof pe.pressure === 'number' ? pe.pressure : raw.down ? 0.5 : 0;
    schedule();
  };

  const onMouse = (e: Event) => {
    const me = e as MouseEvent;
    raw.event = e.type;
    readPosition(me);
    raw.pointerType = 'mouse';
    if (e.type === 'mousedown') {
      raw.down = true;
      raw.downTarget = e.target;
    } else if (e.type === 'mouseup') {
      raw.down = false;
      raw.downTarget = null;
    }
    raw.pressure = raw.down ? 0.5 : 0;
    schedule();
  };

  const onTouch = (e: Event) => {
    const te = e as TouchEvent;
    raw.event = e.type;
    const touch = te.touches[0] ?? te.changedTouches[0];
    if (touch) readPosition(touch);
    raw.pointerType = 'touch';
    if (e.type === 'touchstart') {
      raw.down = true;
      raw.downTarget = e.target;
    } else if (e.type === 'touchend' || e.type === 'touchcancel') {
      raw.down = false;
      raw.downTarget = null;
      raw.inside = false;
    }
    const force = (touch as (Touch & { force?: number }) | undefined)?.force;
    raw.pressure = raw.down ? (force && force > 0 ? force : 0.5) : 0;
    schedule();
  };

  const onLeave = (e: Event) => {
    const related = (e as MouseEvent).relatedTarget;
    if (related) return;
    raw.event = e.type;
    raw.inside = false;
    schedule();
  };

  const onWheel = (e: Event) => {
    const we = e as WheelEvent;
    raw.event = e.type;
    raw.wheel = we.deltaY > 0 ? 1 : we.deltaY < 0 ? -1 : raw.wheel;
    schedule();
  };

  const onGeneric = (e: Event) => {
    raw.event = e.type;
    schedule();
  };

  const onBlur = () => {
    raw.down = false;
    raw.downTarget = null;
    raw.pressure = 0;
    schedule();
  };

  const attach = () => {
    if (attached || destroyed || !win) return;
    attached = true;
    if ('PointerEvent' in win) {
      for (const type of [
        'pointermove',
        'pointerdown',
        'pointerup',
        'pointercancel',
      ])
        listen(win, type, onPointer);
      listen(win, 'pointerout', onLeave);
    } else {
      for (const type of ['mousemove', 'mousedown', 'mouseup'])
        listen(win, type, onMouse);
      for (const type of ['touchstart', 'touchmove', 'touchend', 'touchcancel'])
        listen(win, type, onTouch);
      listen(win, 'mouseout', onLeave);
    }
    listen(win, 'wheel', onWheel);
    listen(win, 'scroll', onGeneric);
    listen(win, 'resize', onGeneric);
    listen(win, 'blur', onBlur);

    const media = win.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (media) {
      raw.reducedMotion = media.matches;
      const onMotion = () => {
        raw.reducedMotion = media.matches;
        schedule();
      };
      media.addEventListener?.('change', onMotion);
      detachers.push(() => media.removeEventListener?.('change', onMotion));
    }
    schedule();
  };

  const detach = () => {
    if (!attached) return;
    attached = false;
    for (const off of detachers) off();
    detachers = [];
    if (rafId !== null) cancelFrame?.(rafId);
    rafId = null;
    lastTime = null;
  };

  const maybeDetach = () => {
    if (consumers() === 0) detach();
  };

  return {
    getFrame: frameStore.get,
    subscribe(listener) {
      const off = frameStore.subscribe(listener);
      attach();
      return () => {
        off();
        maybeDetach();
      };
    },
    onFrame(callback) {
      callbacks.add(callback);
      attach();
      schedule();
      return () => {
        callbacks.delete(callback);
        maybeDetach();
      };
    },
    track(element) {
      let tracked = targets.get(element);
      if (!tracked) {
        tracked = { store: createStore(createInitialTarget()), count: 0 };
        targets.set(element, tracked);
      }
      tracked.count += 1;
      attach();
      schedule();
      const entry = tracked;
      let released = false;
      return {
        get: entry.store.get,
        subscribe: entry.store.subscribe,
        release() {
          if (released) return;
          released = true;
          entry.count -= 1;
          if (entry.count <= 0 && targets.get(element) === entry) {
            targets.delete(element);
          }
          maybeDetach();
        },
      };
    },
    invalidate: schedule,
    get attached() {
      return attached;
    },
    destroy() {
      destroyed = true;
      detach();
      callbacks.clear();
      targets.clear();
    },
  };
};

let sharedBus: ArieBus | null = null;

/**
 * The process-wide bus used by the React hooks when no `ArieProvider` is
 * present. On the server this returns an inert bus that never attaches.
 */
export const getArieBus = (): ArieBus => {
  sharedBus ??= createArieBus();
  return sharedBus;
};
