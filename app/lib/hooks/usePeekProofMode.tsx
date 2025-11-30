'use client';

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  type ReactNode,
} from 'react';

const STORAGE_KEY = 'peek-proof-mode';

interface PeekProofContextValue {
  isPeekProofActive: boolean;
  togglePeekProof: () => void;
  disablePeekProof: () => void;
}

const PeekProofContext = createContext<PeekProofContextValue | null>(null);

export function PeekProofProvider({ children }: { children: ReactNode }) {
  const [isPeekProofActive, setIsPeekProofActive] = useState(false);
  const [isHydrated, setIsHydrated] = useState(false);

  // Load from sessionStorage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored === 'true') {
      setIsPeekProofActive(true);
    }
    setIsHydrated(true);
  }, []);

  // Apply CSS class to document and persist state
  useEffect(() => {
    if (!isHydrated) return;

    if (isPeekProofActive) {
      document.documentElement.classList.add('peek-proof-mode');
      sessionStorage.setItem(STORAGE_KEY, 'true');
    } else {
      document.documentElement.classList.remove('peek-proof-mode');
      sessionStorage.removeItem(STORAGE_KEY);
    }
  }, [isPeekProofActive, isHydrated]);

  const togglePeekProof = useCallback(() => {
    setIsPeekProofActive((prev) => !prev);
  }, []);

  const disablePeekProof = useCallback(() => {
    setIsPeekProofActive(false);
  }, []);

  return (
    <PeekProofContext.Provider
      value={{ isPeekProofActive, togglePeekProof, disablePeekProof }}
    >
      {children}
    </PeekProofContext.Provider>
  );
}

const defaultValue: PeekProofContextValue = {
  isPeekProofActive: false,
  togglePeekProof: () => {},
  disablePeekProof: () => {},
};

export function usePeekProofMode(): PeekProofContextValue {
  const context = useContext(PeekProofContext);
  return context ?? defaultValue;
}
