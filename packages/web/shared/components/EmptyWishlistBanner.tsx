'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { X, Gift, Calendar } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow } from 'date-fns';

const BANNER_DISMISSED_KEY = 'empty-wishlist-banner-dismissed';

interface DismissedState {
  dismissedWishlistIds: string[];
}

export function EmptyWishlistBanner() {
  const pathname = usePathname();
  const [isInitialized, setIsInitialized] = useState(false);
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
        setDismissedIds(parsed.dismissedWishlistIds || []);
      } catch {
        localStorage.removeItem(BANNER_DISMISSED_KEY);
      }
    }
    setIsInitialized(true);
  }, []);

  const handleDismiss = () => {
    if (!visibleWishlists.length) return;

    // Add currently visible wishlist IDs to the dismissed list
    const newDismissedIds = [...new Set([...dismissedIds, ...visibleWishlists.map(w => w.id)])];
    const dismissedState: DismissedState = {
      dismissedWishlistIds: newDismissedIds,
    };
    localStorage.setItem(BANNER_DISMISSED_KEY, JSON.stringify(dismissedState));
    setDismissedIds(newDismissedIds);

    setIsAnimating(true);
    // Reset animation state after it completes (for when new wishlists appear)
    setTimeout(() => setIsAnimating(false), 300);
  };

  // Filter out wishlists that were already dismissed
  const visibleWishlists = emptyWishlists?.filter(w => !dismissedIds.includes(w.id)) || [];

  // Check if we're currently on one of the empty wishlist pages
  const isOnEmptyWishlistPage = visibleWishlists.some(w => pathname === `/wishlists/${w.id}`);

  // Don't show banner if not initialized, loading, no visible wishlists, or on the wishlist page itself
  if (!isInitialized || isLoading || visibleWishlists.length === 0 || isOnEmptyWishlistPage) {
    return null;
  }

  const firstWishlist = visibleWishlists[0];
  const hasMultiple = visibleWishlists.length > 1;
  const bannerHref = hasMultiple ? '/wishlists' : `/wishlists/${firstWishlist.id}`;
  const daysUntil = firstWishlist.eventDate
    ? formatDistanceToNow(new Date(firstWishlist.eventDate), { addSuffix: false })
    : null;

  // Build comma-separated list of wishlist names with "and" before the last one
  const wishlistNames = visibleWishlists.map((w, index) => {
    const isLast = index === visibleWishlists.length - 1;
    const isSecondToLast = index === visibleWishlists.length - 2;
    return (
      <span key={w.id}>
        <span className="font-bold">{w.eventName}</span>
        {!isLast && (isSecondToLast ? ' and ' : ', ')}
      </span>
    );
  });

  const bannerContent = (
    <>
      <div className="flex-shrink-0 h-9 w-9 rounded-full bg-warning/20 flex items-center justify-center">
        <Gift className="h-4 w-4 text-warning" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-base-content">
          {hasMultiple ? (
            <>
              Your wishlists for {wishlistNames} are empty!
            </>
          ) : (
            <>
              Your wishlist for{' '}
              <span className="font-bold">{firstWishlist.eventName}</span>
              {' '}is empty!
            </>
          )}
        </p>
        <p className="text-xs text-base-content/60 flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          {daysUntil && `${daysUntil} away`}
          {' - '}
          <span className="text-primary font-medium">
            Start adding items
          </span>
        </p>
      </div>
    </>
  );

  return (
    <div
      className={`bg-warning/10 border-b border-warning/20 transition-all duration-300 ${
        isAnimating ? 'opacity-0 -translate-y-full' : 'opacity-100 translate-y-0'
      }`}
    >
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between gap-4 py-3">
          <Link
            href={bannerHref}
            className="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80 transition-opacity"
          >
            {bannerContent}
          </Link>
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              handleDismiss();
            }}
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
