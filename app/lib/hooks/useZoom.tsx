'use client';

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
  useRef,
  type ReactNode,
} from 'react';

const MIN_ZOOM = 90;
const MAX_ZOOM = 130;
const ZOOM_STEP = 10;
const DEFAULT_ZOOM = 100;
const STORAGE_KEY = 'app-zoom-level';

interface ZoomContextValue {
  zoom: number;
  pendingZoom: number;
  setZoom: (zoom: number) => void;
  setPendingZoom: (zoom: number) => void;
  commitZoom: () => void;
  increaseZoom: () => void;
  decreaseZoom: () => void;
  resetZoom: () => void;
  canIncrease: boolean;
  canDecrease: boolean;
}

const ZoomContext = createContext<ZoomContextValue | null>(null);

export function ZoomProvider({ children }: { children: ReactNode }) {
  const [zoom, setZoomState] = useState(DEFAULT_ZOOM);
  const [pendingZoom, setPendingZoomState] = useState(DEFAULT_ZOOM);
  const [isHydrated, setIsHydrated] = useState(false);
  const scrollPositionRef = useRef<{ ratio: number; element: Element | null }>({
    ratio: 0,
    element: null,
  });

  // Load zoom from sessionStorage on mount
  useEffect(() => {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = parseInt(stored, 10);
      if (!isNaN(parsed) && parsed >= MIN_ZOOM && parsed <= MAX_ZOOM) {
        setZoomState(parsed);
        setPendingZoomState(parsed);
      }
    }
    setIsHydrated(true);
  }, []);

  // Apply zoom to document when it changes, preserving scroll position
  useEffect(() => {
    if (!isHydrated) return;

    // Calculate scroll position ratio before zoom change
    const scrollTop = window.scrollY;
    const documentHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollRatio = documentHeight > 0 ? scrollTop / documentHeight : 0;

    // Apply the zoom
    document.documentElement.style.fontSize = `${zoom}%`;
    sessionStorage.setItem(STORAGE_KEY, String(zoom));

    // Restore scroll position after zoom change (use requestAnimationFrame to wait for reflow)
    requestAnimationFrame(() => {
      const newDocumentHeight = document.documentElement.scrollHeight - window.innerHeight;
      const newScrollTop = scrollRatio * newDocumentHeight;
      window.scrollTo({ top: newScrollTop, behavior: 'instant' });
    });
  }, [zoom, isHydrated]);

  // Set pending zoom (for slider preview, doesn't apply yet)
  const setPendingZoom = useCallback((newZoom: number) => {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, newZoom));
    setPendingZoomState(clamped);
  }, []);

  // Commit pending zoom (apply it)
  const commitZoom = useCallback(() => {
    setZoomState(pendingZoom);
  }, [pendingZoom]);

  // Directly set and apply zoom (for +/- buttons)
  const setZoom = useCallback((newZoom: number) => {
    const clamped = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, newZoom));
    setZoomState(clamped);
    setPendingZoomState(clamped);
  }, []);

  const increaseZoom = useCallback(() => {
    setZoomState((prev) => {
      const newVal = Math.min(MAX_ZOOM, prev + ZOOM_STEP);
      setPendingZoomState(newVal);
      return newVal;
    });
  }, []);

  const decreaseZoom = useCallback(() => {
    setZoomState((prev) => {
      const newVal = Math.max(MIN_ZOOM, prev - ZOOM_STEP);
      setPendingZoomState(newVal);
      return newVal;
    });
  }, []);

  const resetZoom = useCallback(() => {
    setZoomState(DEFAULT_ZOOM);
    setPendingZoomState(DEFAULT_ZOOM);
  }, []);

  const canIncrease = pendingZoom < MAX_ZOOM;
  const canDecrease = pendingZoom > MIN_ZOOM;

  return (
    <ZoomContext.Provider
      value={{
        zoom,
        pendingZoom,
        setZoom,
        setPendingZoom,
        commitZoom,
        increaseZoom,
        decreaseZoom,
        resetZoom,
        canIncrease,
        canDecrease,
      }}
    >
      {children}
    </ZoomContext.Provider>
  );
}

// Default no-op values for when ZoomProvider is not available
const defaultZoomValue: ZoomContextValue = {
  zoom: DEFAULT_ZOOM,
  pendingZoom: DEFAULT_ZOOM,
  setZoom: () => {},
  setPendingZoom: () => {},
  commitZoom: () => {},
  increaseZoom: () => {},
  decreaseZoom: () => {},
  resetZoom: () => {},
  canIncrease: false,
  canDecrease: false,
};

export function useZoom(): ZoomContextValue {
  const context = useContext(ZoomContext);
  // Return default values if context is not available (e.g., during SSR or outside provider)
  // This allows components that use useZoom to work gracefully even when provider is missing
  if (!context) {
    return defaultZoomValue;
  }
  return context;
}

// Export constants for use in components
export { MIN_ZOOM, MAX_ZOOM, ZOOM_STEP, DEFAULT_ZOOM };
