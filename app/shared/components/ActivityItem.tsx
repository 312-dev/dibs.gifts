'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';

interface ActivityItemProps {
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
  variant?: 'compact' | 'full'; // compact: used in dropdowns, full: used in dedicated activity feeds
}

const getActivityColor = (type: ActivityItemProps['type']) => {
  switch (type) {
    case 'member_joined':
      return 'hover:text-primary';
    case 'item_added':
      return 'hover:text-success';
    case 'group_invite':
      return 'hover:text-accent';
    case 'dib':
      return 'hover:text-info';
    case 'comment':
      return 'hover:text-warning';
    case 'action':
    default:
      return 'hover:text-primary';
  }
};

const getActivityIcon = (type: ActivityItemProps['type']) => {
  switch (type) {
    case 'member_joined':
      return '👤';
    case 'item_added':
      return '➕';
    case 'group_invite':
      return '📮';
    case 'dib':
      return '✓';
    case 'comment':
      return '💬';
    case 'action':
    default:
      return '•';
  }
};

const getAvatarBgColor = (type: ActivityItemProps['type']) => {
  switch (type) {
    case 'member_joined':
      return 'bg-primary text-primary-content';
    case 'item_added':
      return 'bg-success text-success-content';
    case 'group_invite':
      return 'bg-accent text-accent-content';
    case 'dib':
      return 'bg-info text-info-content';
    case 'comment':
      return 'bg-warning text-warning-content';
    case 'action':
    default:
      return 'bg-base-200 text-base-content';
  }
};

export function ActivityItem({
  type,
  actor,
  action,
  subject,
  context,
  timestamp,
  variant = 'full',
}: ActivityItemProps) {
  const colorClass = getActivityColor(type);

  if (variant === 'compact') {
    // Compact inline style (for notification bar)
    return (
      <div
        className={cn(
          'relative inline-block font-semibold transition-colors cursor-help text-base-content',
          colorClass
        )}
      >
        <span className="inline-block">
          <span className="font-semibold">{actor.name}</span> {action}
          {subject && <span className="font-medium text-base-content/80"> {subject}</span>}
          {context && <span className="text-base-content/70"> {context}</span>}
        </span>
        {/* Dotted underline */}
        <span
          className="absolute bottom-0 left-0 w-full"
          style={{
            borderBottom: '2px dotted currentColor',
            opacity: 0.6,
          }}
        />
      </div>
    );
  }

  // Full style (for activity feeds)
  return (
    <div className="px-4 py-3 hover:bg-base-100/50 transition-colors cursor-default">
      <div className="flex items-start gap-3">
        {/* Actor Avatar */}
        {actor.avatar ? (
          <div
            className={cn(
              'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-bold',
              getAvatarBgColor(type)
            )}
          >
            {actor.avatar}
          </div>
        ) : (
          <div
            className={cn(
              'w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 text-xs',
              getAvatarBgColor(type)
            )}
          >
            {getActivityIcon(type)}
          </div>
        )}

        {/* Activity Content */}
        <div className="flex-1 min-w-0">
          <p className="text-sm text-base-content leading-relaxed break-words">
            <span className="font-semibold">{actor.name}</span> {action}
            {subject && (
              <>
                {' '}
                <span className="font-medium text-base-content/80">{subject}</span>
              </>
            )}
            {context && (
              <>
                {' '}
                <span className="text-base-content/70">{context}</span>
              </>
            )}
          </p>
          <span className="inline-block text-xs text-base-content/50 mt-1">
            {timestamp}
          </span>
        </div>
      </div>
    </div>
  );
}
