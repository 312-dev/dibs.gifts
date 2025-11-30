'use client';

import React from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils/cn';
import { UserPlus, Gift, Mail, Check, MessageSquare, Bot, Eye } from 'lucide-react';

interface ActivityItemProps {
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
  variant?: 'compact' | 'full'; // compact: used in dropdowns, full: used in dedicated activity feeds
  priority?: 'LOW' | 'MEDIUM' | 'HIGH';
  isRead?: boolean;
  /** Whether this is a nested item (smaller styling, no avatar) */
  isNested?: boolean;
  /** Primary link for clicking the whole row (falls back to subjectLink or contextLink) */
  primaryLink?: string;
  /** Callback when navigating via primary link */
  onNavigate?: () => void;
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
    case 'dib_revealed':
      return 'hover:text-secondary';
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
      return UserPlus;
    case 'item_added':
      return Gift;
    case 'group_invite':
      return Mail;
    case 'dib':
      return Check;
    case 'dib_revealed':
      return Eye;
    case 'comment':
      return MessageSquare;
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
      return 'bg-accent/15 text-accent';
    case 'group_invite':
      return 'bg-accent/15 text-accent';
    case 'dib':
      return 'bg-success/15 text-success';
    case 'dib_revealed':
      return 'bg-secondary/15 text-secondary';
    case 'comment':
      return 'bg-secondary/15 text-secondary';
    case 'action':
    default:
      return 'bg-base-200 text-base-content/70';
  }
};

const getPriorityStyles = (priority?: ActivityItemProps['priority'], isRead?: boolean) => {
  if (isRead) return { avatarBg: '', iconColor: '' };

  switch (priority) {
    case 'HIGH':
      return { avatarBg: 'bg-error/15', iconColor: 'text-error' };
    case 'MEDIUM':
      return { avatarBg: 'bg-warning/15', iconColor: 'text-warning' };
    default:
      return { avatarBg: '', iconColor: '' };
  }
};

export function ActivityItem({
  type,
  actor,
  action,
  subject,
  subjectLink,
  context,
  contextLink,
  timestamp,
  variant = 'full',
  priority,
  isRead,
  isNested = false,
  primaryLink,
  onNavigate,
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
      <div className="px-3 py-2 hover:bg-base-200/30 transition-colors cursor-default">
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

  // Determine the effective primary link (explicit > subjectLink > contextLink)
  const effectiveLink = primaryLink ?? subjectLink ?? contextLink;

  // When wrapped in a link, we can't nest more links inside - use spans instead
  const hasOuterLink = !!effectiveLink;

  const content = (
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
            priorityStyles.iconColor ? `${priorityStyles.avatarBg} ${priorityStyles.iconColor}` : getAvatarBgColor(type)
          )}
        >
          {actor.avatar}
        </div>
      ) : (
        <div
          className={cn(
            'w-9 h-9 rounded-full flex items-center justify-center shrink-0',
            priorityStyles.iconColor ? `${priorityStyles.avatarBg} ${priorityStyles.iconColor}` : getAvatarBgColor(type)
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
        {/* Check if this is a system notification with stacked layout */}
        {actor.name === 'System' && subject ? (
          // Stacked layout for system notifications
          <>
            <p className="text-xs text-base-content/60 mb-0 leading-tight">{actor.name}</p>
            <p className="text-sm font-bold text-base-content mb-0.5 leading-tight">
              {subjectLink && !hasOuterLink ? (
                <Link
                  href={subjectLink}
                  className="text-base-content hover:text-primary hover:underline"
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate?.();
                  }}
                >
                  {subject}
                </Link>
              ) : (
                subject
              )}
            </p>
            <p className="text-sm text-base-content/80 leading-snug">
              {action}
              {context && (
                <>
                  {' '}
                  {contextLink && !hasOuterLink ? (
                    <Link
                      href={contextLink}
                      className="text-primary hover:underline"
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate?.();
                      }}
                    >
                      {context}
                    </Link>
                  ) : (
                    <span className={cn(hasOuterLink && contextLink ? 'text-primary' : 'text-base-content/60')}>{context}</span>
                  )}
                </>
              )}
            </p>
          </>
        ) : (
          // Buzz-style inline layout for regular notifications
          <p className="text-sm text-base-content leading-snug">
            {subjectLink && !hasOuterLink ? (
              <Link
                href={subjectLink}
                className="font-semibold text-base-content hover:text-primary hover:underline"
                onClick={(e) => {
                  e.stopPropagation();
                  onNavigate?.();
                }}
              >
                {actor.name}
              </Link>
            ) : (
              <span className={cn('font-semibold', hasOuterLink && subjectLink && 'text-base-content')}>{actor.name}</span>
            )}
            {' '}
            <span className="text-base-content/70">{action}</span>
            {subject && (
              <>
                {' '}
                {subjectLink && !hasOuterLink ? (
                  <Link
                    href={subjectLink}
                    className="font-bold text-base-content hover:text-primary hover:underline"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate?.();
                    }}
                  >
                    {subject}
                  </Link>
                ) : (
                  <span className={cn('font-bold', hasOuterLink && subjectLink && 'text-base-content')}>{subject}</span>
                )}
              </>
            )}
            {context && (
              <>
                {' '}
                {contextLink && !hasOuterLink ? (
                  <Link
                    href={contextLink}
                    className="text-base-content hover:text-primary hover:underline"
                    onClick={(e) => {
                      e.stopPropagation();
                      onNavigate?.();
                    }}
                  >
                    {context}
                  </Link>
                ) : (
                  <span className={cn(hasOuterLink && contextLink ? 'text-base-content' : 'text-base-content/70')}>{context}</span>
                )}
              </>
            )}
          </p>
        )}
        <span className="inline-block text-xs text-base-content/50 mt-1">
          {timestamp}
        </span>
      </div>
    </div>
  );

  // Wrap in Link if we have a primary link
  if (effectiveLink) {
    return (
      <Link
        href={effectiveLink}
        className={cn(
          'block px-4 py-3 hover:bg-base-300 transition-colors cursor-pointer',
          // Unread indicator: primary color left border bar
          isRead === false && 'border-l-4 border-l-primary bg-primary/5'
        )}
        onClick={onNavigate}
        data-activity-type={type}
      >
        {content}
      </Link>
    );
  }

  return (
    <div
      className={cn(
        'px-4 py-3 hover:bg-base-300 transition-colors cursor-default',
        // Unread indicator: primary color left border bar
        isRead === false && 'border-l-4 border-l-primary bg-primary/5'
      )}
      data-activity-type={type}
    >
      {content}
    </div>
  );
}
