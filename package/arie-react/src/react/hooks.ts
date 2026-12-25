import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from 'react';
import {
  createInitialFrame,
  createInitialTarget,
  type ArieBus,
  type TargetHandle,
} from '../core/bus';
import { damp } from '../core/math';
import {
  pointerVars,
  scrollVars,
  setCssVars,
  targetVars,
  toTransform,
  type TransformValues,
  type VarValues,
} from '../core/output.js';
import {
  createSpring,
  createSpring2D,
  type Spring,
  type Spring2D,
  type SpringConfig,
} from '../core/spring.js';
import type { ArieFrame, FrameCallback, TargetState } from '../core/types.js';
import { useArieBus, useIsomorphicLayoutEffect } from './context';

/** A ref, an element, or `null`. */
export type ArieTargetRef<T extends Element = Element> =
  RefObject<T | null> | T | null | undefined;

const SERVER_FRAME = createInitialFrame();
const INITIAL_TARGET = createInitialTarget();

export const resolveElement = <T extends Element>(
  target: ArieTargetRef<T>
): T | null => {
  if (!target) return null;
  if (typeof Element !== 'undefined' && target instanceof Element)
    return target;
  return (target as RefObject<T | null>).current ?? null;
};

const identity = <T>(value: T) => value;

/** Shallow equality for selectors that return small objects or arrays. */
export const shallowEqual = <T>(a: T, b: T): boolean => {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const ka = Object.keys(a);
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every(k =>
    Object.is(
      (a as Record<string, unknown>)[k],
      (b as Record<string, unknown>)[k]
    )
  );
};

/**
 * Subscribe a component to the frame stream. Pass a selector to re-render
 * only when the selected slice changes (keep selectors stable or cheap).
 */
export function useArieFrame(): ArieFrame;
export function useArieFrame<T>(
  selector: (frame: ArieFrame) => T,
  isEqual?: (a: T, b: T) => boolean
): T;
export function useArieFrame<T>(
  selector: (frame: ArieFrame) => T = identity as (frame: ArieFrame) => T,
  isEqual: (a: T, b: T) => boolean = Object.is
): T {
  const bus = useArieBus();
  const [getSnapshot, getServerSnapshot] = useMemo(
    () => createSnapshotGetters(bus, selector, isEqual),
    [bus, selector, isEqual]
  );
  return useSyncExternalStore(bus.subscribe, getSnapshot, getServerSnapshot);
}

/** Memoized selectors so `useSyncExternalStore` sees stable snapshots. */
function createSnapshotGetters<T>(
  bus: ArieBus,
  selector: (frame: ArieFrame) => T,
  isEqual: (a: T, b: T) => boolean
): [() => T, () => T] {
  let has = false;
  let memo: T;
  let hasServer = false;
  let serverMemo: T;
  return [
    () => {
      const next = selector(bus.getFrame());
      if (has && isEqual(memo, next)) return memo;
      has = true;
      memo = next;
      return next;
    },
    () => {
      if (!hasServer) {
        serverMemo = selector(SERVER_FRAME);
        hasServer = true;
      }
      return serverMemo;
    },
  ];
}

/**
 * Run `callback` on every frame of the shared loop without re-rendering.
 * The latest callback is always used; return `true` to request another frame.
 */
export const useArieEffect = (callback: FrameCallback): void => {
  const bus = useArieBus();
  const callbackRef = useRef(callback);
  useIsomorphicLayoutEffect(() => {
    callbackRef.current = callback;
  });
  useEffect(() => bus.onFrame(frame => callbackRef.current(frame)), [bus]);
};

const subscribeTarget = (
  bus: ArieBus,
  element: Element | null,
  handleRef: { current: TargetHandle | null },
  notify: () => void
) => {
  if (!element) return () => {};
  const handle = bus.track(element);
  handleRef.current = handle;
  const off = handle.subscribe(notify);
  notify();
  return () => {
    off();
    handle.release();
    if (handleRef.current === handle) handleRef.current = null;
  };
};

/**
 * Pointer state relative to an element: `u`/`v` (0–1), `nx`/`ny` (−1…1),
 * `angle`/`distance` from its center, `hover`, `pressure`, `down`,
 * plus scroll `progress`/`sticky` and `visible`. Re-renders on change.
 */
export const useArieTarget = (target: ArieTargetRef): TargetState => {
  const bus = useArieBus();
  const handleRef = useRef<TargetHandle | null>(null);
  const subscribe = useCallback(
    (notify: () => void) =>
      subscribeTarget(bus, resolveElement(target), handleRef, notify),
    [bus, target]
  );
  const getSnapshot = useCallback(
    () => handleRef.current?.get() ?? INITIAL_TARGET,
    []
  );
  return useSyncExternalStore(subscribe, getSnapshot, () => INITIAL_TARGET);
};

