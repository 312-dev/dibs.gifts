'use client';

import React, { useEffect, useRef, useCallback, useState, useMemo } from 'react';
import { ActivityItem } from './ActivityItem';
import { GroupedActivityItem, groupActivitiesByUser } from './GroupedActivityItem';
import type { ActivityItemData } from './ActivityFeed';
import { trpc } from '@/lib/trpc/client';
import { cn } from '@/lib/utils/cn';
import { ChevronLeft, ChevronRight, Bell } from 'lucide-react';

interface NotificationActivityFeedProps {
  activities: ActivityItemData[];
  /** Maximum number of parent activities to show per page (default: 5) */
  pageSize?: number;
}

export function NotificationActivityFeed({
  activities,
  pageSize = 5,
}: NotificationActivityFeedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const markedAsReadRef = useRef<Set<string>>(new Set());
  const [currentPage, setCurrentPage] = useState(0);

  const utils = trpc.useUtils();
  const markAsReadMutation = trpc.notification.markAsRead.useMutation({
    onSuccess: () => {
      // Invalidate queries to refresh counts
      utils.notification.getUnreadCount.invalidate();
      utils.notification.list.invalidate();
    },
  });

  // Group activities by user
  const groupedActivities = useMemo(
    () => groupActivitiesByUser(activities),
    [activities]
  );

  // Paginate grouped activities
  const totalPages = Math.ceil(groupedActivities.length / pageSize);
  const paginatedGroups = useMemo(
    () => groupedActivities.slice(currentPage * pageSize, (currentPage + 1) * pageSize),
    [groupedActivities, currentPage, pageSize]
  );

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

  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(0, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1));
  };

  const renderActivityItem = (activity: ActivityItemData, isNested?: boolean) => (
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
        context={activity.context}
        timestamp={activity.timestamp}
        variant="full"
        priority={activity.priority}
        isRead={activity.isRead}
        isNested={isNested}
      />
    </div>
  );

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
    <div ref={containerRef}>
      <div className="divide-y divide-base-200">
        {paginatedGroups.map((group) => (
          <GroupedActivityItem
            key={group.main.id}
            mainActivity={group.main}
            nestedActivities={group.nested}
            renderActivity={renderActivityItem}
          />
        ))}
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="px-4 py-2 border-t border-base-200 flex items-center justify-between">
          <button
            onClick={handlePrevPage}
            disabled={currentPage === 0}
            className={cn(
              'btn btn-xs btn-ghost gap-1',
              currentPage === 0 && 'btn-disabled opacity-40'
            )}
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Prev
          </button>
          <span className="text-xs text-base-content/60">
            {currentPage + 1} / {totalPages}
          </span>
          <button
            onClick={handleNextPage}
            disabled={currentPage === totalPages - 1}
            className={cn(
              'btn btn-xs btn-ghost gap-1',
              currentPage === totalPages - 1 && 'btn-disabled opacity-40'
            )}
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
