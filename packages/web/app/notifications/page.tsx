'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import { PendingGroupInvites } from '@/shared/components/PendingGroupInvites';
import { Card, CardContent, Button, Badge, Skeleton } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import { notifications } from '@/shared/lib/toast';
import { Gift, Users, MessageSquare, AlertCircle, Trophy, CheckCircle, UserPlus, BookOpen, Trash2, Filter, X, Bell, Activity, BellRing, ChevronDown, Send, Lightbulb } from 'lucide-react';
import Link from 'next/link';
import { NotificationType } from '@/shared/types/notification';

const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  [NotificationType.GROUP_INVITE]: 'Group Invites',
  [NotificationType.NEW_MEMBER_JOINED]: 'New Members',
  [NotificationType.ITEM_CLAIMED]: 'Items Dibbed',
  [NotificationType.OFFLIST_IDEA_ADDED]: 'Gift Suggestions',
  [NotificationType.ITEM_COMMENT]: 'Comments',
  [NotificationType.GROUP_DISBANDED]: 'Group Deleted',
  [NotificationType.GROUP_DIB_FILLED]: 'Group Dibs Filled',
  [NotificationType.EVENT_STARTING]: 'Event Reminders',
  [NotificationType.SUPER_ADMIN_ASSIGNED]: 'Admin Role',
};

const MY_ACTIVITY_PAGE_SIZE = 10;

// Get human-readable action text for a notification type
const getActionText = (type: string, metadata?: Record<string, unknown>): string => {
  // Check if this is a group dib initiator (looking for help)
  if (type === NotificationType.ITEM_CLAIMED && metadata?.isGroupDibInitiator) {
    return 'is looking for help with';
  }

  const actionMap: Record<string, string> = {
    [NotificationType.GROUP_INVITE]: 'invited someone to join',
    [NotificationType.NEW_MEMBER_JOINED]: 'joined',
    [NotificationType.OFFLIST_IDEA_ADDED]: 'suggested',
    [NotificationType.ITEM_CLAIMED]: 'dibbed',
    [NotificationType.ITEM_COMMENT]: 'chatted about',
    [NotificationType.GROUP_DISBANDED]: 'disbanded',
    [NotificationType.GROUP_DIB_FILLED]: 'filled group gift for',
    [NotificationType.GROUP_DIB_JOINED]: 'joined a group dib on',
    [NotificationType.GROUP_DIB_LEFT]: 'left a group dib on',
    [NotificationType.GROUP_DIB_PROMOTED]: 'was promoted to manage',
    [NotificationType.GROUP_DIB_PURCHASED]: 'purchased',
    [NotificationType.GROUP_DIB_CONTRIBUTION_CHANGED]: 'changed contribution on',
    [NotificationType.GROUP_DIB_DEADLINE]: 'group dib deadline for',
    [NotificationType.ITEM_PRICE_CHANGED]: 'price changed for',
    [NotificationType.EVENT_STARTING]: 'event starting',
    [NotificationType.MAGIC_LINK]: 'signed in',
    [NotificationType.SUPER_ADMIN_ASSIGNED]: 'made you admin of',
    [NotificationType.DIB_REVEALED]: 'saw that you dibbed',
    [NotificationType.WISHLIST_INVITE]: 'invited to collaborate on',
    [NotificationType.WISHLIST_INVITE_ACCEPTED]: 'accepted invite to collaborate on',
    [NotificationType.WISHLIST_COLLABORATOR_ADDED]: 'added as collaborator to',
    [NotificationType.ITEM_EDITED]: 'updated',
  };
  return actionMap[type] || 'performed action';
};

// Get URLs for different entities mentioned in notifications
const getGroupUrl = (metadata?: Record<string, unknown>): string | undefined => {
  if (!metadata?.groupId) return undefined;
  return `/groups/${metadata.groupId}`;
};

const getWishlistUrl = (metadata?: Record<string, unknown>): string | undefined => {
  if (metadata?.actionUrl) return metadata.actionUrl as string;
  if (!metadata?.wishlistId) return undefined;
  return `/wishlists/${metadata.wishlistId}`;
};

const getEventUrl = (metadata?: Record<string, unknown>): string | undefined => {
  if (metadata?.actionUrl) return metadata.actionUrl as string;
  if (!metadata?.eventId) return undefined;
  return `/events/${metadata.eventId}`;
};

