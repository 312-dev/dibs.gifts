'use client';

import { useState, useEffect } from 'react';

/**
 * Hook to detect if the app is running in standalone PWA mode.
 * Returns true when running as an installed PWA (home screen app).
 */
export function useIsStandalone(): boolean {
  const [isStandalone, setIsStandalone] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Check display-mode: standalone (works on most browsers)
    const mediaQuery = window.matchMedia('(display-mode: standalone)');

    // Check navigator.standalone (iOS Safari specific)
    const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;

    setIsStandalone(mediaQuery.matches || iosStandalone);

    // Listen for changes (e.g., if user installs PWA while on page)
    const handleChange = (e: MediaQueryListEvent) => {
      setIsStandalone(e.matches || iosStandalone);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  return isStandalone;
}
