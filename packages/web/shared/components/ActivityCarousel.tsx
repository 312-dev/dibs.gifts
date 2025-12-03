'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Activity, Hand, MessageSquare, Gift, ChevronRight, Lightbulb, Users } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow } from 'date-fns';
import { Avatar } from '@/shared/ui';
import { cn } from '@/lib/utils/cn';
import { usePageVisibility } from '@/lib/hooks/usePageVisibility';

// Minimum swipe distance (in pixels) to trigger slide change
const SWIPE_THRESHOLD = 50;

type ActivityType = 'dib' | 'comment' | 'item_added' | 'gift_idea' | 'gift_idea_chip_in';

const getPossessive = (name: string) => {
  // If name ends with 's', use s', otherwise use 's
  return name.endsWith('s') ? `${name}'` : `${name}'s`;
};

const getActivityIcon = (type: ActivityType) => {
  switch (type) {
    case 'dib':
      return Hand;
    case 'comment':
      return MessageSquare;
    case 'item_added':
      return Gift;
    case 'gift_idea':
      return Lightbulb;
    case 'gift_idea_chip_in':
      return Users;
    default:
      return Activity;
  }
};


const getActivityColor = (type: ActivityType) => {
  switch (type) {
    case 'dib':
      return 'text-primary';
    case 'comment':
      return 'text-secondary';
    case 'item_added':
      return 'text-accent';
    case 'gift_idea':
      return 'text-warning';
    case 'gift_idea_chip_in':
      return 'text-info';
    default:
      return 'text-base-content';
  }
};

