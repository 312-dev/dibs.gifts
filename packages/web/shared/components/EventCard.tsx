'use client';

import { Card, CardContent, Button, AvatarStack, Text } from '@/shared/ui';
import { AnimatedCountdown } from './AnimatedCountdown';
import Link from 'next/link';
import { Gift, Users, Clock } from 'lucide-react';

interface EventCardProps {
  id: string;
  name: string;
  icon?: string;
  startDate: Date;
  wishCount: number;
  dibbedCount?: number;
  members?: Array<{
    id: string;
    displayName: string | null;
    email: string;
    avatarUrl: string | null;
    perGroupDisplayName?: string | null;
    perGroupAvatarUrl?: string | null;
  }>;
}

function formatEventDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

function formatEventTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC',
  });
}

export function EventCard({
  id,
  name,
  icon,
  startDate,
  wishCount,
  dibbedCount = 0,
  members,
}: EventCardProps) {
  const eventDate = new Date(startDate);
  const month = eventDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = eventDate.getUTCDate();

  return (
    <Link href={`/events/${id}`} className="block">
      <Card className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
        <CardContent className="p-6">
          <div className="flex gap-6 items-center">
            {/* Calendar Badge */}
            <div className="shrink-0">
              <div className="flex flex-col items-center justify-center w-28 h-28 min-w-28 rounded-lg bg-warning text-warning-content shadow-sm">
                <div className="text-xs font-bold uppercase tracking-wide">
                  {month}
                </div>
                <div className="text-5xl font-bold leading-none my-1">
                  {day}
                </div>
                <div className="text-xs font-medium">
                  <AnimatedCountdown targetDate={eventDate} />
                </div>
              </div>
            </div>

            {/* Event Details */}
            <div className="flex-1 min-w-0 flex flex-col gap-2">
              {/* Title */}
              <h3 className="text-2xl font-bold text-base-content leading-tight flex items-center gap-2">
                {icon && <span className="text-3xl">{icon}</span>}
                {name}
              </h3>

              {/* Date, Time & People Count */}
              <div className="flex items-center gap-2 text-base-content/60">
                <Clock className="h-4 w-4 shrink-0" />
                <Text size="md">
                  {formatEventDate(eventDate)} · {formatEventTime(eventDate)}
                </Text>
                <Users className="h-4 w-4 shrink-0 ml-2" />
                <Text size="md">
                  {members?.length || 0} {members?.length === 1 ? 'person' : 'people'}
                </Text>
              </div>

              {/* Members & Gift Stats */}
              <div className="flex items-center gap-4">
                {members && members.length > 0 && (
                  <AvatarStack members={members} maxVisible={4} size="sm" />
                )}
                <div className="flex items-center gap-1.5 text-sm text-base-content/60">
                  <Gift className="h-4 w-4 shrink-0" />
                  <span>
                    {wishCount} {wishCount === 1 ? 'gift' : 'gifts'}
                  </span>
                  {wishCount > 0 && (
                    <span className="dib-percentage-badge badge badge-soft badge-success badge-sm">
                      {Math.round((dibbedCount / wishCount) * 100)}% dibbed
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* View Button */}
            <Button
              variant="outline"
              className="shrink-0 btn-info"
            >
              View Event
            </Button>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