/** Internal: target lookup by DOM id for the legacy `useArie` signature. */
export const useArieTargetById = (id: string | null): TargetState => {
  const bus = useArieBus();
  const handleRef = useRef<TargetHandle | null>(null);
  const subscribe = useCallback(
    (notify: () => void) => {
      const element =
        id && typeof document !== 'undefined'
          ? document.getElementById(id)
          : null;
      if (id && !element && process.env.NODE_ENV !== 'production') {
        console.warn(
          `[arie-js] No element with id="${id}". Prefer useArieTarget(ref).`
        );
      }
      return subscribeTarget(bus, element, handleRef, notify);
    },
    [bus, id]
  );
  const getSnapshot = useCallback(
    () => handleRef.current?.get() ?? INITIAL_TARGET,
    []
  );
  return useSyncExternalStore(subscribe, getSnapshot, () => INITIAL_TARGET);
};

export interface MotionContext {
  frame: ArieFrame;
  /** State of the tracked element, or `null` when tracking is disabled. */
  target: TargetState | null;
  element: HTMLElement;
}

export interface MotionOutput {
  /** Transform values or a raw CSS transform string. */
  transform?: TransformValues | string;
  /** Written as `--{prefix}-{key}` custom properties. */
  vars?: VarValues;
  opacity?: number;
  /** Keep the loop running next frame (e.g. a spring is still settling). */
  active?: boolean;
}

export interface MotionOptions {
  /**
   * Element whose pointer/scroll state is passed as `target`. Defaults to the
   * animated element itself. Use a static wrapper when the animated element
   * moves (e.g. magnetic effects) to avoid feedback. `false` disables tracking.
   */
  target?: ArieTargetRef | false;
  /** CSS variable prefix. Default `arie`. */
  prefix?: string;
}

/**
 * Drive an element from the frame loop with zero React renders.
 * Return transforms, CSS variables and opacity; ARIE writes them to the element.
 */
export const useArieMotion = <T extends HTMLElement>(
  ref: ArieTargetRef<T>,
  render: (context: MotionContext) => MotionOutput | void,
  { target, prefix = 'arie' }: MotionOptions = {}
): void => {
  const bus = useArieBus();
  const renderRef = useRef(render);
  useIsomorphicLayoutEffect(() => {
    renderRef.current = render;
  });
  useEffect(() => {
    const element = resolveElement(ref);
    if (!element) return;
    const tracked = target === false ? null : resolveElement(target ?? ref);
    const handle = tracked ? bus.track(tracked) : null;
    const off = bus.onFrame(frame => {
      const out = renderRef.current({
        frame,
        target: handle ? handle.get() : null,
        element,
      });
      if (!out) return;
      if (out.transform !== undefined) {
        element.style.transform =
          typeof out.transform === 'string'
            ? out.transform
            : toTransform(out.transform);
      }
      if (out.opacity !== undefined)
        element.style.opacity = String(out.opacity);
      if (out.vars) setCssVars(element, out.vars, prefix);
      return out.active === true;
    });
    return () => {
      off();
      handle?.release();
    };
  }, [bus, ref, target, prefix]);
};

export interface VarsOptions {
  /** Write element-relative vars (`--arie-u`, `--arie-angle`, `--arie-progress`…). Default true. */
  target?: boolean;
  /** Write viewport pointer vars as `--arie-pointer-*`. Default false. */
  pointer?: boolean;
  /** Write `--arie-scroll-*` vars. Default false. */
  scroll?: boolean;
  /** Exponential smoothing rate per second for numeric vars (0 = off). Angles are never smoothed. */
  smooth?: number;
  prefix?: string;
}

/**
 * Publish ARIE signals on an element as CSS custom properties, so styling
 * and animation can live entirely in CSS.
 */
export const useArieVars = <T extends HTMLElement>(
  ref: ArieTargetRef<T>,
  {
    target = true,
    pointer = false,
    scroll = false,
    smooth = 0,
    prefix = 'arie',
  }: VarsOptions = {}
): void => {
  const smoothed = useRef<Map<string, number>>(new Map());
  useArieMotion(
    ref,
    ({ frame, target: t }) => {
      const vars: Record<string, number> = {};
      const put = (source: VarValues, keyPrefix = '') => {
        for (const key in source) {
          const value = source[key];
          vars[keyPrefix + key] =
            typeof value === 'boolean' ? (value ? 1 : 0) : Number(value);
        }
      };
      if (target && t) put(targetVars(t));
      if (pointer) put(pointerVars(frame), 'pointer-');
      if (scroll) put(scrollVars(frame));
      if (smooth <= 0) return { vars };
      let active = false;
      const state = smoothed.current;
      for (const key in vars) {
        if (key.endsWith('angle')) continue;
        const goal = vars[key];
        const current = state.get(key) ?? goal;
        const next = damp(current, goal, smooth, frame.dt || 1 / 60);
        const settled = Math.abs(next - goal) < 0.0005;
        state.set(key, settled ? goal : next);
        vars[key] = settled ? goal : next;
        if (!settled) active = true;
      }
      return { vars, active };
    },
    { target: target ? undefined : false, prefix }
  );
};

/** A spring instance that survives re-renders. Step it inside `useArieMotion`. */
export const useArieSpring = (initial = 0, config?: SpringConfig): Spring =>
  useState(() => createSpring(initial, config))[0];

export const useArieSpring2D = (
  initial?: { x: number; y: number },
  config?: SpringConfig
): Spring2D => useState(() => createSpring2D(initial, config))[0];
