'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { X, Gift, Calendar } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow } from 'date-fns';

const BANNER_DISMISSED_KEY = 'empty-wishlist-banner-dismissed';

interface DismissedState {
  dismissedAt: string;
  dismissedWishlistIds: string[];
}

export function EmptyWishlistBanner() {
  const [isDismissed, setIsDismissed] = useState(true); // Start hidden to prevent flash
  const [isAnimating, setIsAnimating] = useState(false);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);

  const { data: emptyWishlists, isLoading } = trpc.wishlist.getEmptyUpcoming.useQuery(
    undefined,
    { refetchInterval: 5 * 60 * 1000 } // Refetch every 5 minutes
  );

  useEffect(() => {
    // Check localStorage for dismissed state
    const stored = localStorage.getItem(BANNER_DISMISSED_KEY);
    if (stored) {
      try {
        const parsed: DismissedState = JSON.parse(stored);
        const dismissedAt = new Date(parsed.dismissedAt);
        const now = new Date();
        // Reset dismissed state after 24 hours
        const hoursSinceDismissed = (now.getTime() - dismissedAt.getTime()) / (1000 * 60 * 60);
        if (hoursSinceDismissed < 24) {
          setDismissedIds(parsed.dismissedWishlistIds || []);
        } else {
          localStorage.removeItem(BANNER_DISMISSED_KEY);
        }
      } catch {
        localStorage.removeItem(BANNER_DISMISSED_KEY);
      }
    }
    setIsDismissed(false);
  }, []);

  const handleDismiss = () => {
    if (!emptyWishlists) return;

    const wishlistIds = emptyWishlists.map(w => w.id);
    const dismissedState: DismissedState = {
      dismissedAt: new Date().toISOString(),
      dismissedWishlistIds: wishlistIds,
    };
    localStorage.setItem(BANNER_DISMISSED_KEY, JSON.stringify(dismissedState));

    setIsAnimating(true);
    setTimeout(() => setIsDismissed(true), 300);
  };

  // Filter out wishlists that were already dismissed
  const visibleWishlists = emptyWishlists?.filter(w => !dismissedIds.includes(w.id)) || [];

  // Don't show banner if loading, dismissed, or no empty wishlists
  if (isLoading || isDismissed || visibleWishlists.length === 0) {
    return null;
  }

  const firstWishlist = visibleWishlists[0];
  const daysUntil = firstWishlist.eventDate
    ? formatDistanceToNow(new Date(firstWishlist.eventDate), { addSuffix: false })
    : null;

  return (
    <div
      className={`bg-warning/10 border-b border-warning/20 transition-all duration-300 ${
        isAnimating ? 'opacity-0 -translate-y-full' : 'opacity-100 translate-y-0'
      }`}
    >
      <div className="w-full px-4 md:container md:mx-auto">
        <div className="flex items-center justify-between gap-4 py-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="flex-shrink-0 h-9 w-9 rounded-full bg-warning/20 flex items-center justify-center">
              <Gift className="h-4 w-4 text-warning" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-base-content">
                {visibleWishlists.length === 1 ? (
                  <>
                    Your wishlist for{' '}
                    <span className="font-semibold">{firstWishlist.eventName}</span>
                    {' '}is empty
                  </>
                ) : (
                  <>
                    You have{' '}
                    <span className="font-semibold">{visibleWishlists.length} empty wishlists</span>
                    {' '}for upcoming events
                  </>
                )}
              </p>
              <p className="text-xs text-base-content/60 flex items-center gap-1">
                <Calendar className="h-3 w-3" />
                {daysUntil && `${daysUntil} away`}
                {' - '}
                <Link
                  href={`/wishlists/${firstWishlist.id}`}
                  className="link link-primary"
                >
                  Start adding items
                </Link>
              </p>
            </div>
          </div>
          <button
            onClick={handleDismiss}
            className="btn btn-ghost btn-sm btn-circle flex-shrink-0"
            aria-label="Dismiss banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
