'use client';

import React, { useState } from 'react';
import { EventQuickLookPopover } from './EventQuickLookPopover';
import { ActivityFeed, type ActivityItemData } from './ActivityFeed';
import { cn } from '@/lib/utils/cn';

interface EventData {
  id: string;
  name: string;
  type: 'wishlist' | 'dib' | 'invitation';
  icon: string;
  count: number;
  details: Array<{
    title: string;
    description: string;
    date?: string;
    recipient?: string;
  }>;
}

const mockEvents: EventData[] = [
  {
    id: 'wishlist',
    name: 'new wishlist items',
    type: 'wishlist',
    icon: '🎁',
    count: 3,
    details: [
      {
        title: 'Christmas 2024',
        description: 'Blue Wireless Headphones, Coffee Maker, Yoga Mat',
        date: 'Dec 25, 2024',
      },
      {
        title: 'Birthday - Sarah',
        description: 'Novel - The Midnight Library added',
        date: 'Dec 15, 2024',
        recipient: 'Sarah',
      },
      {
        title: "Mom's Birthday",
        description: 'Perfume Gift Set added',
        date: 'Jan 8, 2025',
        recipient: 'Mom',
      },
    ],
  },
  {
    id: 'dib',
    name: 'dibs claimed',
    type: 'dib',
    icon: '✓',
    count: 2,
    details: [
      {
        title: 'Christmas 2024',
        description: 'You claimed the Blue Wireless Headphones and Desk Lamp',
        date: 'Dec 20, 2024',
      },
      {
        title: 'Birthday - Sarah',
        description: 'You claimed the Coffee Maker',
        date: 'Dec 10, 2024',
        recipient: 'Sarah',
      },
    ],
  },
  {
    id: 'invitation',
    name: 'group invitation waiting',
    type: 'invitation',
    icon: '👥',
    count: 1,
    details: [
      {
        title: 'Holiday Planning Group',
        description: 'Invited by John Adams to join the family holiday planning group',
        date: 'Today',
      },
    ],
  },
];

const mockGroupActivities: ActivityItemData[] = [
  {
    id: 'act1',
    type: 'group_invite',
    actor: { name: 'John Adams', avatar: 'JA' },
    action: 'invited you to join',
    subject: 'Holiday Planning Group',
    timestamp: 'Today',
  },
  {
    id: 'act2',
    type: 'member_joined',
    actor: { name: 'Sarah Adams', avatar: 'SA' },
    action: 'joined',
    subject: 'Christmas Planning',
    context: 'with 3 items in their wishlist',
    timestamp: '2 hours ago',
  },
  {
    id: 'act3',
    type: 'item_added',
    actor: { name: 'Mom Adams', avatar: 'MA' },
    action: 'added',
    subject: 'Perfume Gift Set',
    context: 'to her birthday wishlist',
    timestamp: '5 hours ago',
  },
  {
    id: 'act4',
    type: 'dib',
    actor: { name: 'Gray Adams', avatar: 'GA' },
    action: 'dibs on',
    subject: 'Blue Wireless Headphones',
    context: 'from Christmas 2024',
    timestamp: '1 day ago',
  },
];

interface YouveGotSectionProps {
  firstName?: string;
}

export function YouveGotSection({ firstName = 'Friend' }: YouveGotSectionProps) {
  const [openPopoverId, setOpenPopoverId] = useState<string | null>(null);

  return (
    <div className="mb-8">
      <h1 className="mb-2 font-heading text-5xl font-bold tracking-tight">
        Welcome back, {firstName}!
      </h1>
      <div className="text-lg text-base-content/60">
        <span>You&apos;ve got{' '}</span>
        {mockEvents.map((event, idx) => (
          <React.Fragment key={event.id}>
            {idx > 0 && (
              <span className="text-base-content/60">
                {idx === mockEvents.length - 1 ? ', and ' : ', '}
              </span>
            )}
            {event.type === 'invitation' ? (
              <ActivityFeed
                title="Group Activity"
                icon="👥"
                type="group"
                count={mockGroupActivities.length}
                activities={mockGroupActivities}
                isOpen={openPopoverId === event.id}
                onOpenChange={(isOpen) =>
                  setOpenPopoverId(isOpen ? event.id : null)
                }
              >
                <button
                  className={cn(
                    'relative inline-block font-semibold transition-colors hover:text-primary cursor-help',
                    'text-base-content'
                  )}
                  onClick={(e) => {
                    e.preventDefault();
                    setOpenPopoverId(
                      openPopoverId === event.id ? null : event.id
                    );
                  }}
                >
                  <span className="inline-block">
                    {event.count} {event.name}
                  </span>
                  {/* Dotted underline */}
                  <span
                    className="absolute bottom-0 left-0 w-full"
                    style={{
                      borderBottom: '2px dotted currentColor',
                      opacity: 0.6,
                    }}
                  />
                </button>
              </ActivityFeed>
            ) : (
              <EventQuickLookPopover
                event={event}
                isOpen={openPopoverId === event.id}
                onOpenChange={(isOpen) =>
                  setOpenPopoverId(isOpen ? event.id : null)
                }
              >
                <button
                  className={cn(
                    'relative inline-block font-semibold transition-colors hover:text-primary cursor-help',
                    'text-base-content'
                  )}
                  onClick={(e) => {
                    e.preventDefault();
                    setOpenPopoverId(
                      openPopoverId === event.id ? null : event.id
                    );
                  }}
                >
                  <span className="inline-block">
                    {event.count} {event.name}
                  </span>
                  {/* Dotted underline */}
                  <span
                    className="absolute bottom-0 left-0 w-full"
                    style={{
                      borderBottom: '2px dotted currentColor',
                      opacity: 0.6,
                    }}
                  />
                </button>
              </EventQuickLookPopover>
            )}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}
