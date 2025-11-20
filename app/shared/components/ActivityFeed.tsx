'use client';

import React, { useRef } from 'react';
import { cn } from '@/lib/utils/cn';
import { ActivityItem } from './ActivityItem';

export interface ActivityItemData {
  id: string;
  type: 'member_joined' | 'item_added' | 'group_invite' | 'dib' | 'comment' | 'action';
  actor: {
    name: string;
    avatar?: string;
  };
  action: string;
  subject?: string;
  context?: string;
  timestamp: string;
}

interface ActivityFeedProps {
  title: string;
  icon: string;
  type: 'group' | 'wishlist' | 'general';
  count: number;
  activities: ActivityItemData[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  children: React.ReactElement;
}

export function ActivityFeed({
  title,
  icon,
  type,
  count,
  activities,
  isOpen,
  onOpenChange,
  children,
}: ActivityFeedProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const getTypeStyles = (feedType: ActivityFeedProps['type']) => {
    switch (feedType) {
      case 'group':
        return { header: 'bg-secondary/10 border-secondary/20', title: 'text-secondary', arrowBg: 'bg-secondary/20', arrowBorder: 'border-secondary/40' };
      case 'wishlist':
        return { header: 'bg-primary/10 border-primary/20', title: 'text-primary', arrowBg: 'bg-primary/20', arrowBorder: 'border-primary/40' };
      case 'general':
      default:
        return { header: 'bg-base-200 border-base-300', title: 'text-base-content', arrowBg: 'bg-base-200', arrowBorder: 'border-base-300' };
    }
  };

  const styles = getTypeStyles(type);

  return (
    <div ref={containerRef} className="dropdown dropdown-bottom" style={{ display: 'inline-block', position: 'relative' }}>
      {children}

      {isOpen && (
        <div
          tabIndex={0}
          className="dropdown-content z-50 w-80 rounded-lg border border-base-300 bg-base-100 shadow-lg absolute left-1/2 -translate-x-1/2 top-full mt-2"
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
              'border-l border-t',
              styles.arrowBg,
              styles.arrowBorder
            )}
          />

          {/* Header */}
          <div className={cn('px-6 pt-6 pb-4 border-b', styles.header)}>
            <div className="flex items-center gap-3 mb-2">
              <span className="text-2xl">{icon}</span>
              <h3 className={cn('text-lg font-bold', styles.title)}>
                {title.charAt(0).toUpperCase() + title.slice(1)}
              </h3>
            </div>
            <p className="text-xs text-base-content/60">
              {count} recent {count !== 1 ? 'activities' : 'activity'}
            </p>
          </div>

          {/* Activity List */}
          <div className="max-h-64 overflow-y-auto">
            <div className="divide-y divide-base-300/30">
              {activities.map((activity) => (
                <ActivityItem
                  key={activity.id}
                  id={activity.id}
                  type={activity.type}
                  actor={activity.actor}
                  action={activity.action}
                  subject={activity.subject}
                  context={activity.context}
                  timestamp={activity.timestamp}
                  variant="full"
                />
              ))}
            </div>
          </div>

          {/* Footer */}
          <div className="px-6 py-3 border-t border-base-300/30 bg-base-200/30 text-center">
            <p className="text-xs text-base-content/50">
              Click to manage or view more details
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
