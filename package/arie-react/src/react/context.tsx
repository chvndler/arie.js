import React, {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
} from 'react';
import { getArieBus, type ArieBus } from '../core/bus.js';

export const useIsomorphicLayoutEffect =
  typeof document !== 'undefined' ? useLayoutEffect : useEffect;

const ArieContext = createContext<ArieBus | null>(null);

export interface ArieProviderProps {
  /** A bus from `createArieBus()`. Omit to use the shared bus. */
  bus?: ArieBus;
  children?: React.ReactNode;
}

/**
 * Optional. Scopes hooks below it to a specific bus (e.g. an iframe's window
 * or a test bus). Without a provider, hooks share one process-wide bus.
 */
export const ArieProvider = ({ bus, children }: ArieProviderProps) => (
  <ArieContext.Provider value={bus ?? getArieBus()}>
    {children}
  </ArieContext.Provider>
);

/** The bus the current component reads from. */
export const useArieBus = (): ArieBus =>
  useContext(ArieContext) ?? getArieBus();
