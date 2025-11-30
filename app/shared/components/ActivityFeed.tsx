'use client';

import React, { useRef, useState, useMemo, useEffect, useCallback } from 'react';
import { cn } from '@/lib/utils/cn';
import { ActivityItem } from './ActivityItem';
import { GroupedActivityItem, groupActivitiesByUser } from './GroupedActivityItem';
import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';

// Style mappings by feed type - moved outside component to avoid recreation on each render
const TYPE_STYLES = {
  group: { header: 'bg-secondary/10 border-secondary/20', title: 'text-secondary', arrowBg: 'bg-secondary/20', arrowBorder: 'border-secondary/40' },
  wishlist: { header: 'bg-primary/10 border-primary/20', title: 'text-primary', arrowBg: 'bg-primary/20', arrowBorder: 'border-primary/40' },
  general: { header: 'bg-base-200 border-base-300', title: 'text-base-content', arrowBg: 'bg-base-200', arrowBorder: 'border-base-300' },
} as const;

export interface ActivityItemData {
  id: string;
  type: 'member_joined' | 'item_added' | 'group_invite' | 'dib' | 'dib_revealed' | 'comment' | 'action';
  actor: {
    name: string;
    avatar?: string;
  };
  action: string;
  subject?: string;
  subjectLink?: string;
  context?: string;
  contextLink?: string;
  timestamp: string;
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  isRead?: boolean;
}

interface ActivityFeedProps {
  title: string;
  icon: LucideIcon;
  type: 'group' | 'wishlist' | 'general';
  count: number;
  activities: ActivityItemData[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onNotificationsRead?: () => void;
  children: React.ReactElement;
  /** Maximum number of parent activities to show per page (default: 5) */
  pageSize?: number;
  /** Notification IDs to mark as read when viewed */
  notificationIds?: string[];
}

export function ActivityFeed({
  title,
  icon,
  type,
  count,
  activities,
  isOpen,
  onOpenChange,
  onNotificationsRead,
  children,
  pageSize = 5,
  notificationIds,
}: ActivityFeedProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [currentPage, setCurrentPage] = useState(0);
  const [markedAsRead, setMarkedAsRead] = useState<Set<string>>(new Set());

  const utils = trpc.useUtils();
  // Track whether any notifications were marked as read during this session
  const [hasMarkedAny, setHasMarkedAny] = useState(false);

  const markManyAsRead = trpc.notification.markManyAsRead.useMutation({
    onSuccess: () => {
      // Don't invalidate queries immediately - we'll do it when the dropdown closes
      // This prevents the dropdown from disappearing while the user is still reading
      setHasMarkedAny(true);
    },
  });

  // Mark visible notifications as read when they scroll into view
  const markVisibleAsRead = useCallback(() => {
    if (!scrollContainerRef.current || !notificationIds?.length) return;

    const container = scrollContainerRef.current;
    const items = container.querySelectorAll('[data-notification-id]');
    const containerRect = container.getBoundingClientRect();
    const idsToMark: string[] = [];

    items.forEach((item) => {
      const id = item.getAttribute('data-notification-id');
      if (!id || markedAsRead.has(id)) return;

      const itemRect = item.getBoundingClientRect();
      // Check if item is at least partially visible in the scroll container
      const isVisible =
        itemRect.top < containerRect.bottom && itemRect.bottom > containerRect.top;

      if (isVisible) {
        idsToMark.push(id);
      }
    });

    if (idsToMark.length > 0) {
      setMarkedAsRead((prev) => {
        const newSet = new Set(prev);
        idsToMark.forEach((id) => newSet.add(id));
        return newSet;
      });
      markManyAsRead.mutate({ ids: idsToMark });
    }
  }, [notificationIds, markedAsRead, markManyAsRead]);

  // Mark initial visible items when popover opens
  useEffect(() => {
    if (isOpen && notificationIds?.length) {
      // Small delay to ensure DOM is ready
      const timer = setTimeout(markVisibleAsRead, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen, notificationIds, markVisibleAsRead]);

  // Invalidate queries and reset state when popover closes
  useEffect(() => {
    if (!isOpen) {
      // Only invalidate if we actually marked something as read
      if (hasMarkedAny) {
        utils.notification.getRecentActivity.invalidate();
        utils.notification.getUnreadCount.invalidate();
        onNotificationsRead?.();
        setHasMarkedAny(false);
      }
      setMarkedAsRead(new Set());
    }
  }, [isOpen, hasMarkedAny, utils, onNotificationsRead]);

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

  const styles = TYPE_STYLES[type] ?? TYPE_STYLES.general;

  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(0, prev - 1));
  };

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1));
  };

  const renderActivityItem = (activity: ActivityItemData, isNested?: boolean) => (
    <ActivityItem
      key={activity.id}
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
      isNested={isNested}
    />
  );

  return (
    <div ref={containerRef} className="dropdown dropdown-bottom" style={{ display: 'inline-block', position: 'relative' }}>
      {children}

      {isOpen && (
        <div
          tabIndex={0}
          className="dropdown-content z-50 w-80 rounded-lg border border-base-300 bg-base-200 shadow-lg absolute left-1/2 -translate-x-1/2 top-full mt-2"
          onClick={(e) => e.stopPropagation()}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              onOpenChange(false);
            }
          }}
        >
          {/* Arrow pointer */}
          <div
            className={cn(
              'absolute -top-2 left-1/2 -translate-x-1/2 w-3 h-3 transform rotate-45',
              'border-l border-t bg-base-200',
              styles.arrowBorder
            )}
          />

          {/* Header */}
          <div className={cn('px-6 pt-6 pb-4 border-b', styles.header)}>
            <div className="flex items-center gap-3 mb-2">
              {React.createElement(icon, { className: `h-6 w-6 ${styles.title}` })}
              <h3 className={cn('text-lg font-bold', styles.title)}>
                {title.charAt(0).toUpperCase() + title.slice(1)}
              </h3>
            </div>
            <p className="text-xs text-base-content/60">
              {count} recent {count !== 1 ? 'activities' : 'activity'}
            </p>
          </div>

          {/* Activity List */}
          <div
            ref={scrollContainerRef}
            className="max-h-80 overflow-y-auto"
            onScroll={markVisibleAsRead}
          >
            <div className="divide-y divide-base-300/30">
              {paginatedGroups.map((group) => (
                <GroupedActivityItem
                  key={group.main.id}
                  mainActivity={group.main}
                  nestedActivities={group.nested}
                  renderActivity={renderActivityItem}
                  notificationId={group.main.id}
                />
              ))}
            </div>
          </div>

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="px-4 py-2 border-t border-base-300 bg-base-200 flex items-center justify-between">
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

          {/* Footer (only show if no pagination) */}
          {totalPages <= 1 && (
            <div className="px-6 py-3 border-t border-base-300 bg-base-200 text-center">
              <p className="text-xs text-base-content/50">
                Click to manage or view more details
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
