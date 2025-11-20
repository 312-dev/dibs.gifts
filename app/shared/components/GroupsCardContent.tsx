'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/shared/ui';
import { ActivityFeed, type ActivityItemData } from './ActivityFeed';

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

export function GroupsCardContent() {
  const [isActivityOpen, setIsActivityOpen] = useState(false);

  const handleMouseEnter = () => setIsActivityOpen(true);
  const handleMouseLeave = () => setIsActivityOpen(false);

  return (
    <ActivityFeed
      title="Group Activity"
      icon="👥"
      type="group"
      count={mockGroupActivities.length}
      activities={mockGroupActivities}
      isOpen={isActivityOpen}
      onOpenChange={setIsActivityOpen}
    >
      <div
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        className="w-full"
      >
        <Link href="/groups" className="block">
          <Button className="w-full bg-secondary hover:bg-secondary/90 text-white font-black border-2 border-secondary/50 flex items-center justify-center relative" size="lg">
            <style>{`
              @keyframes intensePulse {
                0%, 100% {
                  opacity: 1;
                  transform: scale(1);
                  box-shadow: 0 0 12px rgba(255, 255, 255, 0.9);
                }
                50% {
                  opacity: 0;
                  transform: scale(0.5);
                  box-shadow: 0 0 0px rgba(255, 255, 255, 0);
                }
              }
            `}</style>
            <span>View Groups</span>
            <div className="absolute right-4 w-2 h-2">
              <div
                className="absolute inset-0 bg-white rounded-full"
                style={{
                  animation: 'intensePulse 1.2s ease-in-out infinite'
                }}
              />
              <div className="absolute inset-0 bg-white rounded-full opacity-40" />
            </div>
          </Button>
        </Link>
      </div>
    </ActivityFeed>
  );
}
