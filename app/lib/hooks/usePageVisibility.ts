'use client';

import { useState, useEffect } from 'react';

/**
 * Hook that tracks page visibility state.
 * Returns true when the page is visible, false when hidden (e.g., user switched tabs).
 * Useful for pausing polling or animations when the user isn't looking at the page.
 */
export function usePageVisibility(): boolean {
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    // Set initial state based on current visibility
    setIsVisible(!document.hidden);

    const handleVisibilityChange = () => {
      setIsVisible(!document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return isVisible;
}
