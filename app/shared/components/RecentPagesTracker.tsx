'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

interface RecentPage {
  path: string;
  title: string;
  timestamp: number;
}

const STORAGE_KEY = 'recent-pages';
const MAX_RECENT_PAGES = 5;

// Pages to exclude from recent pages tracking
const EXCLUDED_PATTERNS = [
  '/settings',
  '/account',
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

// Helper to get page title from path
const getPageTitle = (path: string): string => {
  if (path === '/dashboard') return 'Dashboard';
  if (path === '/wishlists') return 'Wishlists';
  if (path === '/groups') return 'Groups';
  if (path === '/notifications') return 'Notifications';
  if (path.startsWith('/wishlists/')) return 'Wishlist';
  if (path.startsWith('/groups/')) return 'Group';
  if (path.startsWith('/events/')) return 'Event';

  const segments = path.split('/').filter(Boolean);
  if (segments.length > 0) {
    return segments[0].charAt(0).toUpperCase() + segments[0].slice(1);
  }
  return 'Page';
};

/**
 * Invisible component that tracks page visits.
 * Should be mounted in a layout that wraps all trackable pages.
 */
export function RecentPagesTracker() {
  const pathname = usePathname();
  const [isLoaded, setIsLoaded] = useState(false);

  // Mark as loaded after mount
  useEffect(() => {
    setIsLoaded(true);
  }, []);

  // Track page visit when pathname changes
  useEffect(() => {
    if (!isLoaded || !pathname || shouldExcludePath(pathname)) return;

    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const existing: RecentPage[] = stored ? JSON.parse(stored) : [];

      // Remove if already exists
      const filtered = existing.filter(p => p.path !== pathname);

      // Add to front
      const newPage: RecentPage = {
        path: pathname,
        title: getPageTitle(pathname),
        timestamp: Date.now(),
      };

      const updated = [newPage, ...filtered].slice(0, MAX_RECENT_PAGES);

      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage errors
    }
  }, [pathname, isLoaded]);

  // This component renders nothing
  return null;
}
