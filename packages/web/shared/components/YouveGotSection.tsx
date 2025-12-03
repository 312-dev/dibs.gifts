'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { EventQuickLookPopover } from './EventQuickLookPopover';
import { ActivityFeed, type ActivityItemData } from './ActivityFeed';
import { cn } from '@/lib/utils/cn';
import { trpc } from '@/lib/trpc/client';
import { NotificationType } from '@/shared/types/notification';
import { formatDistanceToNow } from 'date-fns';
import { getGreeting } from '@/lib/utils/greetings';
import { Gift, Check, Users, Sparkles, type LucideIcon } from 'lucide-react';
import { HomePageIconToggle, MobilePageIcon } from './HomePageToggle';
import { usePageVisibility } from '@/lib/hooks/usePageVisibility';

// Default greeting for SSR to avoid hydration mismatch
const DEFAULT_GREETING = 'Welcome back';

interface EventDetail {
  id?: string;
  title: string;
  description: string;
  date?: string;
  recipient?: string;
}

interface EventData {
  id: string;
  name: string;
  type: 'wishlist' | 'dib' | 'invitation';
  icon: LucideIcon;
  count: number;
  details: EventDetail[];
  notificationIds?: string[];
}

// Transform notification to activity item
const notificationToActivity = (notification: {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  createdAt: Date;
  metadata?: Record<string, unknown>;
}): ActivityItemData => {
  const metadata = notification.metadata || {};
  const actorName = (metadata.actorName as string) || 'Someone';

  const typeMap: Record<NotificationType, ActivityItemData['type']> = {
    [NotificationType.GROUP_INVITE]: 'group_invite',
    [NotificationType.NEW_MEMBER_JOINED]: 'member_joined',
    [NotificationType.OFFLIST_IDEA_ADDED]: 'item_added',
    [NotificationType.ITEM_CLAIMED]: 'dib',
    [NotificationType.ITEM_COMMENT]: 'comment',
    [NotificationType.GROUP_DISBANDED]: 'action',
    [NotificationType.GROUP_DIB_FILLED]: 'dib',
    [NotificationType.GROUP_DIB_JOINED]: 'dib',
    [NotificationType.GROUP_DIB_LEFT]: 'dib',
    [NotificationType.GROUP_DIB_PROMOTED]: 'dib',
    [NotificationType.GROUP_DIB_PURCHASED]: 'dib',
    [NotificationType.GROUP_DIB_CONTRIBUTION_CHANGED]: 'dib',
    [NotificationType.GROUP_DIB_DEADLINE]: 'dib',
    [NotificationType.GROUP_DIB_PARTICIPANT_PAID]: 'dib',
    [NotificationType.ITEM_PRICE_CHANGED]: 'action',
    [NotificationType.EVENT_STARTING]: 'action',
    [NotificationType.MAGIC_LINK]: 'action',
    [NotificationType.SUPER_ADMIN_ASSIGNED]: 'action',
    [NotificationType.DIB_REVEALED]: 'dib',
    [NotificationType.WISHLIST_INVITE]: 'group_invite',
    [NotificationType.WISHLIST_INVITE_ACCEPTED]: 'member_joined',
    [NotificationType.WISHLIST_COLLABORATOR_ADDED]: 'member_joined',
    [NotificationType.ITEM_EDITED]: 'action',
    [NotificationType.WISHLIST_REASSIGNED]: 'action',
    // Anonymous public wishlist activity
    [NotificationType.PUBLIC_WISHLIST_ITEM_DIBBED]: 'dib',
    [NotificationType.PUBLIC_WISHLIST_FOLLOWED]: 'member_joined',
  };

  // Check if this is a group dib initiator (looking for help)
  const isGroupDibInitiator = notification.type === NotificationType.ITEM_CLAIMED && metadata.isGroupDibInitiator;

  const actionMap: Record<NotificationType, string> = {
    [NotificationType.GROUP_INVITE]: 'invited you to join',
    [NotificationType.NEW_MEMBER_JOINED]: 'joined',
    [NotificationType.OFFLIST_IDEA_ADDED]: 'suggested',
    [NotificationType.ITEM_CLAIMED]: isGroupDibInitiator ? 'is looking for help with' : 'dibbed',
    [NotificationType.ITEM_COMMENT]: 'chatted about',
    [NotificationType.GROUP_DISBANDED]: 'disbanded',
    [NotificationType.GROUP_DIB_FILLED]: 'filled group gift for',
    [NotificationType.GROUP_DIB_JOINED]: 'joined your group dib on',
    [NotificationType.GROUP_DIB_LEFT]: 'left your group dib on',
    [NotificationType.GROUP_DIB_PROMOTED]: 'promoted you to manage',
    [NotificationType.GROUP_DIB_PURCHASED]: 'purchased',
    [NotificationType.GROUP_DIB_CONTRIBUTION_CHANGED]: 'changed contribution on',
    [NotificationType.GROUP_DIB_DEADLINE]: 'group dib deadline reached for',
    [NotificationType.GROUP_DIB_PARTICIPANT_PAID]: 'marked their contribution as paid for',
    [NotificationType.ITEM_PRICE_CHANGED]: 'price changed for',
    [NotificationType.EVENT_STARTING]: 'event starting',
    [NotificationType.MAGIC_LINK]: 'signed in',
    [NotificationType.SUPER_ADMIN_ASSIGNED]: 'made you admin of',
    [NotificationType.DIB_REVEALED]: 'saw that you dibbed',
    [NotificationType.WISHLIST_INVITE]: 'invited you to collaborate on',
    [NotificationType.WISHLIST_INVITE_ACCEPTED]: 'accepted your invite to',
    [NotificationType.WISHLIST_COLLABORATOR_ADDED]: 'added you as collaborator to',
    [NotificationType.ITEM_EDITED]: 'updated',
    [NotificationType.WISHLIST_REASSIGNED]: 'assigned to you',
    // Anonymous public wishlist activity
    [NotificationType.PUBLIC_WISHLIST_ITEM_DIBBED]: 'dibbed your item',
    [NotificationType.PUBLIC_WISHLIST_FOLLOWED]: 'followed your wishlist',
  };

  // For DIB_REVEALED, show "Owner saw that you dibbed Item" format
  // Don't show the full message as context since it's redundant
  const shouldHideContext = notification.type === NotificationType.DIB_REVEALED;

  return {
    id: notification.id,
    type: typeMap[notification.type] || 'action',
    actor: { name: actorName },
    action: actionMap[notification.type] || notification.title,
    subject: (metadata.groupName as string) || (metadata.itemName as string) || notification.title,
    context: shouldHideContext ? undefined : notification.message,
    timestamp: formatDistanceToNow(new Date(notification.createdAt), { addSuffix: true }),
  };
};

