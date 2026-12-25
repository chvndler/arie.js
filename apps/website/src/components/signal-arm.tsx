'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { SignalId } from '@/lib/signals';

interface SignalArm {
  /** Signal chosen from the readout, ready to assign to a control. */
  armed: SignalId | null;
  arm: (id: SignalId) => void;
}

const SignalArmContext = createContext<SignalArm>({
  armed: null,
  arm: () => {},
});

export function SignalArmProvider({ children }: { children: ReactNode }) {
  const [armed, setArmed] = useState<SignalId | null>(null);
  const arm = useCallback(
    (id: SignalId) => setArmed(current => (current === id ? null : id)),
    []
  );
  const value = useMemo(() => ({ armed, arm }), [armed, arm]);
  return (
    <SignalArmContext.Provider value={value}>
      {children}
    </SignalArmContext.Provider>
  );
}

export const useSignalArm = () => useContext(SignalArmContext);
