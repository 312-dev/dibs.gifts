'use client';

import React, { useEffect, useRef, useCallback } from 'react';
import { ActivityItem } from './ActivityItem';
import type { ActivityItemData } from './ActivityFeed';
import { trpc } from '@/lib/trpc/client';
import { Bell } from 'lucide-react';

interface NotificationActivityFeedProps {
  activities: ActivityItemData[];
  /** Called when user navigates via a notification link */
  onNavigate?: () => void;
}

export function NotificationActivityFeed({
  activities,
  onNavigate,
}: NotificationActivityFeedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const markedAsReadRef = useRef<Set<string>>(new Set());

  const utils = trpc.useUtils();
  const markAsReadMutation = trpc.notification.markAsRead.useMutation({
    onSuccess: () => {
      // Invalidate queries to refresh counts
      utils.notification.getUnreadCount.invalidate();
      utils.notification.list.invalidate();
    },
  });

  const markNotificationAsRead = useCallback((id: string) => {
    // Prevent duplicate marking
    if (markedAsReadRef.current.has(id)) return;

    // Find the activity and check if it's already read
    const activity = activities.find(a => a.id === id);
    if (activity?.isRead) return;

    markedAsReadRef.current.add(id);
    markAsReadMutation.mutate({ id });
  }, [activities, markAsReadMutation]);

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
      {activities.map((activity) => (
        <div
          key={activity.id}
          data-notification-id={activity.isRead ? undefined : activity.id}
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
            isRead={activity.isRead}
            onNavigate={onNavigate}
          />
        </div>
      ))}
    </div>
  );
}
