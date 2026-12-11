export type Listener<T> = (value: T, previous: T) => void;

export interface ReadableStore<T> {
  get(): T;
  /** Returns an unsubscribe function. Compatible with React's `useSyncExternalStore`. */
  subscribe(listener: Listener<T>): () => void;
}

export interface Store<T> extends ReadableStore<T> {
  set(next: T | ((previous: T) => T)): void;
  readonly size: number;
}

/**
 * Minimal synchronous store. Notifies only when the value changes by `Object.is`.
 * `onActive`/`onIdle` fire on the first subscribe and last unsubscribe.
 */
export const createStore = <T>(
  initial: T,
  hooks: { onActive?: () => void; onIdle?: () => void } = {}
): Store<T> => {
  let value = initial;
  const listeners = new Set<Listener<T>>();

  return {
    get: () => value,
    set(next) {
      const resolved =
        typeof next === 'function' ? (next as (p: T) => T)(value) : next;
      if (Object.is(resolved, value)) return;
      const previous = value;
      value = resolved;
      for (const listener of [...listeners]) listener(value, previous);
    },
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) hooks.onActive?.();
      return () => {
        if (!listeners.delete(listener)) return;
        if (listeners.size === 0) hooks.onIdle?.();
      };
    },
    get size() {
      return listeners.size;
    },
  };
};
