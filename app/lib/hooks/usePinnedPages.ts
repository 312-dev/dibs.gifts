'use client';

import { useState, useEffect, useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { notifications } from '@/shared/lib/toast';

export interface PinnedPage {
  path: string;
  title: string;
  timestamp: number;
}

export const PINNED_STORAGE_KEY = 'pinned-pages';
export const MAX_PINNED_PAGES = 10;

/**
 * Hook to manage pinned pages in localStorage.
 * Provides functions to pin/unpin pages and check pin status.
 */
export function usePinnedPages() {
  const pathname = usePathname();
  const [pinnedPages, setPinnedPages] = useState<PinnedPage[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount and listen for changes
  useEffect(() => {
    const loadPages = () => {
      try {
        const stored = localStorage.getItem(PINNED_STORAGE_KEY);
        if (stored) {
          const parsed = JSON.parse(stored) as PinnedPage[];
          setPinnedPages(parsed);
        }
      } catch {
        // Ignore parse errors
      }
      setIsLoaded(true);
    };

    loadPages();

    // Listen for storage changes (from other tabs)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === PINNED_STORAGE_KEY) {
        loadPages();
      }
    };

    // Listen for custom events from pin/unpin actions
    const handleCustomUpdate = () => {
      loadPages();
    };

    window.addEventListener('storage', handleStorage);
    window.addEventListener('pinned-pages-updated', handleCustomUpdate);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('pinned-pages-updated', handleCustomUpdate);
    };
  }, []);

  // Pin a page
  const pinPage = useCallback((path: string, title: string) => {
    setPinnedPages(prev => {
      // Check if already at max
      if (prev.length >= MAX_PINNED_PAGES) {
        notifications.warning('Maximum pins reached', `You can only pin up to ${MAX_PINNED_PAGES} pages`);
        return prev;
      }

      // Check if already pinned
      if (prev.some(p => p.path === path)) {
        return prev;
      }

      const newPage: PinnedPage = {
        path,
        title,
        timestamp: Date.now(),
      };

      const updated = [newPage, ...prev];
      try {
        localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('pinned-pages-updated'));
      } catch {
        // Ignore storage errors
      }

      notifications.success('Pinned to dashboard');
      return updated;
    });
  }, []);

  // Unpin a page
  const unpinPage = useCallback((path: string) => {
    setPinnedPages(prev => {
      const updated = prev.filter(p => p.path !== path);
      try {
        localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('pinned-pages-updated'));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  // Reorder pinned pages
  const reorderPins = useCallback((fromIndex: number, toIndex: number) => {
    setPinnedPages(prev => {
      if (fromIndex < 0 || fromIndex >= prev.length || toIndex < 0 || toIndex >= prev.length) {
        return prev;
      }
      const updated = [...prev];
      const [moved] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, moved);
      try {
        localStorage.setItem(PINNED_STORAGE_KEY, JSON.stringify(updated));
        window.dispatchEvent(new CustomEvent('pinned-pages-updated'));
      } catch {
        // Ignore storage errors
      }
      return updated;
    });
  }, []);

  // Toggle pin status
  const togglePin = useCallback((path: string, title: string) => {
    const isPinned = pinnedPages.some(p => p.path === path);
    if (isPinned) {
      unpinPage(path);
    } else {
      pinPage(path, title);
    }
  }, [pinnedPages, pinPage, unpinPage]);

  // Check if a path is pinned
  const isPinned = useCallback((path: string) => {
    return pinnedPages.some(p => p.path === path);
  }, [pinnedPages]);

  // Check if current page is pinned
  const isCurrentPagePinned = isPinned(pathname);

  return {
    pinnedPages,
    pinPage,
    unpinPage,
    reorderPins,
    togglePin,
    isPinned,
    isCurrentPagePinned,
    isLoaded,
    canPinMore: pinnedPages.length < MAX_PINNED_PAGES,
  };
}

/**
 * Get pinned paths from localStorage (for use in useRecentPages)
 */
export function getPinnedPaths(): string[] {
  try {
    const stored = localStorage.getItem(PINNED_STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as PinnedPage[];
      return parsed.map(p => p.path);
    }
  } catch {
    // Ignore parse errors
  }
  return [];
}
