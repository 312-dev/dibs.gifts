/**
 * Notifications Screen - User notifications list
 */

import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  Alert,
  View as RNView,
} from 'react-native';
import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Badge, EmptyState, PageLoading } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

type NotificationType =
  | 'GROUP_INVITE'
  | 'MAGIC_LINK'
  | 'GROUP_DISBANDED'
  | 'OFFLIST_IDEA_ADDED'
  | 'ITEM_COMMENT'
  | 'EVENT_STARTING'
  | 'NEW_MEMBER_JOINED'
  | 'ITEM_CLAIMED'
  | 'DIB_REVEALED'
  | 'ITEM_PRICE_CHANGED'
  | 'PUBLIC_WISHLIST_ITEM_DIBBED'
  | 'PUBLIC_WISHLIST_FOLLOWED'
  | string;

type FilterType = 'all' | 'unread';

const FILTER_OPTIONS: { key: FilterType; label: string; icon: string }[] = [
  { key: 'all', label: 'All', icon: 'inbox' },
  { key: 'unread', label: 'Unread', icon: 'circle' },
];

interface Notification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

const getNotificationIcon = (type: NotificationType): { name: string; color: string } => {
  switch (type) {
    case 'GROUP_INVITE':
      return { name: 'user-plus', color: '#3b82f6' };
    case 'NEW_MEMBER_JOINED':
      return { name: 'users', color: '#22c55e' };
    case 'ITEM_CLAIMED':
    case 'PUBLIC_WISHLIST_ITEM_DIBBED':
      return { name: 'hand-rock-o', color: '#f59e0b' };
    case 'OFFLIST_IDEA_ADDED':
      return { name: 'lightbulb-o', color: '#8b5cf6' };
    case 'ITEM_COMMENT':
      return { name: 'comment', color: '#06b6d4' };
    case 'EVENT_STARTING':
      return { name: 'calendar', color: '#ec4899' };
    case 'GROUP_DISBANDED':
      return { name: 'times-circle', color: '#ef4444' };
    case 'DIB_REVEALED':
      return { name: 'eye', color: '#10b981' };
    case 'ITEM_PRICE_CHANGED':
      return { name: 'dollar', color: '#f97316' };
    case 'PUBLIC_WISHLIST_FOLLOWED':
      return { name: 'heart', color: '#ec4899' };
    default:
      return { name: 'bell', color: '#6b7280' };
  }
};

const formatTimeAgo = (dateString: string): string => {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
};

