'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Activity, Hand, MessageSquare, Gift, ChevronLeft, ChevronRight } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow } from 'date-fns';
import { Avatar } from '@/shared/ui';
import { cn } from '@/lib/utils/cn';

type ActivityType = 'dib' | 'comment' | 'item_added';

const getActivityIcon = (type: ActivityType) => {
  switch (type) {
    case 'dib':
      return Hand;
    case 'comment':
      return MessageSquare;
    case 'item_added':
      return Gift;
    default:
      return Activity;
  }
};

const getActionVerb = (type: ActivityType, action: string) => {
  switch (type) {
    case 'dib':
      return 'snagged';
    case 'comment':
      return 'chatted about';
    case 'item_added':
      return 'is wishing for';
    default:
      return action;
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
    default:
      return 'text-base-content';
  }
};

export function ActivityCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const { data, isLoading } = trpc.notification.getCrossGroupActivity.useQuery(
    { limit: 5 },
    {
      refetchInterval: 60000, // Refetch every minute
    }
  );

  const activities = data?.activities ?? [];

  const goToNext = useCallback(() => {
    if (activities.length === 0) return;
    setCurrentIndex((prev) => (prev + 1) % activities.length);
  }, [activities.length]);

  const goToPrevious = useCallback(() => {
    if (activities.length === 0) return;
    setCurrentIndex((prev) => (prev - 1 + activities.length) % activities.length);
  }, [activities.length]);

  // Auto-rotate every 5 seconds
  useEffect(() => {
    if (isPaused || activities.length <= 1) return;

    const interval = setInterval(goToNext, 5000);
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
      <div className="card bg-base-100 shadow-sm border border-base-300 mb-8">
        <div className="card-body p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-base-200">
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
      <div className="card bg-base-100 shadow-sm border border-base-300 mb-8">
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

  const currentActivity = activities[currentIndex];
  const ActivityIcon = getActivityIcon(currentActivity.type as ActivityType);
  const iconColor = getActivityColor(currentActivity.type as ActivityType);

  return (
    <div
      className="card bg-base-100 shadow-sm border border-base-300 mb-8 overflow-hidden"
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
        <div className="relative mt-4">
          {/* Navigation arrows */}
          {activities.length > 1 && (
            <>
              <button
                onClick={goToPrevious}
                className="absolute -left-2 top-1/2 -translate-y-1/2 btn btn-ghost btn-sm btn-circle opacity-0 group-hover:opacity-100 hover:opacity-100 focus:opacity-100 transition-opacity z-10"
                aria-label="Previous activity"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                onClick={goToNext}
                className="absolute -right-2 top-1/2 -translate-y-1/2 btn btn-ghost btn-sm btn-circle opacity-0 group-hover:opacity-100 hover:opacity-100 focus:opacity-100 transition-opacity z-10"
                aria-label="Next activity"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          {/* Activity card with transition */}
          <div
            key={currentActivity.id}
            className="flex items-center gap-4 animate-in fade-in slide-in-from-right-2 duration-300"
          >
            {/* Avatar */}
            <Avatar
              src={currentActivity.actor.avatarUrl}
              alt={currentActivity.actor.displayName || 'User'}
              fallback={(currentActivity.actor.displayName || 'U').charAt(0).toUpperCase()}
              size="lg"
              className="shrink-0"
            />

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-semibold text-base-content text-base">
                  {currentActivity.actor.displayName || 'Someone'}
                </span>
                <span className="text-base-content/70 text-base">
                  {getActionVerb(currentActivity.type as ActivityType, currentActivity.action)}
                </span>
                <span className="font-medium text-base-content text-base truncate">
                  {currentActivity.type === 'item_added'
                    ? currentActivity.target.replace(' to their wishlist', '')
                    : currentActivity.target}
                </span>
                {currentActivity.type === 'comment' && currentActivity.wishlistOwnerName && currentActivity.wishlistId && (
                  <>
                    <span className="text-base-content/70 text-base">on</span>
                    <Link
                      href={`/wishlists/${currentActivity.wishlistId}`}
                      className="text-primary hover:underline text-base"
                    >
                      {currentActivity.wishlistOwnerName}&apos;s wishlist
                    </Link>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1 text-sm text-base-content/60">
                <ActivityIcon className={cn('h-4 w-4', iconColor)} />
                <span className="truncate">{currentActivity.groupName}</span>
                <span>·</span>
                <span className="whitespace-nowrap">
                  {formatDistanceToNow(new Date(currentActivity.createdAt), { addSuffix: true })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
