'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  useRef,
  useEffect,
  type ReactNode,
} from 'react';
import { usePathname } from 'next/navigation';

type TransitionDirection = 'left' | 'right' | 'none';
type TransitionPhase = 'idle' | 'exiting' | 'entering';

interface PageTransitionContextValue {
  direction: TransitionDirection;
  phase: TransitionPhase;
  triggerTransition: (direction: TransitionDirection) => void;
}

const PageTransitionContext = createContext<PageTransitionContextValue | null>(null);

// Main nav routes in order (left to right)
const NAV_ORDER = ['/dashboard', '/wishlists', '/groups'];

export function getNavigationDirection(from: string, to: string): TransitionDirection {
  // Get the base path (first segment)
  const fromBase = '/' + (from.split('/')[1] || '');
  const toBase = '/' + (to.split('/')[1] || '');

  const fromIndex = NAV_ORDER.findIndex(path => fromBase === path || fromBase.startsWith(path + '/'));
  const toIndex = NAV_ORDER.findIndex(path => toBase === path || toBase.startsWith(path + '/'));

  // If either path is not in nav order, no transition
  if (fromIndex === -1 || toIndex === -1) return 'none';

  // Same section, no transition
  if (fromIndex === toIndex) return 'none';

  // Moving right in nav = content slides left, new content from right
  // Moving left in nav = content slides right, new content from left
  return toIndex > fromIndex ? 'left' : 'right';
}

export function PageTransitionProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [direction, setDirection] = useState<TransitionDirection>('none');
  const [phase, setPhase] = useState<TransitionPhase>('idle');
  const prevPathnameRef = useRef(pathname);
  const pendingDirectionRef = useRef<TransitionDirection>('none');

  // When pathname changes, start the entering phase
  useEffect(() => {
    if (pathname !== prevPathnameRef.current) {
      const newDirection = pendingDirectionRef.current;

      // Apply the direction and start entering phase
      setDirection(newDirection);
      setPhase('entering');
      prevPathnameRef.current = pathname;

      // Reset pending direction
      pendingDirectionRef.current = 'none';

      // End entering phase after animation completes
      const timer = setTimeout(() => {
        setPhase('idle');
        setDirection('none');
      }, 250);

      return () => clearTimeout(timer);
    }
  }, [pathname]);

  const triggerTransition = useCallback((dir: TransitionDirection) => {
    // Store the direction and start exit animation immediately
    pendingDirectionRef.current = dir;
    setDirection(dir);
    setPhase('exiting');
  }, []);

  return (
    <PageTransitionContext.Provider
      value={{
        direction,
        phase,
        triggerTransition,
      }}
    >
      {children}
    </PageTransitionContext.Provider>
  );
}

export function usePageTransition(): PageTransitionContextValue {
  const context = useContext(PageTransitionContext);
  if (!context) {
    throw new Error('usePageTransition must be used within a PageTransitionProvider');
  }
  return context;
}
