'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { type RecentPage, STORAGE_KEY, MAX_RECENT_PAGES } from '@/lib/hooks/useRecentPages';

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

// Pages that use custom titles via useTrackPageVisit - skip in generic tracker
const CUSTOM_TITLE_PATTERNS = [
  /^\/groups\/[^/]+$/,      // /groups/:id (but not /groups/:id/settings)
  /^\/events\/[^/]+$/,      // /events/:id
  /^\/wishlists\/[^/]+$/,   // /wishlists/:id
  /^\/account$/,            // /account (profile page)
];

// Helper to check if a path should be excluded
const shouldExcludePath = (path: string): boolean => {
  return EXCLUDED_PATTERNS.some(pattern => path.includes(pattern));
};

// Helper to check if a path uses custom title tracking
const usesCustomTitle = (path: string): boolean => {
  return CUSTOM_TITLE_PATTERNS.some(pattern => pattern.test(path));
};

// Helper to get page title from path
const getPageTitle = (path: string): string => {
  if (path === '/dashboard') return 'Dashboard';
  if (path === '/wishlists') return 'My Wishlists';
  if (path === '/groups') return 'My Groups';
  if (path === '/notifications') return 'Notifications';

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
  // Skip pages that use custom titles (they track themselves via useTrackPageVisit)
  useEffect(() => {
    if (!isLoaded || !pathname || shouldExcludePath(pathname) || usesCustomTitle(pathname)) return;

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
