import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { useState, useCallback } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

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

// Match web's filter options exactly - type dropdown + unread checkbox
// Web doesn't have category-based filters like "groups", "dibs", "social"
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
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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

  // Filter notifications - matches web's unread-only filter behavior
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
    // Mark as read if not already
    if (!notification.isRead) {
      markAsReadMutation.mutate({ id: notification.id });
    }

    // Navigate based on notification type and metadata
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

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Notifications',
          headerRight: () => (
            <View style={styles.headerActions}>
              {unreadCount > 0 && (
                <TouchableOpacity
                  onPress={() => markAllAsReadMutation.mutate()}
                  disabled={markAllAsReadMutation.isPending}
                  style={styles.headerButton}
                >
                  {markAllAsReadMutation.isPending ? (
                    <ActivityIndicator size="small" color={colors.tint} />
                  ) : (
                    <FontAwesome name="check-circle" size={20} color={colors.tint} />
                  )}
                </TouchableOpacity>
              )}
              {allNotifications.length > 0 && (
                <TouchableOpacity
                  onPress={handleClearAll}
                  disabled={clearAllMutation.isPending}
                  style={styles.headerButton}
                >
                  {clearAllMutation.isPending ? (
                    <ActivityIndicator size="small" color="#ef4444" />
                  ) : (
                    <FontAwesome name="trash-o" size={20} color="#ef4444" />
                  )}
                </TouchableOpacity>
              )}
            </View>
          ),
        }}
      />

      {/* Filter Tabs */}
      <View style={[styles.filterContainer, { borderBottomColor: colors.text + '10' }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterTabs}>
          {FILTER_OPTIONS.map((filter) => {
            const isActive = activeFilter === filter.key;
            return (
              <TouchableOpacity
                key={filter.key}
                style={[
                  styles.filterTab,
                  isActive && { backgroundColor: colors.tint + '15' },
                ]}
                onPress={() => setActiveFilter(filter.key)}
              >
                <FontAwesome
                  name={filter.icon as any}
                  size={14}
                  color={isActive ? colors.tint : colors.text + '60'}
                />
                <Text
                  style={[
                    styles.filterTabText,
                    { color: isActive ? colors.tint : colors.text + '60' },
                  ]}
                >
                  {filter.label}
                </Text>
                {filter.key === 'unread' && unreadCount > 0 && (
                  <View style={[styles.filterBadge, { backgroundColor: colors.tint }]}>
                    <Text style={styles.filterBadgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {notificationsQuery.isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.tint} />
          </View>
        ) : notifications.length === 0 ? (
          <View style={styles.emptyState}>
            <FontAwesome name="bell-o" size={48} color={colors.text + '30'} />
            <Text style={styles.emptyTitle}>
              {activeFilter === 'all' ? 'No Notifications' : `No ${FILTER_OPTIONS.find(f => f.key === activeFilter)?.label} Notifications`}
            </Text>
            <Text style={styles.emptyText}>
              {activeFilter === 'all'
                ? "You're all caught up! New notifications will appear here."
                : `No ${activeFilter} notifications to show.`}
            </Text>
            {activeFilter !== 'all' && (
              <TouchableOpacity
                style={[styles.viewAllButton, { borderColor: colors.tint }]}
                onPress={() => setActiveFilter('all')}
              >
                <Text style={[styles.viewAllText, { color: colors.tint }]}>View All</Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.notificationsList}>
            {notifications.map((notification) => {
              const icon = getNotificationIcon(notification.type);
              return (
                <View
                  key={notification.id}
                  style={[
                    styles.notificationCard,
                    { borderColor: colors.text + '15' },
                    !notification.isRead && styles.unreadCard,
                  ]}
                >
                  <TouchableOpacity
                    style={styles.notificationTouchable}
                    activeOpacity={0.7}
                    onPress={() => handleNotificationPress(notification)}
                  >
                    <View
                      style={[styles.iconContainer, { backgroundColor: icon.color + '15' }]}
                    >
                      <FontAwesome name={icon.name as any} size={18} color={icon.color} />
                    </View>
                    <View style={styles.notificationContent}>
                      <View style={styles.notificationHeader}>
                        <Text
                          style={[
                            styles.notificationTitle,
                            !notification.isRead && styles.unreadTitle,
                          ]}
                          numberOfLines={1}
                        >
                          {notification.title}
                        </Text>
                        {!notification.isRead && (
                          <View style={[styles.unreadDot, { backgroundColor: colors.tint }]} />
                        )}
                      </View>
                      <Text style={styles.notificationMessage} numberOfLines={2}>
                        {notification.message}
                      </Text>
                      <Text style={styles.notificationTime}>
                        {formatTimeAgo(notification.createdAt)}
                      </Text>
                    </View>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => handleDelete(notification)}
                    disabled={deleteMutation.isPending}
                  >
                    <FontAwesome name="times" size={16} color={colors.text + '40'} />
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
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
    padding: 16,
    paddingBottom: 40,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    paddingHorizontal: 10,
  },
  markAllText: {
    fontSize: 14,
    fontWeight: '500',
  },
  filterContainer: {
    borderBottomWidth: 1,
  },
  filterTabs: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
  },
  filterTabText: {
    fontSize: 13,
    fontWeight: '500',
  },
  filterBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
    minWidth: 20,
    alignItems: 'center',
  },
  filterBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  viewAllButton: {
    marginTop: 16,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
    maxWidth: 250,
  },
  notificationsList: {
    gap: 12,
  },
  notificationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  notificationTouchable: {
    flex: 1,
    flexDirection: 'row',
    padding: 14,
  },
  unreadCard: {
    backgroundColor: 'rgba(59, 130, 246, 0.05)',
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  notificationContent: {
    flex: 1,
  },
  deleteButton: {
    padding: 14,
  },
  notificationHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  notificationTitle: {
    fontSize: 15,
    fontWeight: '500',
    flex: 1,
  },
  unreadTitle: {
    fontWeight: '600',
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  notificationMessage: {
    fontSize: 14,
    opacity: 0.7,
    lineHeight: 20,
  },
  notificationTime: {
    fontSize: 12,
    opacity: 0.5,
    marginTop: 6,
  },
});