export default function NotificationsScreen() {
  const colors = useThemeColors();
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<FilterType>('all');
  const utils = trpc.useUtils();

  const notificationsQuery = trpc.notification.list.useQuery({ limit: 100 });
  const unreadCountQuery = trpc.notification.getUnreadCount.useQuery();

  const markAsReadMutation = trpc.notification.markAsRead.useMutation({
    onSuccess: () => {
      utils.notification.list.invalidate();
      utils.notification.getUnreadCount.invalidate();
    },
  });

  const markAllAsReadMutation = trpc.notification.markAllAsRead.useMutation({
    onSuccess: () => {
      utils.notification.list.invalidate();
      utils.notification.getUnreadCount.invalidate();
    },
  });

  const deleteMutation = trpc.notification.delete.useMutation({
    onSuccess: () => {
      utils.notification.list.invalidate();
      utils.notification.getUnreadCount.invalidate();
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const clearAllMutation = trpc.notification.clearAll.useMutation({
    onSuccess: (data) => {
      utils.notification.list.invalidate();
      utils.notification.getUnreadCount.invalidate();
      Alert.alert('Success', `Cleared ${data.count} notifications`);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([notificationsQuery.refetch(), unreadCountQuery.refetch()]);
    setRefreshing(false);
  }, [notificationsQuery, unreadCountQuery]);

  const filterNotifications = (notifications: Notification[]): Notification[] => {
    if (activeFilter === 'unread') {
      return notifications.filter((n) => !n.isRead);
    }
    return notifications;
  };

  const handleDelete = (notification: Notification) => {
    Alert.alert(
      'Delete Notification',
      'Are you sure you want to delete this notification?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMutation.mutate({ id: notification.id }),
        },
      ]
    );
  };

  const handleClearAll = () => {
    Alert.alert(
      'Clear All Notifications',
      'This will permanently delete all your notifications. Are you sure?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: () => clearAllMutation.mutate(),
        },
      ]
    );
  };

  const handleNotificationPress = (notification: Notification) => {
    if (!notification.isRead) {
      markAsReadMutation.mutate({ id: notification.id });
    }

    const metadata = notification.metadata as Record<string, string> | undefined;
    if (metadata?.groupId && !metadata?.itemId && !metadata?.wishlistId) {
      router.push(`/group/${metadata.groupId}`);
    } else if (metadata?.wishlistId) {
      router.push(`/wishlist/${metadata.wishlistId}`);
    } else if (metadata?.itemId) {
      const groupId = metadata?.groupId;
      const itemUrl = groupId
        ? `/item/${metadata.itemId}?groupId=${groupId}`
        : `/item/${metadata.itemId}`;
      router.push(itemUrl as any);
    }
  };

  const allNotifications = (notificationsQuery.data?.items ?? []) as unknown as Notification[];
  const notifications = filterNotifications(allNotifications);
  const unreadCount = unreadCountQuery.data?.count ?? 0;

  if (notificationsQuery.isLoading) {
    return <PageLoading text="Loading notifications..." />;
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Notifications',
          headerRight: () => (
            <RNView style={styles.headerActions}>
              {unreadCount > 0 && (
                <Pressable
                  onPress={() => markAllAsReadMutation.mutate()}
                  disabled={markAllAsReadMutation.isPending}
                  style={styles.headerButton}
                >
                  {markAllAsReadMutation.isPending ? (
                    <ActivityIndicator size="small" color={colors.primary} />
                  ) : (
                    <Icon name="check-circle" size="md" customColor={colors.primary} />
                  )}
                </Pressable>
              )}
              {allNotifications.length > 0 && (
                <Pressable
                  onPress={handleClearAll}
                  disabled={clearAllMutation.isPending}
                  style={styles.headerButton}
                >
                  {clearAllMutation.isPending ? (
                    <ActivityIndicator size="small" color={colors.error} />
                  ) : (
                    <Icon name="trash-o" size="md" customColor={colors.error} />
                  )}
                </Pressable>
              )}
            </RNView>
          ),
        }}
      />

      {/* Filter Tabs */}
      <RNView style={[styles.filterContainer, { backgroundColor: colors.background, borderBottomColor: colors.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterTabs}>
          {FILTER_OPTIONS.map((filter) => {
            const isActive = activeFilter === filter.key;
            return (
              <Pressable
                key={filter.key}
                style={[
                  styles.filterTab,
                  isActive && { backgroundColor: colors.primary + '15' },
                ]}
                onPress={() => setActiveFilter(filter.key)}
              >
                <Icon
                  name={filter.icon as any}
                  size="xs"
                  customColor={isActive ? colors.primary : colors.textMuted}
                />
                <Text
                  variant="label"
                  style={{ color: isActive ? colors.primary : colors.textMuted }}
                >
                  {filter.label}
                </Text>
                {filter.key === 'unread' && unreadCount > 0 && (
                  <Badge variant="primary" size="sm">{unreadCount > 99 ? '99+' : unreadCount}</Badge>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </RNView>

      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {notifications.length === 0 ? (
          <EmptyState
            icon={<Icon name="bell-o" size="xl" color="muted" />}
            title={activeFilter === 'all' ? 'No Notifications' : 'No Unread Notifications'}
            description={activeFilter === 'all'
              ? "You're all caught up! New notifications will appear here."
              : 'No unread notifications to show.'}
            action={activeFilter !== 'all' ? { label: 'View All', onPress: () => setActiveFilter('all') } : undefined}
          />
        ) : (
          <RNView style={styles.notificationsList}>
            {notifications.map((notification) => {
              const icon = getNotificationIcon(notification.type);
              return (
                <RNView
                  key={notification.id}
                  style={[
                    styles.notificationCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                    !notification.isRead && { backgroundColor: colors.primary + '08' },
                  ]}
                >
                  <Pressable
                    style={styles.notificationTouchable}
                    onPress={() => handleNotificationPress(notification)}
                  >
                    <RNView
                      style={[styles.iconContainer, { backgroundColor: icon.color + '15' }]}
                    >
                      <Icon name={icon.name as any} size="md" customColor={icon.color} />
                    </RNView>
                    <RNView style={styles.notificationContent}>
                      <RNView style={styles.notificationHeader}>
                        <Text
                          variant="body"
                          weight={notification.isRead ? 'medium' : 'semibold'}
                          numberOfLines={1}
                          style={{ flex: 1 }}
                        >
                          {notification.title}
                        </Text>
                        {!notification.isRead && (
                          <RNView style={[styles.unreadDot, { backgroundColor: colors.primary }]} />
                        )}
                      </RNView>
                      <Text variant="caption" color="muted" numberOfLines={2}>
                        {notification.message}
                      </Text>
                      <Text variant="caption" color="muted" style={styles.notificationTime}>
                        {formatTimeAgo(notification.createdAt)}
                      </Text>
                    </RNView>
                  </Pressable>
                  <Pressable
                    style={styles.deleteButton}
                    onPress={() => handleDelete(notification)}
                    disabled={deleteMutation.isPending}
                  >
                    <Icon name="times" size="sm" color="muted" />
                  </Pressable>
                </RNView>
              );
            })}
          </RNView>
        )}
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
    paddingBottom: spacing[10],
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    paddingHorizontal: spacing[2.5],
  },
  filterContainer: {
    borderBottomWidth: 1,
  },
  filterTabs: {
    flexDirection: 'row',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    gap: spacing[2],
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
    gap: spacing[1.5],
  },
  notificationsList: {
    gap: spacing[3],
  },
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: borderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  notificationTouchable: {
    flex: 1,
    flexDirection: 'row',
    padding: spacing[3.5],
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing[3],
  },
  notificationContent: {
    flex: 1,
    gap: spacing[1],
  },
  deleteButton: {
    padding: spacing[3.5],
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  notificationTime: {
    marginTop: spacing[1],
  },
});
