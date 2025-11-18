'use client';

import { Card, CardContent, Button, AvatarStack, Text } from '@/shared/ui';
import { AnimatedCountdown } from './AnimatedCountdown';
import Link from 'next/link';
import { Gift, List, Users, Clock } from 'lucide-react';

interface EventCardProps {
  id: string;
  name: string;
  icon?: string;
  startDate: Date;
  endDate?: Date | null;
  groupName: string;
  listCount: number;
  wishCount: number;
  members?: Array<{
    id: string;
    displayName: string | null;
    email: string;
    avatarUrl: string | null;
    perGroupDisplayName?: string | null;
    perGroupAvatarUrl?: string | null;
  }>;
}

function getDaysUntil(date: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

function formatEventDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: '2-digit',
    day: '2-digit',
    year: 'numeric',
  });
}

function formatEventTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function EventCard({
  id,
  name,
  icon,
  startDate,
  endDate,
  groupName,
  listCount,
  wishCount,
  members,
}: EventCardProps) {
  const eventDate = new Date(startDate);
  const daysUntil = getDaysUntil(eventDate);
  const month = eventDate.toLocaleDateString('en-US', { month: 'short' });
  const day = eventDate.getDate();

  return (
    <Link href={`/events/${id}`} className="block">
      <Card className="overflow-hidden hover:shadow-md transition-shadow cursor-pointer">
        <CardContent className="p-6">
          <div className="flex gap-6 items-center">
            {/* Calendar Badge */}
            <div className="flex-shrink-0">
              <div className="flex flex-col items-center justify-center w-28 h-28 rounded-2xl bg-warning text-warning-foreground shadow-sm">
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
              <h3 className="text-2xl font-bold text-foreground leading-tight flex items-center gap-2">
                {icon && <span className="text-3xl">{icon}</span>}
                {name}
              </h3>

              {/* Date, Time & People Count */}
              <div className="flex items-center gap-2 text-muted-foreground">
                <Clock className="h-4 w-4 flex-shrink-0" />
                <Text size="md">
                  {formatEventDate(eventDate)} · {formatEventTime(eventDate)}
                </Text>
                <Users className="h-4 w-4 flex-shrink-0 ml-2" />
                <Text size="md">
                  {members?.length || 0} {members?.length === 1 ? 'person' : 'people'}
                </Text>
              </div>

              {/* Members & Wishes/Lists Count */}
              <div className="flex items-center gap-4">
                {members && members.length > 0 && (
                  <AvatarStack members={members} maxVisible={4} size="sm" />
                )}
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <Gift className="h-4 w-4 flex-shrink-0" />
                    <span>{wishCount} {wishCount === 1 ? 'wish' : 'wishes'}</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                    <List className="h-4 w-4 flex-shrink-0" />
                    <span>{listCount} {listCount === 1 ? 'list' : 'lists'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* View Button */}
            <Button
              variant="default"
              className="flex-shrink-0 bg-info text-white hover:bg-info/90 px-8 py-5 text-base font-medium rounded-lg"
            >
              View Event
            </Button>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
