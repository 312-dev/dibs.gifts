'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import { Card, CardContent, Button, Badge, Skeleton } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import { notifications as mantineNotifications } from '@mantine/notifications';
import { Gift, Users, MessageSquare, AlertCircle, Trophy, CheckCircle, UserPlus, BoxOpen } from 'lucide-react';

export default function NotificationsPage() {
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const { data: notifications, isLoading, refetch } = trpc.notification.list.useQuery();
  const markAsRead = trpc.notification.markAsRead.useMutation();
  const markAllAsRead = trpc.notification.markAllAsRead.useMutation();

  if (!session?.user) return null;

  const handleMarkAsRead = async (id: string) => {
    try {
      await markAsRead.mutateAsync({ id });
      refetch();
    } catch {
      mantineNotifications.show({
        title: 'Error',
        message: 'Failed to mark as read',
        color: 'red',
      });
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllAsRead.mutateAsync();
      refetch();
      mantineNotifications.show({
        title: 'Success',
        message: 'All notifications marked as read!',
        color: 'green',
      });
    } catch {
      mantineNotifications.show({
        title: 'Error',
        message: 'Failed to mark all as read',
        color: 'red',
      });
    }
  };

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
        return <AlertCircle className="h-5 w-5 text-destructive" />;
      case 'ITEM_CLAIMED':
        return <CheckCircle className="h-5 w-5 text-success" />;
      case 'NEW_MEMBER_JOINED':
        return <UserPlus className="h-5 w-5 text-primary" />;
      case 'GROUP_DIB_FILLED':
        return <Trophy className="h-5 w-5 text-accent" />;
      case 'EVENT_STARTING':
        return <Gift className="h-5 w-5 text-primary" />;
      default:
        return <BoxOpen className="h-5 w-5 text-muted-foreground" />;
    }
  };

  const getNotificationBadgeColor = (priority: string) => {
    switch (priority) {
      case 'HIGH':
        return 'bg-destructive/15 text-destructive border-destructive/30';
      case 'MEDIUM':
        return 'bg-primary/15 text-primary border-primary/30';
      case 'LOW':
        return 'bg-muted text-muted-foreground border-border';
      default:
        return 'bg-muted text-muted-foreground border-border';
    }
  };

  return (
    <AppLayout user={session.user}>
      <PageContainer size="md">
        <PageHeader
          title="Notifications"
          description="Stay updated on your wishlists and groups"
          action={
            notifications && notifications.some((n) => !n.isRead) ? (
              <Button onClick={handleMarkAllAsRead} variant="outline">
                Mark All as Read
              </Button>
            ) : undefined
          }
          breadcrumbs={[
            { label: 'Home', href: '/dashboard' },
            { label: 'Notifications' },
          ]}
        />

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
        ) : notifications && notifications.length > 0 ? (
          <div className="space-y-3">
            {notifications.map((notification) => {
              const notificationType = (notification as any).type || 'DEFAULT';
              const priority = (notification as any).priority || 'MEDIUM';
              return (
                <Card
                  key={notification.id}
                  className={`overflow-hidden border-l-4 transition-all ${
                    notification.isRead
                      ? 'border-l-border bg-card'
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
                            <span className="text-muted-foreground text-xs font-medium">
                              {formatDate(notification.createdAt)}
                            </span>
                          </div>
                        </div>
                        <h3 className="mb-1 font-semibold text-sm">{(notification as any).title}</h3>
                        <p className="text-muted-foreground text-sm">{notification.message}</p>
                      </div>
                      {!notification.isRead && (
                        <Button
                          onClick={() => handleMarkAsRead(notification.id)}
                          variant="ghost"
                          size="sm"
                          className="flex-shrink-0"
                        >
                          Mark as read
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground">No notifications yet.</p>
            </CardContent>
          </Card>
        )}
      </PageContainer>
    </AppLayout>
  );
}
