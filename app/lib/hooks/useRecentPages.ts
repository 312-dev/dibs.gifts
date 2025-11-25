'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { getPinnedPaths } from './usePinnedPages';

export interface RecentPage {
  path: string;
  title: string;
  timestamp: number;
}

export const STORAGE_KEY = 'recent-pages';
export const MAX_RECENT_PAGES = 8;

// Pages to exclude from recent pages tracking
const EXCLUDED_PATTERNS = [
  '/settings',
  '/auth',
  '/onboarding',
  '/privacy',
  '/terms',
  '/verify',
  '/invite',
  '/add',
  '/bookmarklet',
  '/test-',
  '/demo',
  '/api',
];

// Helper to check if a path should be excluded
const shouldExcludePath = (path: string): boolean => {
  return EXCLUDED_PATTERNS.some(pattern => path.includes(pattern));
};

/**
 * Hook to track a page visit with a custom title.
 * Call this in pages that have dynamic content (e.g., group name, wishlist name).
 * The title will be used in the recent pages display.
 */
export function useTrackPageVisit(title: string | null | undefined) {
  const pathname = usePathname();
  const trackedRef = useRef<string | null>(null);

  useEffect(() => {
    // Don't track if no title, excluded path, or already tracked this path+title combo
    if (!title || !pathname || shouldExcludePath(pathname)) return;

    const trackKey = `${pathname}:${title}`;
    if (trackedRef.current === trackKey) return;

    trackedRef.current = trackKey;

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const existing: RecentPage[] = stored ? JSON.parse(stored) : [];

      // Remove if already exists
      const filtered = existing.filter(p => p.path !== pathname);

      // Add to front with custom title
      const newPage: RecentPage = {
        path: pathname,
        title,
        timestamp: Date.now(),
      };

      const updated = [newPage, ...filtered].slice(0, MAX_RECENT_PAGES);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));

      // Dispatch custom event so useRecentPages can update
      window.dispatchEvent(new CustomEvent('recent-pages-updated'));
    } catch {
      // Ignore storage errors
    }
  }, [pathname, title]);
}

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

    // Listen for custom events from useTrackPageVisit
    const handleCustomUpdate = () => {
      loadPages();
    };

    // Also listen for pinned pages changes to update the filtered list
    const handlePinnedUpdate = () => {
      loadPages();
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('recent-pages-updated', handleCustomUpdate);
    window.addEventListener('pinned-pages-updated', handlePinnedUpdate);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('recent-pages-updated', handleCustomUpdate);
      window.removeEventListener('pinned-pages-updated', handlePinnedUpdate);
    };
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

  // Get pages excluding current page and pinned pages for display
  const displayPages = recentPages.filter(p => {
    if (p.path === pathname) return false;
    // Filter out pinned pages
    const pinnedPaths = getPinnedPaths();
    if (pinnedPaths.includes(p.path)) return false;
    return true;
  });

  return {
    recentPages: displayPages,
    removePage,
    isLoaded,
  };
}
