'use client';

import React from 'react';
import { cn } from '@/lib/utils/cn';
import { User, Plus, Mail, Check, MessageCircle, Bot } from 'lucide-react';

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
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  isRead?: boolean;
  /** Whether this is a nested item (smaller styling, no avatar) */
  isNested?: boolean;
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
      return User;
    case 'item_added':
      return Plus;
    case 'group_invite':
      return Mail;
    case 'dib':
      return Check;
    case 'comment':
      return MessageCircle;
    case 'action':
    default:
      return null;
  }
};

const getAvatarBgColor = (type: ActivityItemProps['type']) => {
  switch (type) {
    case 'member_joined':
      return 'bg-primary/15 text-primary';
    case 'item_added':
      return 'bg-success/15 text-success';
    case 'group_invite':
      return 'bg-accent/15 text-accent';
    case 'dib':
      return 'bg-info/15 text-info';
    case 'comment':
      return 'bg-warning/15 text-warning';
    case 'action':
    default:
      return 'bg-base-200 text-base-content/70';
  }
};

const getPriorityStyles = (priority?: ActivityItemProps['priority'], isRead?: boolean) => {
  if (isRead) return { bg: '', border: '', indicator: false };

  switch (priority) {
    case 'HIGH':
      return { bg: 'bg-error/5', border: 'border-l-4 border-l-error', indicator: true };
    case 'MEDIUM':
      return { bg: 'bg-warning/5', border: 'border-l-4 border-l-warning', indicator: true };
    default:
      return { bg: '', border: '', indicator: false };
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
  priority,
  isRead,
  isNested = false,
}: ActivityItemProps) {
  const colorClass = getActivityColor(type);
  const priorityStyles = getPriorityStyles(priority, isRead);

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
  // Nested items have smaller styling without avatar
  if (isNested) {
    return (
      <div className={cn(
        "px-3 py-2 hover:bg-base-200/30 transition-colors cursor-default",
        priorityStyles.bg
      )}>
        <p className="text-xs text-base-content/80 leading-snug break-words">
          <span className="text-base-content/60">{action}</span>
          {subject && (
            <>
              {' '}
              <span className="font-medium text-base-content/80">{subject}</span>
            </>
          )}
          {context && (
            <>
              {' '}
              <span className="text-base-content/50">{context}</span>
            </>
          )}
        </p>
        <span className="inline-block text-[10px] text-base-content/40 mt-0.5">
          {timestamp}
        </span>
      </div>
    );
  }

  return (
    <div className={cn(
      "px-4 py-3 hover:bg-base-200/50 transition-colors cursor-default",
      priorityStyles.bg,
      priorityStyles.border
    )}>
      <div className="flex items-start gap-3">
        {/* Actor Avatar */}
        {actor.name === 'System' ? (
          <div className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 bg-base-300 text-base-content/70">
            <Bot className="h-4 w-4" />
          </div>
        ) : actor.avatar ? (
          <div
            className={cn(
              'w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 text-sm font-semibold',
              getAvatarBgColor(type)
            )}
          >
            {actor.avatar}
          </div>
        ) : (
          <div
            className={cn(
              'w-9 h-9 rounded-full flex items-center justify-center shrink-0',
              getAvatarBgColor(type)
            )}
          >
            {(() => {
              const Icon = getActivityIcon(type);
              return Icon ? <Icon className="h-4 w-4" /> : <span className="text-base">•</span>;
            })()}
          </div>
        )}

        {/* Activity Content */}
        <div className="flex-1 min-w-0 pt-0.5">
          {/* Actor name */}
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm text-base-content">{actor.name}</span>
          </div>
          {/* Action/Title on its own line */}
          <p className="text-xs text-base-content/50 mt-0.5">
            {action}
          </p>
          {/* Subject (item name, etc.) */}
          {subject && (
            <p className="text-sm font-medium text-base-content/90 mt-1 break-words">
              {subject}
            </p>
          )}
          {/* Context (additional message) */}
          {context && (
            <p className="text-sm text-base-content/60 mt-0.5 break-words">
              {context}
            </p>
          )}
          <span className="inline-block text-xs text-base-content/50 mt-1.5">
            {timestamp}
          </span>
        </div>
      </div>
    </div>
  );
}
