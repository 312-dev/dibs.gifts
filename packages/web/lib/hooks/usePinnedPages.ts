'use client';

import { useCallback } from 'react';
import { usePathname } from 'next/navigation';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';

export interface PinnedPage {
  path: string;
  title: string;
  timestamp: number;
}

export const MAX_PINNED_PAGES = 4;

/**
 * Hook to manage pinned pages in the database via tRPC.
 * Provides functions to pin/unpin pages and check pin status.
 */
export function usePinnedPages() {
  const pathname = usePathname();
  const utils = trpc.useUtils();

  // Query for pinned pages
  const { data: pinsData, isLoading } = trpc.pin.list.useQuery(undefined, {
    staleTime: 30000, // 30 seconds
  });

  // Transform to legacy format for compatibility
  const pinnedPages: PinnedPage[] = (pinsData ?? []).map((pin) => ({
    path: pin.path,
    title: pin.title,
    timestamp: new Date(pin.createdAt).getTime(),
  }));

  // Pin mutation
  const pinMutation = trpc.pin.pin.useMutation({
    onSuccess: () => {
      utils.pin.list.invalidate();
      notifications.success('Pinned to dashboard');
    },
    onError: (error) => {
      if (error.message.includes('Maximum')) {
        notifications.warning('Maximum pins reached', `Unpin a page to pin another (max ${MAX_PINNED_PAGES})`);
      } else {
        notifications.error('Failed to pin page');
      }
    },
  });

  // Unpin mutation
  const unpinMutation = trpc.pin.unpin.useMutation({
    onSuccess: () => {
      utils.pin.list.invalidate();
    },
    onError: () => {
      notifications.error('Failed to unpin page');
    },
  });

  // Reorder mutation
  const reorderMutation = trpc.pin.reorder.useMutation({
    onSuccess: () => {
      utils.pin.list.invalidate();
    },
    onError: () => {
      notifications.error('Failed to reorder pins');
    },
  });

  // Pin a page
  const pinPage = useCallback(
    (path: string, title: string) => {
      if (pinnedPages.length >= MAX_PINNED_PAGES) {
        notifications.warning('Maximum pins reached', `Unpin a page to pin another (max ${MAX_PINNED_PAGES})`);
        return;
      }

      if (pinnedPages.some((p) => p.path === path)) {
        return; // Already pinned
      }

      pinMutation.mutate({ path, title });
    },
    [pinnedPages, pinMutation]
  );

  // Unpin a page
  const unpinPage = useCallback(
    (path: string) => {
      unpinMutation.mutate({ path });
    },
    [unpinMutation]
  );

  // Reorder pinned pages
  const reorderPins = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (
        fromIndex < 0 ||
        fromIndex >= pinnedPages.length ||
        toIndex < 0 ||
        toIndex >= pinnedPages.length
      ) {
        return;
      }
      reorderMutation.mutate({ fromIndex, toIndex });
    },
    [pinnedPages.length, reorderMutation]
  );

  // Toggle pin status
  const togglePin = useCallback(
    (path: string, title: string) => {
      const isPinnedPath = pinnedPages.some((p) => p.path === path);
      if (isPinnedPath) {
        unpinPage(path);
      } else {
        pinPage(path, title);
      }
    },
    [pinnedPages, pinPage, unpinPage]
  );

  // Check if a path is pinned
  const isPinned = useCallback(
    (path: string) => {
      return pinnedPages.some((p) => p.path === path);
    },
    [pinnedPages]
  );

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
    isLoaded: !isLoading,
    canPinMore: pinnedPages.length < MAX_PINNED_PAGES,
  };
}

/**
 * Get pinned paths - now returns empty array since we can't access tRPC outside of components.
 * The useRecentPages hook should use a different approach if it needs this data.
 * @deprecated This function is no longer useful with database-backed pins
 */
export function getPinnedPaths(): string[] {
  return [];
}