export function ActivityCarousel() {
  const router = useRouter();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const isPageVisible = usePageVisibility();

  // Touch/swipe handling
  const touchStartX = useRef<number | null>(null);
  const touchEndX = useRef<number | null>(null);

  const handleItemClick = useCallback(
    (wishlistId: string, itemId: string) => {
      // Navigate to the wishlist with the item anchor
      // The wishlist page handles scroll and highlight automatically
      router.push(`/wishlists/${wishlistId}#item-${itemId}`);
    },
    [router]
  );

  const { data, isLoading } = trpc.notification.getCrossGroupActivity.useQuery(
    { limit: 8 },
    {
      // Only poll when page is visible to reduce unnecessary API calls
      refetchInterval: isPageVisible ? 60000 : false,
    }
  );

  const activities = data?.activities ?? [];

  const goToNext = useCallback(() => {
    if (activities.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % activities.length);
  }, [activities.length]);

  const goToPrev = useCallback(() => {
    if (activities.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + activities.length) % activities.length);
  }, [activities.length]);

  // Touch handlers for swipe gestures
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchEndX.current = null;
    setIsPaused(true);
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  }, []);

  const handleTouchEnd = useCallback(() => {
    if (touchStartX.current === null || touchEndX.current === null) {
      setIsPaused(false);
      return;
    }

    const diff = touchStartX.current - touchEndX.current;

    if (Math.abs(diff) > SWIPE_THRESHOLD) {
      if (diff > 0) {
        // Swiped left - go to next
        goToNext();
      } else {
        // Swiped right - go to previous
        goToPrev();
      }
    }

    touchStartX.current = null;
    touchEndX.current = null;
    setIsPaused(false);
  }, [goToNext, goToPrev]);

  // Auto-rotate every 8 seconds
  useEffect(() => {
    if (isPaused || activities.length <= 1) return;

    const interval = setInterval(goToNext, 8000);
    return () => clearInterval(interval);
  }, [isPaused, activities.length, goToNext]);

  // Reset index if activities change and current index is out of bounds
  useEffect(() => {
    if (currentIndex >= activities.length && activities.length > 0) {
      setCurrentIndex(0);
    }
  }, [activities.length, currentIndex]);

  // Don't render anything if loading or no activities
  if (isLoading) {
    return (
      <div className="card bg-base-200 shadow-sm border border-base-300 mb-8">
        <div className="card-body p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-base-300">
              <Activity className="h-5 w-5 text-base-content/50" />
            </div>
            <div>
              <h3 className="text-base font-medium text-base-content/70">The latest buzz</h3>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-4">
            <div className="skeleton h-12 w-12 rounded-full shrink-0" />
            <div className="flex-1 space-y-2">
              <div className="skeleton h-5 w-3/4" />
              <div className="skeleton h-4 w-1/2" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="card bg-base-200 shadow-sm border border-base-300 mb-8">
        <div className="card-body p-5">
          <div className="flex items-center gap-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 shrink-0">
              <Activity className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h3 className="text-base font-medium text-base-content">The latest buzz</h3>
              <p className="text-sm text-base-content/60 mt-1">
                It's quiet... too quiet. Invite some friends or join more groups to see what everyone's up to!
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="activity-carousel-section card bg-base-200 shadow-sm border border-base-300 mb-8 overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className="card-body p-5">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Activity className="h-5 w-5 text-primary" />
            </div>
            <h3 className="text-base font-medium text-base-content">The latest buzz</h3>
          </div>

          {/* Navigation dots */}
          {activities.length > 1 && (
            <div className="flex items-center gap-1.5">
              {activities.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentIndex(idx)}
                  className={cn(
                    'h-2 rounded-full transition-all duration-300',
                    idx === currentIndex
                      ? 'w-5 bg-primary'
                      : 'w-2 bg-base-300 hover:bg-base-content/30'
                  )}
                  aria-label={`Go to activity ${idx + 1}`}
                />
              ))}
            </div>
          )}
        </div>

        {/* Activity Content */}
        <div className="relative mt-4 overflow-hidden">
          {/* Navigation arrow - right only */}
          {activities.length > 1 && (
            <button
              onClick={goToNext}
              className="absolute right-0 top-1/2 -translate-y-1/2 btn btn-ghost btn-sm btn-circle z-10"
              aria-label="Next activity"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          )}

          {/* Sliding container for all activities */}
          <div
            className="flex w-full transition-transform duration-500 ease-in-out touch-pan-y"
            style={{ transform: `translateX(-${currentIndex * 100}%)` }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
          >
            {activities.map((activity) => {
              const Icon = getActivityIcon(activity.type as ActivityType);
              const color = getActivityColor(activity.type as ActivityType);

              return (
                <div
                  key={activity.id}
                  className="flex items-center gap-4 w-full min-w-full shrink-0 pr-10"
                  data-activity-type={activity.type}
                >
                  {/* Avatar */}
                  <Avatar
                    src={activity.actor.avatarUrl}
                    alt={activity.actor.displayName || 'User'}
                    fallback={(activity.actor.displayName || 'U').charAt(0).toUpperCase()}
                    size="lg"
                    className="shrink-0"
                  />

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm line-clamp-3">
                      {activity.type === 'gift_idea_chip_in' ? (
                        // Special format: "Help out X with Y for Z in [list name] list"
                        <>
                          <span className="text-base-content/70">Help out</span>
                          {' '}
                          <Link
                            href={`/wishlists/${activity.wishlistId}`}
                            onClick={(e) => {
                              e.preventDefault();
                              router.push(`/wishlists/${activity.wishlistId}`);
                            }}
                            className="font-semibold text-base-content"
                          >
                            {activity.actor.displayName || 'Someone'}
                          </Link>
                          {' '}
                          <span className="text-base-content/70">with</span>
                          {' '}
                          <span className="font-bold text-base-content">
                            {activity.target}
                          </span>
                          {' '}
                          <span className="text-base-content/70">for</span>
                          {' '}
                          <Link
                            href={`/wishlists/${activity.wishlistId}`}
                            onClick={(e) => {
                              e.preventDefault();
                              router.push(`/wishlists/${activity.wishlistId}`);
                            }}
                            className="text-base-content"
                          >
                            {activity.wishlistOwnerName}
                          </Link>
                          {' '}
                          <span className="text-base-content/70">from their</span>
                          {' '}
                          <Link
                            href={`/wishlists/${activity.wishlistId}`}
                            onClick={(e) => {
                              e.preventDefault();
                              router.push(`/wishlists/${activity.wishlistId}`);
                            }}
                            className="text-base-content"
                          >
                            {activity.wishlistName}
                          </Link>
                          {!activity.wishlistName?.toLowerCase().endsWith('list') && ' list'}
                        </>
                      ) : (activity.type === 'gift_idea') ? (
                        // Format: "X is going offlist with Y for Z from their [list name]" or "X suggested Y for Z from their [list name]"
                        <>
                          <Link
                            href={`/wishlists/${activity.wishlistId}#idea-${activity.itemId}`}
                            onClick={(e) => {
                              e.preventDefault();
                              router.push(`/wishlists/${activity.wishlistId}#idea-${activity.itemId}`);
                            }}
                            className="font-semibold text-base-content"
                          >
                            {activity.actor.displayName || 'Someone'}
                          </Link>
                          {' '}
                          <span className="text-base-content/70">
                            {activity.action}
                          </span>
                          {' '}
                          <Link
                            href={`/wishlists/${activity.wishlistId}#idea-${activity.itemId}`}
                            onClick={(e) => {
                              e.preventDefault();
                              router.push(`/wishlists/${activity.wishlistId}#idea-${activity.itemId}`);
                            }}
                            className="font-bold text-base-content"
                          >
                            {activity.target}
                          </Link>
                          {' '}
                          <span className="text-base-content/70">for</span>
                          {' '}
                          <Link
                            href={`/wishlists/${activity.wishlistId}#idea-${activity.itemId}`}
                            onClick={(e) => {
                              e.preventDefault();
                              router.push(`/wishlists/${activity.wishlistId}#idea-${activity.itemId}`);
                            }}
                            className="text-base-content"
                          >
                            {activity.wishlistOwnerName}
                          </Link>
                          {' '}
                          <span className="text-base-content/70">from their</span>
                          {' '}
                          <Link
                            href={`/wishlists/${activity.wishlistId}#idea-${activity.itemId}`}
                            onClick={(e) => {
                              e.preventDefault();
                              router.push(`/wishlists/${activity.wishlistId}#idea-${activity.itemId}`);
                            }}
                            className="text-base-content"
                          >
                            {activity.wishlistName}
                          </Link>
                          {!activity.wishlistName?.toLowerCase().endsWith('list') && ' list'}
                        </>
                      ) : (
                        // Default format for other activity types
                        <>
                          <Link
                            href={`/wishlists/${activity.wishlistId}#item-${activity.itemId}`}
                            onClick={(e) => {
                              e.preventDefault();
                              handleItemClick(activity.wishlistId, activity.itemId);
                            }}
                            className="font-semibold text-base-content"
                          >
                            {activity.actor.displayName || 'Someone'}
                          </Link>
                          {' '}
                          <span className="text-base-content/70">
                            {activity.action}
                          </span>
                          {' '}
                          <Link
                            href={`/wishlists/${activity.wishlistId}#item-${activity.itemId}`}
                            onClick={(e) => {
                              e.preventDefault();
                              handleItemClick(activity.wishlistId, activity.itemId);
                            }}
                            className="font-bold text-base-content"
                          >
                            {activity.type === 'item_added'
                              ? activity.target.replace(' to their wishlist', '')
                              : activity.target}
                          </Link>
                          {activity.type === 'item_added' && activity.wishlistOwnerName && (
                            <>
                              {' '}
                              <span className="text-base-content/70">from their</span>
                              {' '}
                              <Link
                                href={`/wishlists/${activity.wishlistId}#item-${activity.itemId}`}
                                onClick={(e) => {
                                  e.preventDefault();
                                  handleItemClick(activity.wishlistId, activity.itemId);
                                }}
                                className="text-base-content"
                              >
                                {activity.wishlistName}
                              </Link>
                              {!activity.wishlistName?.toLowerCase().endsWith('list') && ' list'}
                            </>
                          )}
                          {activity.type === 'dib' && activity.wishlistOwnerName && (
                            <>
                              {' '}
                              <span className="text-base-content/70">from</span>
                              {' '}
                              <span className="text-base-content/70">
                                {getPossessive(activity.wishlistOwnerName)}{' '}
                                <Link
                                  href={`/wishlists/${activity.wishlistId}#item-${activity.itemId}`}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    handleItemClick(activity.wishlistId, activity.itemId);
                                  }}
                                  className="text-base-content"
                                >
                                  {activity.wishlistName}
                                </Link>
                              </span>
                            </>
                          )}
                          {activity.type === 'comment' && activity.wishlistOwnerName && (
                            <>
                              {' '}
                              <span className="text-base-content/70">in</span>
                              {' '}
                              <span className="text-base-content/70">
                                {getPossessive(activity.wishlistOwnerName)}{' '}
                                <Link
                                  href={`/wishlists/${activity.wishlistId}#item-${activity.itemId}`}
                                  onClick={(e) => {
                                    e.preventDefault();
                                    handleItemClick(activity.wishlistId, activity.itemId);
                                  }}
                                  className="text-base-content"
                                >
                                  {activity.wishlistName}
                                </Link>
                              </span>
                            </>
                          )}
                        </>
                      )}
                    </p>
                    <div className="flex items-center gap-2 mt-1 text-xs text-base-content/60">
                      <Icon className={cn('h-4 w-4', color)} />
                      <Link
                        href={`/groups/${activity.groupId}`}
                        className="truncate hover:text-primary hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {activity.groupName}
                      </Link>
                      <span>·</span>
                      <span className="whitespace-nowrap">
                        {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