// Render notification message with inline links
const renderNotificationMessage = (
  message: string,
  type: NotificationType,
  metadata?: Record<string, unknown>
): React.ReactNode => {
  if (!metadata) return message;

  const groupUrl = getGroupUrl(metadata);
  const wishlistUrl = getWishlistUrl(metadata);
  const eventUrl = getEventUrl(metadata);
  const groupName = metadata.groupName as string | undefined;
  const itemName = metadata.itemName as string | undefined;
  const eventName = metadata.eventName as string | undefined;
  const wishlistName = metadata.wishlistName as string | undefined;

  // For group-related notifications, link the group name
  if (groupName && groupUrl && message.includes(`"${groupName}"`)) {
    const parts = message.split(`"${groupName}"`);
    return (
      <>
        {parts[0]}&quot;<Link href={groupUrl} className="text-primary hover:underline font-medium">{groupName}</Link>&quot;{parts.slice(1).join(`"${groupName}"`)}
      </>
    );
  }

  // For item-related notifications, link the item name to the wishlist
  if (itemName && wishlistUrl && message.includes(`"${itemName}"`)) {
    const parts = message.split(`"${itemName}"`);
    return (
      <>
        {parts[0]}&quot;<Link href={wishlistUrl} className="text-primary hover:underline font-medium">{itemName}</Link>&quot;{parts.slice(1).join(`"${itemName}"`)}
      </>
    );
  }

  // For event notifications, link the event name
  if (eventName && eventUrl && message.includes(`"${eventName}"`)) {
    const parts = message.split(`"${eventName}"`);
    return (
      <>
        {parts[0]}&quot;<Link href={eventUrl} className="text-primary hover:underline font-medium">{eventName}</Link>&quot;{parts.slice(1).join(`"${eventName}"`)}
      </>
    );
  }

  // For wishlist notifications without item name, link the wishlist name
  if (wishlistName && wishlistUrl && message.includes(wishlistName)) {
    const parts = message.split(wishlistName);
    return (
      <>
        {parts[0]}<Link href={wishlistUrl} className="text-primary hover:underline font-medium">{wishlistName}</Link>{parts.slice(1).join(wishlistName)}
      </>
    );
  }

  return message;
};

