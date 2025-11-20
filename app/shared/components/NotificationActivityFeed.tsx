'use client';

import React from 'react';
import { ActivityItem } from './ActivityItem';
import type { ActivityItemData } from './ActivityFeed';

interface NotificationActivityFeedProps {
  activities: ActivityItemData[];
}

export function NotificationActivityFeed({ activities }: NotificationActivityFeedProps) {
  if (activities.length === 0) {
    return (
      <div className="text-muted-foreground p-8 text-center">
        <p>No new notifications</p>
      </div>
    );
  }

  return (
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
  );
}
