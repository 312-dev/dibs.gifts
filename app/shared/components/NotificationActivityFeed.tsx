'use client';

import React, { useEffect, useRef, useCallback, useState } from 'react';
import { ActivityItem } from './ActivityItem';
import type { ActivityItemData } from './ActivityFeed';
import { trpc } from '@/lib/trpc/client';
import { Bell } from 'lucide-react';

interface NotificationActivityFeedProps {
  activities: ActivityItemData[];
  /** Called when user navigates via a notification link */
  onNavigate?: () => void;
  /** Called when all visible notifications have been marked as read */
  onAllVisibleRead?: () => void;
  /** Total count of unread notifications (including beyond visible list) */
  totalUnreadCount?: number;
}

export function NotificationActivityFeed({
  activities,
  onNavigate,
  onAllVisibleRead,
  totalUnreadCount = 0,
}: NotificationActivityFeedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const markedAsReadRef = useRef<Set<string>>(new Set());
  // Track locally which notifications are visually marked as read (before server sync)
  const [visuallyReadIds, setVisuallyReadIds] = useState<Set<string>>(new Set());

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

    // Then send to server
    markAsReadMutation.mutate({ id });
  }, [activities, markAsReadMutation]);

  // Check if all are read whenever visuallyReadIds changes
  useEffect(() => {
    checkAllRead();
  }, [checkAllRead]);

  useEffect(() => {
    // Clean up previous observer
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    // Create intersection observer
    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.8) {
            const notificationId = entry.target.getAttribute('data-notification-id');
            if (notificationId) {
              // Add small delay so user actually sees the notification
              setTimeout(() => markNotificationAsRead(notificationId), 500);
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
  }, [activities, markNotificationAsRead]);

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

  if (activities.length === 0) {
    return (
      <div className="py-10 px-4 text-center">
        <div className="w-12 h-12 rounded-full bg-base-200 flex items-center justify-center mx-auto mb-3">
          <Bell className="h-6 w-6 text-base-content/40" />
        </div>
        <p className="text-sm text-base-content/60">No notifications yet</p>
        <p className="text-xs text-base-content/40 mt-1">We&apos;ll let you know when something happens</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="divide-y divide-base-200">
      {activities.map((activity) => {
        // Use visual read state: either actually read or visually marked as read
        const isVisuallyRead = activity.isRead || visuallyReadIds.has(activity.id);

        return (
          <div
            key={activity.id}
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
    </div>
  );
}
