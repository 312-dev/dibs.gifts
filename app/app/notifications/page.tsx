'use client';

import { useState } from 'react';
import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import { Card, CardContent, Button, Badge, Skeleton, Select } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import { notifications } from '@/shared/lib/toast';
import { Gift, Users, MessageSquare, AlertCircle, Trophy, CheckCircle, UserPlus, BookOpen, Trash2, Filter, X } from 'lucide-react';
import { NotificationType } from '@/shared/types/notification';

const NOTIFICATION_TYPE_LABELS: Record<string, string> = {
  [NotificationType.GROUP_INVITE]: 'Group Invites',
  [NotificationType.NEW_MEMBER_JOINED]: 'New Members',
  [NotificationType.ITEM_CLAIMED]: 'Dibs Claimed',
  [NotificationType.OFFLIST_IDEA_ADDED]: 'Gift Suggestions',
  [NotificationType.ITEM_COMMENT]: 'Comments',
  [NotificationType.GROUP_DISBANDED]: 'Group Deleted',
  [NotificationType.GROUP_DIB_FILLED]: 'Group Dibs Filled',
  [NotificationType.EVENT_STARTING]: 'Event Reminders',
  [NotificationType.SUPER_ADMIN_ASSIGNED]: 'Admin Role',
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

  const { data: notificationsList, isLoading, refetch } = trpc.notification.list.useQuery({
    type: filterType === 'all' ? undefined : filterType,
    unreadOnly: showUnreadOnly || undefined,
    limit: 50,
  });
  const markAsRead = trpc.notification.markAsRead.useMutation();
  const markAllAsRead = trpc.notification.markAllAsRead.useMutation();
  const deleteNotification = trpc.notification.delete.useMutation();
  const clearAll = trpc.notification.clearAll.useMutation();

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
          action={
            <div className="flex gap-2">
              {notificationsList && notificationsList.some((n) => !n.isRead) && (
                <Button onClick={handleMarkAllAsRead} variant="outline" size="sm">
                  Mark All as Read
                </Button>
              )}
              {notificationsList && notificationsList.length > 0 && (
                <Button onClick={handleClearAll} variant="outline" size="sm" className="text-error hover:bg-error/10">
                  <Trash2 className="h-4 w-4 mr-1" />
                  Clear All
                </Button>
              )}
            </div>
          }
        />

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

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <Skeleton className="h-5 w-[50px]" />
                        <Skeleton className="h-4 w-[80px]" />
                      </div>
                      <Skeleton className="h-4 w-full" />
                    </div>
                    <Skeleton className="h-8 w-[100px]" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : notificationsList && notificationsList.length > 0 ? (
          <div className="space-y-3">
            {notificationsList.map((notification) => {
              const notificationType = (notification as any).type || 'DEFAULT';
              const priority = (notification as any).priority || 'MEDIUM';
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
                      <div className="flex-shrink-0 pt-1">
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
                            <Badge className={`text-xs border ${getNotificationBadgeColor(priority)}`}>
                              {priority.charAt(0) + priority.slice(1).toLowerCase()}
                            </Badge>
                            <span className="text-base-content/60 text-xs font-medium">
                              {formatDate(notification.createdAt)}
                            </span>
                          </div>
                        </div>
                        <h3 className="mb-1 font-semibold text-sm">{(notification as any).title}</h3>
                        <p className="text-base-content/60 text-sm">{notification.message}</p>
                      </div>
                      <div className="flex flex-shrink-0 gap-1">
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
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-base-content/60">No notifications yet.</p>
            </CardContent>
          </Card>
        )}
      </PageContainer>
    </AppLayout>
  );
}