export default function NotificationsPage() {
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });
  const [filterType, setFilterType] = useState<NotificationType | 'all'>('all');
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);
  const [notificationsOffset, setNotificationsOffset] = useState(0);
  const [allNotifications, setAllNotifications] = useState<any[]>([]);

  const NOTIFICATIONS_PAGE_SIZE = 20;

  const { data: notificationsData, isLoading, isFetching: isFetchingNotifications, refetch } = trpc.notification.list.useQuery({
    type: filterType === 'all' ? undefined : filterType,
    unreadOnly: showUnreadOnly || undefined,
    limit: NOTIFICATIONS_PAGE_SIZE,
    offset: notificationsOffset,
  });

  // Debug logging
  useEffect(() => {
    console.log('Notifications query state:', {
      isLoading,
      isFetching: isFetchingNotifications,
      hasData: !!notificationsData,
      itemsCount: notificationsData?.items?.length,
      total: notificationsData?.total,
      allNotificationsCount: allNotifications.length,
    });
  }, [isLoading, isFetchingNotifications, notificationsData, allNotifications]);

  // Accumulate notifications when new data arrives
  useEffect(() => {
    if (notificationsData?.items) {
      if (notificationsOffset === 0) {
        // Reset when offset is 0 (initial load or filter change)
        setAllNotifications(notificationsData.items);
      } else {
        // Append new items when loading more
        setAllNotifications(prev => {
          const existingIds = new Set(prev.map(item => item.id));
          const newItems = notificationsData.items.filter(item => !existingIds.has(item.id));
          return [...prev, ...newItems];
        });
      }
    }
  }, [notificationsData, notificationsOffset]);

  // Reset notifications offset when filters change
  useEffect(() => {
    setNotificationsOffset(0);
    setAllNotifications([]);
  }, [filterType, showUnreadOnly]);

  const handleLoadMoreNotifications = useCallback(() => {
    if (!isFetchingNotifications && notificationsData?.hasMore) {
      setNotificationsOffset(prev => prev + NOTIFICATIONS_PAGE_SIZE);
    }
  }, [isFetchingNotifications, notificationsData?.hasMore, NOTIFICATIONS_PAGE_SIZE]);

  // Intersection observer refs for infinite scroll
  const notificationsObserverRef = useRef<IntersectionObserver | null>(null);
  const notificationsLoadMoreRef = useRef<HTMLDivElement | null>(null);

  // Set up intersection observer for notifications infinite scroll
  useEffect(() => {
    const options = {
      root: null,
      rootMargin: '100px',
      threshold: 0.1,
    };

    notificationsObserverRef.current = new IntersectionObserver((entries) => {
      const [entry] = entries;
      if (entry.isIntersecting && notificationsData?.hasMore && !isFetchingNotifications) {
        handleLoadMoreNotifications();
      }
    }, options);

    const currentRef = notificationsLoadMoreRef.current;
    if (currentRef && notificationsObserverRef.current) {
      notificationsObserverRef.current.observe(currentRef);
    }

    return () => {
      if (notificationsObserverRef.current && currentRef) {
        notificationsObserverRef.current.unobserve(currentRef);
      }
    };
  }, [notificationsData?.hasMore, isFetchingNotifications, handleLoadMoreNotifications]);

  const utils = trpc.useUtils();

  // Mutations with automatic query invalidation
  const invalidateNotificationQueries = useCallback(() => {
    utils.notification.list.invalidate();
    utils.notification.getUnreadCount.invalidate();
    // Reset pagination state when data changes
    setNotificationsOffset(0);
    setAllNotifications([]);
  }, [utils]);

  const markAsRead = trpc.notification.markAsRead.useMutation({
    onSuccess: invalidateNotificationQueries,
  });
  const markAllAsRead = trpc.notification.markAllAsRead.useMutation({
    onSuccess: invalidateNotificationQueries,
  });
  const deleteNotification = trpc.notification.delete.useMutation({
    onSuccess: invalidateNotificationQueries,
  });
  const clearAll = trpc.notification.clearAll.useMutation({
    onSuccess: invalidateNotificationQueries,
  });

  if (!session?.user) return null;

  const handleMarkAsRead = async (id: string) => {
    try {
      await markAsRead.mutateAsync({ id });
      refetch();
    } catch (error) {
      notifications.error('Failed to mark as read', error);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead.mutateAsync();
      refetch();
      notifications.success('All notifications marked as read!');
    } catch (error) {
      notifications.error('Failed to mark all as read', error);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteNotification.mutateAsync({ id });
      refetch();
    } catch (error) {
      notifications.error('Failed to delete notification', error);
    }
  };

  const handleClearAll = async () => {
    if (!confirm('Are you sure you want to delete all notifications? This cannot be undone.')) {
      return;
    }
    try {
      const result = await clearAll.mutateAsync();
      refetch();
      notifications.success(`Cleared ${result.count} notifications`);
    } catch (error) {
      notifications.error('Failed to clear notifications', error);
    }
  };

  const resetFilters = () => {
    setFilterType('all');
    setShowUnreadOnly(false);
  };

  const hasActiveFilters = filterType !== 'all' || showUnreadOnly;

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    const diff = now.getTime() - d.getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(diff / 3600000);
    const days = Math.floor(diff / 86400000);

    if (minutes < 1) return 'Just now';
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 7) return `${days}d ago`;
    return d.toLocaleDateString();
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'GROUP_INVITE':
        return <Users className="h-5 w-5 text-primary" />;
      case 'OFFLIST_IDEA_ADDED':
        return <Gift className="h-5 w-5 text-accent" />;
      case 'ITEM_COMMENT':
        return <MessageSquare className="h-5 w-5 text-secondary" />;
      case 'GROUP_DISBANDED':
        return <AlertCircle className="h-5 w-5 text-error" />;
      case 'ITEM_CLAIMED':
        return <CheckCircle className="h-5 w-5 text-success" />;
      case 'NEW_MEMBER_JOINED':
        return <UserPlus className="h-5 w-5 text-primary" />;
      case 'GROUP_DIB_FILLED':
        return <Trophy className="h-5 w-5 text-accent" />;
      case 'EVENT_STARTING':
        return <Gift className="h-5 w-5 text-primary" />;
      default:
        return <BookOpen className="h-5 w-5 text-base-content/60" />;
    }
  };

  const getNotificationBadgeColor = (priority: string) => {
    switch (priority) {
      case 'HIGH':
        return 'bg-error/15 text-error border-error/30';
      case 'MEDIUM':
        return 'bg-primary/15 text-primary border-primary/30';
      case 'LOW':
        return 'bg-base-200 text-base-content/60 border-base-300';
      default:
        return 'bg-base-200 text-base-content/60 border-base-300';
    }
  };

  return (
    <AppLayout user={session.user}>
      <PageContainer size="md">
        <PageHeader
          title="Notifications"
          description="Stay updated on your wishlists and groups"
          icon={BellRing}
          pinnable={{ path: '/notifications', title: 'Notifications' }}
          action={
            <div className="flex gap-2">
              {allNotifications && allNotifications.some((n) => !n.isRead) && (
                <Button onClick={handleMarkAllAsRead} variant="outline" size="sm">
                  Mark All as Read
                </Button>
              )}
              {allNotifications && allNotifications.length > 0 && (
                <Button onClick={handleClearAll} variant="outline" size="sm" className="text-error hover:bg-error/10">
                  <Trash2 className="h-4 w-4 mr-1" />
                  Clear All
                </Button>
              )}
            </div>
          }
        />

        {/* Pending Group Invites */}
        <PendingGroupInvites variant="banner" />

        {/* Notifications Content */}
        <div>
            {/* Filters */}
            <div className="mb-6 flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-base-content/60" />
            <span className="text-sm font-medium text-base-content/60">Filter:</span>
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value as NotificationType | 'all')}
            className="select select-sm select-bordered"
          >
            <option value="all">All Types</option>
            {Object.entries(NOTIFICATION_TYPE_LABELS).map(([type, label]) => (
              <option key={type} value={type}>
                {label}
              </option>
            ))}
          </select>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showUnreadOnly}
              onChange={(e) => setShowUnreadOnly(e.target.checked)}
              className="checkbox checkbox-sm checkbox-primary"
            />
            <span className="text-sm">Unread only</span>
          </label>

          {hasActiveFilters && (
            <Button onClick={resetFilters} variant="ghost" size="sm" className="text-base-content/60">
              <X className="h-4 w-4 mr-1" />
              Clear filters
            </Button>
          )}
        </div>

        {isLoading && allNotifications.length === 0 ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <Skeleton className="h-5 w-[50px]" />
                        <Skeleton className="h-4 w-20" />
                      </div>
                      <Skeleton className="h-4 w-full" />
                    </div>
                    <Skeleton className="h-8 w-[100px]" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : allNotifications.length > 0 ? (
          <div className="space-y-3">
            {allNotifications.map((notification) => {
              const notificationType = (notification as any).type || 'DEFAULT';
              const priority = (notification as any).priority || 'MEDIUM';
              const metadata = (notification as any).metadata as Record<string, unknown> | undefined;
              return (
                <Card
                  key={notification.id}
                  className={`overflow-hidden border-l-4 transition-colors ${
                    notification.isRead
                      ? 'border-l-base-300 bg-base-200'
                      : 'border-l-primary bg-primary/5 border-primary/20'
                  }`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className="shrink-0 pt-1">
                        {getNotificationIcon(notificationType)}
                      </div>
                      <div className="flex-1">
                        <div className="mb-2 flex items-start justify-between">
                          <div className="flex items-center gap-2">
                            {!notification.isRead && (
                              <Badge variant="default" className="text-xs">
                                New
                              </Badge>
                            )}
                            <span className="text-base-content/60 text-xs font-medium">
                              {formatDate(notification.createdAt)}
                            </span>
                          </div>
                        </div>
                        <h3 className="mb-1 font-semibold text-sm">{(notification as any).title}</h3>
                        <p className="text-base-content/60 text-sm">
                          {renderNotificationMessage(notification.message, notificationType, metadata)}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        {!notification.isRead && (
                          <Button
                            onClick={() => handleMarkAsRead(notification.id)}
                            variant="ghost"
                            size="sm"
                          >
                            Mark as read
                          </Button>
                        )}
                        <Button
                          onClick={() => handleDelete(notification.id)}
                          variant="ghost"
                          size="sm"
                          className="text-error hover:bg-error/10"
                          aria-label="Delete notification"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {/* Infinite scroll trigger */}
            {notificationsData?.hasMore && (
              <div ref={notificationsLoadMoreRef} className="py-4">
                {isFetchingNotifications && (
                  <div className="flex justify-center">
                    <span className="loading loading-spinner loading-md"></span>
                  </div>
                )}
              </div>
            )}

            {/* Show total count */}
            {notificationsData?.total && notificationsData.total > 0 && (
              <p className="text-center text-xs text-base-content/40 pt-4">
                Showing {allNotifications.length} of {notificationsData.total} notifications
              </p>
            )}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-base-content/60">No notifications yet.</p>
            </CardContent>
          </Card>
        )}
        </div>
      </PageContainer>
    </AppLayout>
  );
}