interface YouveGotSectionProps {
  firstName?: string;
}

export function YouveGotSection({ firstName = 'Friend' }: YouveGotSectionProps) {
  const [openPopoverId, setOpenPopoverId] = useState<string | null>(null);
  // Use stable default for SSR, then randomize on client to avoid hydration mismatch
  const [greeting, setGreeting] = useState(DEFAULT_GREETING);
  const isPageVisible = usePageVisibility();

  useEffect(() => {
    setGreeting(getGreeting());
  }, []);

  // Fetch real notification data
  const { data: activityData } = trpc.notification.getRecentActivity.useQuery(
    undefined,
    // Only poll when page is visible to reduce unnecessary API calls
    { refetchInterval: isPageVisible ? 30000 : false }
  );

  // Build events from real data
  const events: EventData[] = useMemo(() => {
    if (!activityData) return [];

    const result: EventData[] = [];

    // Add wishlist items (offlist ideas)
    if (activityData.wishlistItems.count > 0) {
      result.push({
        id: 'wishlist',
        name: activityData.wishlistItems.count === 1 ? 'new wishlist suggestion' : 'new wishlist suggestions',
        type: 'wishlist',
        icon: Gift,
        count: activityData.wishlistItems.count,
        details: activityData.wishlistItems.items.map((item) => ({
          id: item.id,
          title: (item.metadata as Record<string, unknown>)?.itemName as string || item.title,
          description: item.message,
          date: formatDistanceToNow(new Date(item.createdAt), { addSuffix: true }),
        })),
        notificationIds: activityData.wishlistItems.items.map((item) => item.id),
      });
    }

    // Add dibs claimed
    if (activityData.dibsClaimed.count > 0) {
      result.push({
        id: 'dib',
        name: activityData.dibsClaimed.count === 1 ? 'dib' : 'dibs',
        type: 'dib',
        icon: Check,
        count: activityData.dibsClaimed.count,
        details: activityData.dibsClaimed.items.map((item) => ({
          id: item.id,
          title: (item.metadata as Record<string, unknown>)?.itemName as string || item.title,
          description: item.message,
          date: formatDistanceToNow(new Date(item.createdAt), { addSuffix: true }),
        })),
        notificationIds: activityData.dibsClaimed.items.map((item) => item.id),
      });
    }

    // Add group invitations
    if (activityData.groupInvites.count > 0) {
      result.push({
        id: 'invitation',
        name: activityData.groupInvites.count === 1 ? 'group invitation waiting' : 'group invitations waiting',
        type: 'invitation',
        icon: Users,
        count: activityData.groupInvites.count,
        details: activityData.groupInvites.items.map((item) => ({
          id: item.id,
          title: (item.metadata as Record<string, unknown>)?.groupName as string || item.title,
          description: item.message,
          date: formatDistanceToNow(new Date(item.createdAt), { addSuffix: true }),
        })),
        notificationIds: activityData.groupInvites.items.map((item) => item.id),
      });
    }

    // Add public wishlist buzz (anonymous activity)
    if (activityData.publicWishlistBuzz?.count > 0) {
      result.push({
        id: 'public-buzz',
        name: activityData.publicWishlistBuzz.count === 1
          ? 'activity on your public wishlist'
          : 'activities on your public wishlists',
        type: 'wishlist',
        icon: Sparkles,
        count: activityData.publicWishlistBuzz.count,
        details: activityData.publicWishlistBuzz.items.map((item) => ({
          id: item.id,
          title: item.title,
          description: item.message,
          date: formatDistanceToNow(new Date(item.createdAt), { addSuffix: true }),
        })),
        notificationIds: activityData.publicWishlistBuzz.items.map((item) => item.id),
      });
    }

    return result;
  }, [activityData]);

  // Transform recent activity to ActivityItemData format for the ActivityFeed
  const groupActivities: ActivityItemData[] = useMemo(() => {
    if (!activityData?.recentActivity) return [];
    return activityData.recentActivity.map(notificationToActivity);
  }, [activityData]);

  // If no notifications or no actionable events, show a simple welcome message
  if (!activityData || activityData.totalUnread === 0 || events.length === 0) {
    return (
      <div className="mb-8">
        <div className="flex items-center gap-3 sm:gap-4 mb-2">
          <HomePageIconToggle pageType="dashboard" defaultIcon={Sparkles} />
          <MobilePageIcon icon={Sparkles} />
          <h1 className="font-heading text-3xl font-bold tracking-tight md:text-5xl">
            {greeting}, {firstName}!
          </h1>
        </div>
        <div className="text-lg text-base-content/60 ml-13 sm:ml-16">
          <span>You&apos;re all caught up! No new notifications.</span>
        </div>
      </div>
    );
  }

  return (
    <div className="mb-8">
      <div className="flex items-center gap-3 sm:gap-4 mb-2">
        <HomePageIconToggle pageType="dashboard" defaultIcon={Sparkles} />
        <MobilePageIcon icon={Sparkles} />
        <h1 className="font-heading text-5xl font-bold tracking-tight">
          {greeting}, {firstName}!
        </h1>
      </div>
      <div className="text-lg text-base-content/60 ml-13 sm:ml-16">
        <span>There&apos;s been{' '}</span>
        {events.map((event, idx) => (
          <React.Fragment key={event.id}>
            {idx > 0 && (
              <span className="text-base-content/60">
                {idx === events.length - 1 ? ', and ' : ', '}
              </span>
            )}
            {event.type === 'invitation' ? (
              <ActivityFeed
                title="Group Activity"
                icon={Users}
                type="group"
                count={groupActivities.length}
                activities={groupActivities}
                isOpen={openPopoverId === event.id}
                onOpenChange={(isOpen) =>
                  setOpenPopoverId(isOpen ? event.id : null)
                }
                notificationIds={event.notificationIds}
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
