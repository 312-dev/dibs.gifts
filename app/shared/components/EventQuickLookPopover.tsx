'use client';

import React, { useRef, useEffect, useCallback, useState } from 'react';
import { cn } from '@/lib/utils/cn';
import { type LucideIcon } from 'lucide-react';
import { trpc } from '@/lib/trpc/client';

interface EventDetail {
  id?: string;
  title: string;
  description: string;
  date?: string;
  recipient?: string;
}

interface EventData {
  id: string;
  name: string;
  type: 'wishlist' | 'dib' | 'invitation';
  icon: LucideIcon;
  count: number;
  details: EventDetail[];
  notificationIds?: string[];
}

interface EventQuickLookPopoverProps {
  event: EventData;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  onNotificationsRead?: () => void;
  children: React.ReactElement;
}

export function EventQuickLookPopover({
  event,
  isOpen,
  onOpenChange,
  onNotificationsRead,
  children,
}: EventQuickLookPopoverProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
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
    if (!scrollContainerRef.current || !event.notificationIds?.length) return;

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
  }, [event.notificationIds, markedAsRead, markManyAsRead]);

  // Mark initial visible items when popover opens
  useEffect(() => {
    if (isOpen && event.notificationIds?.length) {
      // Small delay to ensure DOM is ready
      const timer = setTimeout(markVisibleAsRead, 100);
      return () => clearTimeout(timer);
    }
  }, [isOpen, event.notificationIds, markVisibleAsRead]);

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

  const getTypeStyles = (type: EventData['type']) => {
    switch (type) {
      case 'wishlist':
        return { header: 'bg-primary/10 border-primary/20', title: 'text-primary', arrowBg: 'bg-primary/20', arrowBorder: 'border-primary/40' };
      case 'dib':
        return { header: 'bg-success/10 border-success/20', title: 'text-success', arrowBg: 'bg-success/20', arrowBorder: 'border-success/40' };
      case 'invitation':
        return { header: 'bg-accent/10 border-accent/20', title: 'text-accent', arrowBg: 'bg-accent/20', arrowBorder: 'border-accent/40' };
      default:
        return { header: 'bg-base-200 border-base-300', title: 'text-base-content', arrowBg: 'bg-base-300', arrowBorder: 'border-base-400' };
    }
  };

  const styles = getTypeStyles(event.type);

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
              {React.createElement(event.icon, { className: `h-6 w-6 ${styles.title}` })}
              <h3 className={cn('text-lg font-bold', styles.title)}>
                {event.name.charAt(0).toUpperCase() + event.name.slice(1)}
              </h3>
            </div>
            <p className="text-xs text-base-content/60">
              {event.count} update{event.count !== 1 ? 's' : ''}
            </p>
          </div>

          {/* Content - Scrollable list */}
          <div
            ref={scrollContainerRef}
            className="max-h-64 overflow-y-auto"
            onScroll={markVisibleAsRead}
          >
            <div className="divide-y divide-base-300/30">
              {event.details.map((detail, idx) => (
                <div
                  key={detail.id || idx}
                  data-notification-id={detail.id}
                  className="px-6 py-4 hover:bg-base-300 transition-colors cursor-default"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-sm text-base-content mb-1">
                        {detail.title}
                      </h4>
                      <p className="text-xs text-base-content/70 leading-relaxed break-words">
                        {detail.description}
                      </p>
                      {(detail.date || detail.recipient) && (
                        <div className="flex flex-wrap gap-2 mt-2">
                          {detail.date && (
                            <span className="inline-block text-xs bg-base-300 text-base-content/60 px-2 py-0.5 rounded-full">
                              {detail.date}
                            </span>
                          )}
                          {detail.recipient && (
                            <span className="inline-block text-xs bg-base-300 text-base-content/60 px-2 py-0.5 rounded-full">
                              {detail.recipient}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-3 border-t border-base-300 bg-base-200 text-center">
            <p className="text-xs text-base-content/50">
              Click to manage or view more details
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
