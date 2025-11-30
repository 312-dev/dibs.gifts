'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { Card, CardHeader, CardContent, CardFooter, Button, Avatar } from '@/shared/ui';
import { Hand, X, ChevronLeft, ChevronRight, Users, Infinity, ChevronRight as ChevronRightIcon } from 'lucide-react';
import { formatRelativeTime } from '@/shared/lib/date-utils';
import { JoinGroupDibDialog } from '@/shared/components/GroupDibDialog';

const STORAGE_KEY = 'group-dib-cta-dismissed';
const AUTO_ROTATE_INTERVAL = 10000; // 10 seconds
const REFETCH_INTERVAL = 60000; // 60 seconds
const SWIPE_THRESHOLD = 50; // pixels

interface DismissedGroupDibs {
  dismissedGroupDibIds: string[];
}

function getDismissedGroupDibs(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const parsed = JSON.parse(stored) as DismissedGroupDibs;
      return parsed.dismissedGroupDibIds || [];
    }
  } catch {
    // Ignore parse errors
  }
  return [];
}

function saveDismissedGroupDib(groupDibId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const dismissed = getDismissedGroupDibs();
    if (!dismissed.includes(groupDibId)) {
      dismissed.push(groupDibId);
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ dismissedGroupDibIds: dismissed }));
    }
  } catch {
    // Ignore storage errors
  }
}

interface GroupDibsCarouselProps {
  onHasContent?: (hasContent: boolean) => void;
}

