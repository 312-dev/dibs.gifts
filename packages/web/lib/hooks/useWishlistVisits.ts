'use client';

import { useState, useEffect, useCallback } from 'react';

export interface WishlistVisit {
  wishlistId: string;
  lastVisited: number;
}

const STORAGE_KEY = 'wishlist-visits';

/**
 * Hook to track when a user last visited a wishlist.
 * Used to show "new items" indicators on event pages.
 */
export function useWishlistVisits() {
  const [visits, setVisits] = useState<Map<string, number>>(new Map());
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed: WishlistVisit[] = JSON.parse(stored);
        const visitMap = new Map<string, number>();
        for (const visit of parsed) {
          visitMap.set(visit.wishlistId, visit.lastVisited);
        }
        setVisits(visitMap);
      }
    } catch {
      // Ignore parse errors
    }
    setIsLoaded(true);
  }, []);

  // Record a visit to a wishlist
  const recordVisit = useCallback((wishlistId: string) => {
    const now = Date.now();
    setVisits((prev) => {
      const updated = new Map(prev);
      updated.set(wishlistId, now);

      // Persist to localStorage
      try {
        const visitArray: WishlistVisit[] = Array.from(updated.entries()).map(
          ([id, timestamp]) => ({ wishlistId: id, lastVisited: timestamp })
        );
        localStorage.setItem(STORAGE_KEY, JSON.stringify(visitArray));
      } catch {
        // Ignore storage errors
      }

      return updated;
    });
  }, []);

  // Get the last visited timestamp for a wishlist
  const getLastVisited = useCallback(
    (wishlistId: string): number | null => {
      return visits.get(wishlistId) ?? null;
    },
    [visits]
  );

  // Check if a wishlist has new items since last visit
  const hasNewItemsSince = useCallback(
    (wishlistId: string, lastItemDate: Date | null): boolean => {
      if (!lastItemDate) return false;
      const lastVisited = visits.get(wishlistId);
      // If never visited, show as new
      if (!lastVisited) return true;
      return lastItemDate.getTime() > lastVisited;
    },
    [visits]
  );

  return {
    isLoaded,
    recordVisit,
    getLastVisited,
    hasNewItemsSince,
  };
}
