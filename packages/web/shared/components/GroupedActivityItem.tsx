'use client';

import React, { useState } from 'react';
import { cn } from '@/lib/utils/cn';
import { ChevronDown, ChevronUp, User, Plus, Mail, Check, MessageCircle } from 'lucide-react';
import type { ActivityItemData } from './ActivityFeed';

interface GroupedActivityItemProps {
  /** The main/most recent activity */
  mainActivity: ActivityItemData;
  /** Additional activities from the same user (nested) */
  nestedActivities: ActivityItemData[];
  /** Render function for individual activity items */
  renderActivity: (activity: ActivityItemData, isNested?: boolean) => React.ReactNode;
  /** Notification ID for mark-as-read tracking */
  notificationId?: string;
}

const getAvatarBgColor = (type: ActivityItemData['type']) => {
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

const getActivityIcon = (type: ActivityItemData['type']) => {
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

export function GroupedActivityItem({
  mainActivity,
  nestedActivities,
  renderActivity,
  notificationId,
}: GroupedActivityItemProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const hasNested = nestedActivities.length > 0;

  return (
    <div className="relative" data-notification-id={notificationId}>
      {/* Main Activity */}
      {renderActivity(mainActivity, false)}

      {/* Nested Activities Toggle */}
      {hasNested && (
        <div className="pl-12 pr-4 pb-2 -mt-1">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className={cn(
              'flex items-center gap-1.5 text-xs font-medium transition-colors',
              'text-base-content/50 hover:text-base-content/70'
            )}
          >
            {isExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
            <span>
              and did {nestedActivities.length} other {nestedActivities.length === 1 ? 'thing' : 'things'}
            </span>
          </button>
        </div>
      )}

      {/* Nested Activities List */}
      {hasNested && isExpanded && (
        <div className="border-l-2 border-base-300 ml-[1.35rem] pl-0">
          {nestedActivities.map((activity) => (
            <div
              key={activity.id}
              className="relative"
            >
              {/* Connecting dot */}
              <div
                className={cn(
                  'absolute left-0 top-5 w-2 h-2 rounded-full -translate-x-[5px]',
                  getAvatarBgColor(activity.type)
                )}
              />
              <div className="pl-4">
                {renderActivity(activity, true)}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Deduplicates consecutive activities that have the same type, actor, and subject.
 * Only keeps the most recent (first) occurrence of each duplicate sequence.
 */
export function deduplicateConsecutiveActivities(
  activities: ActivityItemData[]
): ActivityItemData[] {
  if (activities.length === 0) return [];

  const result: ActivityItemData[] = [];

  for (const activity of activities) {
    const prev = result[result.length - 1];
    // Check if this activity is a duplicate of the previous one
    const isDuplicate =
      prev &&
      prev.type === activity.type &&
      prev.actor.name === activity.actor.name &&
      prev.subject === activity.subject;

    if (!isDuplicate) {
      result.push(activity);
    }
  }

  return result;
}

/**
 * Groups activities by actor name within a time window
 * Returns an array of grouped activities where consecutive activities
 * from the same user are nested together
 */
export function groupActivitiesByUser(
  activities: ActivityItemData[],
  maxNestedPerGroup = 5
): { main: ActivityItemData; nested: ActivityItemData[] }[] {
  // First deduplicate consecutive identical activities
  const dedupedActivities = deduplicateConsecutiveActivities(activities);

  if (dedupedActivities.length === 0) return [];

  const groups: { main: ActivityItemData; nested: ActivityItemData[] }[] = [];
  let currentGroup: { main: ActivityItemData; nested: ActivityItemData[] } | null = null;

  for (const activity of dedupedActivities) {
    if (!currentGroup) {
      // Start a new group
      currentGroup = { main: activity, nested: [] };
    } else if (
      currentGroup.main.actor.name === activity.actor.name &&
      currentGroup.nested.length < maxNestedPerGroup
    ) {
      // Same user - add to nested (up to max)
      currentGroup.nested.push(activity);
    } else {
      // Different user or max reached - save current group and start new one
      groups.push(currentGroup);
      currentGroup = { main: activity, nested: [] };
    }
  }

  // Don't forget the last group
  if (currentGroup) {
    groups.push(currentGroup);
  }

  return groups;
}