export function GroupDibsCarousel({ onHasContent }: GroupDibsCarouselProps = {}) {
  const utils = trpc.useUtils();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isPageVisible, setIsPageVisible] = useState(true);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [dismissingId, setDismissingId] = useState<string | null>(null);
  const [joinDialogOpen, setJoinDialogOpen] = useState(false);
  const [selectedGroupDib, setSelectedGroupDib] = useState<typeof groupDibs[0] | null>(null);

  const touchStartX = useRef<number>(0);
  const touchEndX = useRef<number>(0);
  const dismissTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (dismissTimeoutRef.current) {
        clearTimeout(dismissTimeoutRef.current);
      }
    };
  }, []);

  // Fetch eligible group dibs
  const { data, isLoading } = trpc.dib.getEligibleGroupDibs.useQuery(
    { limit: 10 },
    {
      refetchInterval: isPageVisible ? REFETCH_INTERVAL : false,
      refetchOnWindowFocus: true,
    }
  );

  // Load dismissed IDs on mount
  useEffect(() => {
    setDismissedIds(getDismissedGroupDibs());
  }, []);

  // Filter out dismissed group dibs
  const groupDibs = data?.groupDibs.filter((gd) => !dismissedIds.includes(gd.groupDibId)) || [];

  // Notify parent about content availability
  // Only notify when we're done loading - don't report "no content" while still fetching
  useEffect(() => {
    if (onHasContent && !isLoading) {
      onHasContent(groupDibs.length > 0);
    }
  }, [groupDibs.length, onHasContent, isLoading]);

  // Track page visibility for auto-rotation
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsPageVisible(!document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // Auto-rotation logic
  useEffect(() => {
    if (groupDibs.length <= 1 || isPaused || !isPageVisible) return;

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % groupDibs.length);
    }, AUTO_ROTATE_INTERVAL);

    return () => clearInterval(interval);
  }, [groupDibs.length, isPaused, isPageVisible]);

  // Reset index if data changes
  useEffect(() => {
    if (currentIndex >= groupDibs.length && groupDibs.length > 0) {
      setCurrentIndex(0);
    }
  }, [groupDibs.length, currentIndex]);

  const goToPrevious = useCallback(() => {
    setCurrentIndex((prev) => (prev === 0 ? groupDibs.length - 1 : prev - 1));
  }, [groupDibs.length]);

  const goToNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % groupDibs.length);
  }, [groupDibs.length]);

  const goToSlide = useCallback((index: number) => {
    setCurrentIndex(index);
  }, []);

  const handleDismiss = useCallback((groupDibId: string) => {
    setDismissingId(groupDibId);

    // Clear any existing timeout
    if (dismissTimeoutRef.current) {
      clearTimeout(dismissTimeoutRef.current);
    }

    // Animate out
    dismissTimeoutRef.current = setTimeout(() => {
      saveDismissedGroupDib(groupDibId);
      setDismissedIds((prev) => [...prev, groupDibId]);
      setDismissingId(null);

      // Adjust current index if needed
      if (currentIndex >= groupDibs.length - 1 && currentIndex > 0) {
        setCurrentIndex((prev) => prev - 1);
      }
    }, 300); // Match animation duration
  }, [currentIndex, groupDibs.length]);

  const handleOpenJoinDialog = useCallback((groupDib: typeof groupDibs[0]) => {
    setSelectedGroupDib(groupDib);
    setJoinDialogOpen(true);
  }, []);

  const handleJoinSuccess = useCallback(() => {
    // Invalidate relevant queries
    utils.dib.getEligibleGroupDibs.invalidate();
    utils.dib.getMyDibs.invalidate();
    utils.dib.getActiveDibsCount.invalidate();

    // Dismiss the banner for this group dib
    if (selectedGroupDib) {
      handleDismiss(selectedGroupDib.groupDibId);
    }

    setJoinDialogOpen(false);
    setSelectedGroupDib(null);
  }, [selectedGroupDib, handleDismiss, utils]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  }, []);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  }, []);

  const handleTouchEnd = useCallback(() => {
    const diff = touchStartX.current - touchEndX.current;

    if (Math.abs(diff) > SWIPE_THRESHOLD) {
      if (diff > 0) {
        goToNext();
      } else {
        goToPrevious();
      }
    }

    touchStartX.current = 0;
    touchEndX.current = 0;
  }, [goToNext, goToPrevious]);

  // If no group dibs after filtering, hide the section completely
  if (isLoading || groupDibs.length === 0) {
    return null;
  }

  return (
    <div
      className="group-dibs-carousel relative"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Navigation Dots */}
      {groupDibs.length > 1 && (
        <div className="flex items-center justify-center gap-2 mb-3">
          {groupDibs.map((_, index) => (
            <button
              key={index}
              onClick={() => goToSlide(index)}
              className={`h-2 rounded-full transition-all duration-300 ${
                index === currentIndex
                  ? 'w-5 bg-primary'
                  : 'w-2 bg-base-300 hover:bg-base-content/30'
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}

      {/* Carousel Container */}
      <div className="relative overflow-hidden">
        <div
          className="flex transition-transform duration-500 ease-in-out"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {groupDibs.map((groupDib) => (
            <div
              key={groupDib.groupDibId}
              className={`w-full shrink-0 transition-opacity duration-300 ${
                dismissingId === groupDib.groupDibId ? 'opacity-0' : 'opacity-100'
              }`}
            >
              <Card className="bg-base-200 shadow-sm border border-base-300 hover:shadow-md transition-all relative">
                {/* Close button - Top Right */}
                <button
                  onClick={() => handleDismiss(groupDib.groupDibId)}
                  className="absolute top-3 right-3 btn btn-circle btn-ghost btn-sm z-10"
                  aria-label="Dismiss"
                >
                  <X className="h-4 w-4" />
                </button>

                <CardHeader className="pb-6">
                  {/* Card Title */}
                  <div className="flex items-center gap-3 mb-4">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary/20 shrink-0">
                      <Users className="h-5 w-5 text-secondary" />
                    </div>
                    <h3 className="text-base font-medium text-base-content/70">
                      {groupDib.initiatorDisplayName} started a group dib on {groupDib.wishlistOwnerDisplayName}'s{' '}
                      <Link
                        href={`/wishlists/${groupDib.wishlistId}`}
                        className="hover:text-primary transition-colors"
                      >
                        wishlist
                      </Link>
                    </h3>
                  </div>

                  {/* Header with Item Picture and Event/Group Info */}
                  <div className="flex flex-col sm:flex-row gap-4 items-start">
                    {/* Item Thumbnail - Desktop only */}
                    {groupDib.itemThumbnailUrl && (
                      <img
                        src={groupDib.itemThumbnailUrl}
                        alt={groupDib.itemName}
                        className="hidden sm:block w-24 h-24 object-cover rounded-lg shrink-0"
                      />
                    )}

                    {/* Event and Group Info */}
                    <div className="flex-1 min-w-0 w-full sm:w-auto">
                      {/* Group Name with Avatar and Wishlist */}
                      <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                        <Avatar
                          src={groupDib.groupAvatar || undefined}
                          alt={groupDib.groupName}
                          fallback={groupDib.groupName.charAt(0).toUpperCase()}
                          size="xs"
                          className="shrink-0"
                        />
                        <Link
                          href={`/groups/${groupDib.groupId}`}
                          className="text-xs font-semibold text-base-content/70 hover:text-primary transition-colors"
                        >
                          {groupDib.groupName}
                        </Link>
                        <ChevronRightIcon className="h-3 w-3 text-base-content/40 shrink-0" />
                        <Link
                          href={`/wishlists/${groupDib.wishlistId}`}
                          className="text-xs font-semibold text-base-content/70 hover:text-primary transition-colors"
                        >
                          🎁 {groupDib.wishlistName}
                        </Link>
                      </div>

                      {/* Item Name */}
                      <h2 className="text-lg font-bold font-heading text-base-content mb-1">
                        {groupDib.itemName}
                      </h2>

                      {/* Price Info Below Title */}
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3 text-sm mb-3 sm:mb-0">
                        <div className="flex items-center gap-1">
                          <span className="text-base-content/60 text-xs sm:text-sm">Your Share:</span>
                          <span className="font-bold text-primary">
                            {groupDib.estimatedShare ? `$${groupDib.estimatedShare.toFixed(2)}` : 'TBD'}
                          </span>
                        </div>
                        <span className="text-base-content/40 hidden sm:inline">•</span>
                        <div className="flex items-center gap-1">
                          <span className="text-base-content/60 text-xs sm:text-sm">Total Price:</span>
                          <span className="font-bold">
                            {groupDib.itemPrice ? `$${groupDib.itemPrice.toFixed(2)}` : 'Unpriced'}
                          </span>
                        </div>
                      </div>

                      {/* Join Group Dib Button - Mobile only (full width, below content) */}
                      <button
                        onClick={() => handleOpenJoinDialog(groupDib)}
                        className="sm:hidden w-full rounded bg-secondary pl-6 pr-10 py-2.5 flex items-center justify-between transition-all hover:bg-secondary/90 relative overflow-hidden"
                      >
                        {/* Corner ribbon */}
                        <div className="absolute top-0 right-0 h-12 w-12 pointer-events-none">
                          <div className="absolute transform rotate-45 bg-accent text-accent-content text-center font-bold py-0.5 right-[-26px] top-1.5 w-20 text-[10px] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.4)]">
                            join
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="h-5 w-5 text-secondary-content" />
                          <span className="text-sm font-semibold text-secondary-content">join group dib</span>
                        </div>
                        <span className="text-xs text-secondary-content/70 flex items-center gap-0.5">
                          {groupDib.participantCount} / <Infinity className="h-3.5 w-3.5 inline" />
                        </span>
                      </button>
                    </div>

                    {/* Join Group Dib Button - Desktop only */}
                    <div className="hidden sm:block shrink-0 self-start">
                      <button
                        onClick={() => handleOpenJoinDialog(groupDib)}
                        className="rounded bg-secondary px-6 py-3 flex flex-col items-center justify-center gap-1 transition-all hover:bg-secondary/90 hover:scale-105 relative overflow-hidden min-w-28"
                      >
                        {/* Corner ribbon */}
                        <div className="absolute top-0 right-0 h-14 w-14 pointer-events-none">
                          <div className="absolute transform rotate-45 bg-accent text-accent-content text-center font-bold py-0.5 right-[-30px] top-2 w-24 text-xs shadow-[0_4px_6px_-1px_rgba(0,0,0,0.4)]">
                            join
                          </div>
                        </div>
                        <Users className="h-6 w-6 text-secondary-content" />
                        <span className="text-sm font-semibold text-secondary-content">group dib</span>
                        <span className="text-xs text-secondary-content/70 flex items-center gap-0.5">
                          {groupDib.participantCount} / <Infinity className="h-3.5 w-3.5 inline" />
                        </span>
                      </button>
                    </div>
                  </div>
                </CardHeader>
              </Card>
            </div>
          ))}
        </div>

        {/* Navigation Buttons (only show if more than 1 item) */}
        {groupDibs.length > 1 && (
          <>
            <button
              onClick={goToPrevious}
              className="btn btn-circle btn-sm btn-ghost absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Previous group dib"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              onClick={goToNext}
              className="btn btn-circle btn-sm btn-ghost absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
              aria-label="Next group dib"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Join Group Dib Dialog */}
      {selectedGroupDib && (
        <JoinGroupDibDialog
          isOpen={joinDialogOpen}
          onClose={() => {
            setJoinDialogOpen(false);
            setSelectedGroupDib(null);
          }}
          itemId={selectedGroupDib.itemId}
          itemName={selectedGroupDib.itemName}
          shareAmount={selectedGroupDib.estimatedShare}
          itemPrice={selectedGroupDib.itemPrice}
          othersTotal={
            selectedGroupDib.itemPrice && selectedGroupDib.estimatedShare
              ? selectedGroupDib.itemPrice - selectedGroupDib.estimatedShare
              : 0
          }
          currentParticipants={selectedGroupDib.participantCount}
          onSuccess={handleJoinSuccess}
        />
      )}
    </div>
  );
}
