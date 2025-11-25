'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';

export interface RecentPage {
  path: string;
  title: string;
  timestamp: number;
}

const STORAGE_KEY = 'recent-pages';

/**
 * Hook to read and manage recent pages from localStorage.
 * Note: Tracking/writing is handled by RecentPagesTracker component in AppLayout.
 */
export function useRecentPages() {
  const pathname = usePathname();
  const [recentPages, setRecentPages] = useState<RecentPage[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount and listen for changes
  useEffect(() => {
    const loadPages = () => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as RecentPage[];
          setRecentPages(parsed);
        }
      } catch {
        // Ignore parse errors
      }
      setIsLoaded(true);
    };

    loadPages();

    // Listen for storage changes (from other tabs or the tracker)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) {
        loadPages();
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  // Reload when pathname changes (tracker may have updated storage)
  useEffect(() => {
    if (!isLoaded) return;

    // Small delay to let the tracker write first
    const timer = setTimeout(() => {
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as RecentPage[];
          setRecentPages(parsed);
        }
      } catch {
        // Ignore parse errors
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [pathname, isLoaded]);

  // Remove a page from recent pages
  const removePage = useCallback((path: string) => {
    setRecentPages(prev => {
      const updated = prev.filter(p => p.path !== path);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  // Get pages excluding current page for display
  const displayPages = recentPages.filter(p => p.path !== pathname);

  return {
    recentPages: displayPages,
    removePage,
    isLoaded,
  };
}
