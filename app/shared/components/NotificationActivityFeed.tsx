'use client';

import React, { useEffect, useRef, useCallback, useState } from 'react';
import { ActivityItem } from './ActivityItem';
import type { ActivityItemData } from './ActivityFeed';
import { trpc } from '@/lib/trpc/client';
import { Bell, ChevronDown } from 'lucide-react';

interface NotificationActivityFeedProps {
  activities: ActivityItemData[];
  /** Called when user navigates via a notification link */
  onNavigate?: () => void;
  /** Called when all visible notifications have been marked as read */
  onAllVisibleRead?: () => void;
  /** Total count of unread notifications (including beyond visible list) */
  totalUnreadCount?: number;
  /** Whether the menu is currently open - used to trigger mark as read on close */
  isMenuOpen?: boolean;
}

export function NotificationActivityFeed({
  activities,
  onNavigate,
  onAllVisibleRead,
  totalUnreadCount = 0,
  isMenuOpen = true,
}: NotificationActivityFeedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const markedAsReadRef = useRef<Set<string>>(new Set());
  // Track which notifications have been viewed (visible for enough time)
  const viewedNotificationsRef = useRef<Set<string>>(new Set());
  // Track locally which notifications are visually marked as read (before server sync)
  const [visuallyReadIds, setVisuallyReadIds] = useState<Set<string>>(new Set());
  // Track scroll indicator state
  const [showScrollIndicator, setShowScrollIndicator] = useState(false);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const idleTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const hasSeenUnreadRef = useRef(false);

  // Track read notifications in session storage to persist across widget open/close
  const getSessionReadIds = useCallback(() => {
    if (typeof window === 'undefined') return new Set<string>();
    try {
      const stored = sessionStorage.getItem('notification-session-reads');
      return stored ? new Set<string>(JSON.parse(stored)) : new Set<string>();
    } catch {
      return new Set<string>();
    }
  }, []);

  const addToSessionReadIds = useCallback((id: string) => {
    if (typeof window === 'undefined') return;
    try {
      const current = getSessionReadIds();
      current.add(id);
      sessionStorage.setItem('notification-session-reads', JSON.stringify([...current]));
    } catch {
      // Ignore storage errors
    }
  }, [getSessionReadIds]);

  const utils = trpc.useUtils();
  const markAsReadMutation = trpc.notification.markAsRead.useMutation({
    onSuccess: () => {
      // Invalidate queries to refresh counts
      utils.notification.getUnreadCount.invalidate();
      utils.notification.list.invalidate();
      utils.user.getNavigationData.invalidate();
    },
  });

  // Check if all unread notifications are now read (visually or actually)
  const checkAllRead = useCallback(() => {
    // Count unread notifications in the visible list that aren't visually marked as read
    const visibleUnread = activities.filter(a => !a.isRead && !visuallyReadIds.has(a.id));
    // Total unread count beyond the visible list
    const unreadBeyondList = Math.max(0, totalUnreadCount - activities.filter(a => !a.isRead).length);

    if (visibleUnread.length === 0 && unreadBeyondList === 0) {
      onAllVisibleRead?.();
    }
  }, [activities, visuallyReadIds, totalUnreadCount, onAllVisibleRead]);

  const markNotificationAsRead = useCallback((id: string) => {
    // Prevent duplicate marking
    if (markedAsReadRef.current.has(id)) return;

    // Find the activity and check if it's already read
    const activity = activities.find(a => a.id === id);
    if (activity?.isRead) return;

    markedAsReadRef.current.add(id);

    // Mark as visually read immediately for smooth UX
    setVisuallyReadIds(prev => new Set(prev).add(id));

    // Add to session storage so it persists across widget open/close
    addToSessionReadIds(id);

    // Then send to server
    markAsReadMutation.mutate({ id });
  }, [activities, markAsReadMutation, addToSessionReadIds]);

  // Check if all are read whenever visuallyReadIds changes
  useEffect(() => {
    checkAllRead();
  }, [checkAllRead]);

  useEffect(() => {
    // Clean up previous observer
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    // Create intersection observer to track which notifications have been viewed
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.8) {
            const notificationId = entry.target.getAttribute('data-notification-id');
            if (notificationId) {
              // Add small delay so user actually sees the notification, then mark as viewed
              setTimeout(() => {
                viewedNotificationsRef.current.add(notificationId);
              }, 500);
            }
          }
        });
      },
      {
        root: containerRef.current?.parentElement,
        threshold: 0.8, // 80% visible
      }
    );

    // Observe all notification items
    const items = containerRef.current?.querySelectorAll('[data-notification-id]');
    items?.forEach((item) => {
      observerRef.current?.observe(item);
    });

    return () => {
      observerRef.current?.disconnect();
    };
  }, [activities]);

  // Mark viewed notifications as read when menu closes
  useEffect(() => {
    // When menu closes (transitions from open to closed), mark all viewed notifications as read
    if (!isMenuOpen && viewedNotificationsRef.current.size > 0) {
      viewedNotificationsRef.current.forEach((notificationId) => {
        markNotificationAsRead(notificationId);
      });
      // Clear the viewed set after marking as read
      viewedNotificationsRef.current.clear();

      // After marking as read, check if all are now read to trigger badge update
      // Use setTimeout to ensure state updates have propagated
      setTimeout(() => {
        checkAllRead();
      }, 100);
    }
  }, [isMenuOpen, markNotificationAsRead, checkAllRead]);

  // Reset visually read IDs when activities change (e.g., when data refetches)
  useEffect(() => {
    // Clear IDs that are now actually marked as read on the server
    setVisuallyReadIds(prev => {
      const newSet = new Set<string>();
      prev.forEach(id => {
        const activity = activities.find(a => a.id === id);
        // Only keep IDs that are still in the list and not yet marked as read on server
        if (activity && !activity.isRead) {
          newSet.add(id);
        }
      });
      return newSet;
    });
  }, [activities]);

  // Check if at least one unread notification is fully in viewport
  const hasUnreadInViewport = useCallback(() => {
    const container = containerRef.current?.parentElement;
    if (!container) return false;

    const containerRect = container.getBoundingClientRect();
    const unreadElements = containerRef.current?.querySelectorAll('[data-notification-id]');

    if (!unreadElements || unreadElements.length === 0) return false;

    for (const element of Array.from(unreadElements)) {
      const rect = element.getBoundingClientRect();
      // Check if element is fully visible in viewport
      const fullyVisible = rect.top >= containerRect.top &&
                          rect.bottom <= containerRect.bottom;
      if (fullyVisible) return true;
    }
    return false;
  }, []);

  // Check if there's more content to scroll to
  const checkScrollable = useCallback((immediate = false) => {
    const container = containerRef.current?.parentElement;
    if (!container) return;

    const hasOverflow = container.scrollHeight > container.clientHeight;
    const isAtBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 10;
    const unreadVisible = hasUnreadInViewport();

    // If user is currently viewing an unread notification, hide the arrow
    if (unreadVisible) {
      hasSeenUnreadRef.current = true;
      setShowScrollIndicator(false);
      if (idleTimeoutRef.current) {
        clearTimeout(idleTimeoutRef.current);
      }
      return;
    }

    // Show indicator if:
    // 1. There's overflow
    // 2. We're not at the bottom
    // 3. No unread is currently visible
    if (hasOverflow && !isAtBottom) {
      // Clear any existing idle timeout
      if (idleTimeoutRef.current) {
        clearTimeout(idleTimeoutRef.current);
      }

      // Show immediately if requested, otherwise wait 3 seconds
      if (immediate) {
        setShowScrollIndicator(true);
      } else {
        // Show indicator after 3 seconds of idle
        idleTimeoutRef.current = setTimeout(() => {
          setShowScrollIndicator(true);
        }, 3000);
      }
    } else {
      setShowScrollIndicator(false);
      if (idleTimeoutRef.current) {
        clearTimeout(idleTimeoutRef.current);
      }
    }
  }, [hasUnreadInViewport]);

  // Handle scroll events
  const handleScroll = useCallback(() => {
    // Clear existing timeouts
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    if (idleTimeoutRef.current) {
      clearTimeout(idleTimeoutRef.current);
    }

    // Check scrollable state immediately during scroll
    const unreadVisible = hasUnreadInViewport();

    // If an unread is visible, hide immediately
    if (unreadVisible) {
      hasSeenUnreadRef.current = true;
      setShowScrollIndicator(false);
    }

    // Check after scrolling stops (this will re-show after 3s if needed)
    scrollTimeoutRef.current = setTimeout(() => {
      checkScrollable();
    }, 150);
  }, [checkScrollable, hasUnreadInViewport]);

  // Set up scroll listener and initial check
  useEffect(() => {
    const container = containerRef.current?.parentElement;
    if (!container) return;

    // Initial check after a delay to ensure DOM is ready
    const initialCheckTimeout = setTimeout(checkScrollable, 100);

    container.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      container.removeEventListener('scroll', handleScroll);
      clearTimeout(initialCheckTimeout);
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      if (idleTimeoutRef.current) {
        clearTimeout(idleTimeoutRef.current);
      }
    };
  }, [handleScroll, checkScrollable]);

  // Recheck when activities change
  useEffect(() => {
    checkScrollable();
  }, [activities, checkScrollable]);

  // Check when menu opens
  useEffect(() => {
    if (isMenuOpen) {
      // Reset the seen unread tracker
      hasSeenUnreadRef.current = false;

      // Small delay to ensure DOM is fully rendered
      const timeout = setTimeout(() => {
        // Check if the first few visible notifications are already read
        const visibleNotifications = activities.slice(0, 3);
        const topNotificationsRead = visibleNotifications.length > 0 &&
          visibleNotifications.every(a => a.isRead || visuallyReadIds.has(a.id));

        // Show immediately if top notifications are read, otherwise use normal delay
        checkScrollable(topNotificationsRead);
      }, 200);
      return () => clearTimeout(timeout);
    } else {
      // Hide indicator when menu closes
      setShowScrollIndicator(false);
      if (idleTimeoutRef.current) {
        clearTimeout(idleTimeoutRef.current);
      }
    }
  }, [isMenuOpen, checkScrollable, activities, visuallyReadIds]);

  // Since backend now only returns unread notifications,
  // we don't need to filter - just show all activities from the server
  // Session storage is just for visual state (keeping them visible briefly)
  const sessionReadIds = getSessionReadIds();
  const filteredActivities = activities;

  if (filteredActivities.length === 0) {
    return (
      <div className="py-10 px-4 text-center bg-base-200">
        <div className="w-12 h-12 rounded-full bg-base-300 flex items-center justify-center mx-auto mb-3">
          <Bell className="h-6 w-6 text-base-content/40" />
        </div>
        <p className="text-sm text-base-content/60">No notifications yet</p>
        <p className="text-xs text-base-content/40 mt-1">We&apos;ll let you know when something happens</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="divide-y divide-base-300 relative bg-base-200">
      {filteredActivities.map((activity) => {
        // Use visual read state: either actually read on server or visually marked as read
        // (visually marked happens after menu closes)
        const isVisuallyRead = activity.isRead || visuallyReadIds.has(activity.id);

        return (
          <div
            key={activity.id}
            // Only add data attribute for unread notifications (for intersection observer)
            data-notification-id={isVisuallyRead ? undefined : activity.id}
          >
            <ActivityItem
              id={activity.id}
              type={activity.type}
              actor={activity.actor}
              action={activity.action}
              subject={activity.subject}
              subjectLink={activity.subjectLink}
              context={activity.context}
              contextLink={activity.contextLink}
              timestamp={activity.timestamp}
              variant="full"
              priority={activity.priority}
              isRead={isVisuallyRead}
              onNavigate={onNavigate}
            />
          </div>
        );
      })}

      {/* Scroll indicator */}
      <div
        className={`sticky bottom-0 right-0 flex justify-end pointer-events-none transition-opacity duration-500 ${
          showScrollIndicator ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="mr-4 mb-4 rounded-full bg-primary/90 p-2 shadow-lg animate-bounce">
          <ChevronDown className="h-5 w-5 text-primary-content" />
        </div>
      </div>
    </div>
  );
}
