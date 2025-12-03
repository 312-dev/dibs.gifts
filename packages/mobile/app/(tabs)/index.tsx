import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useState, useCallback } from 'react';
import { router } from 'expo-router';
import { Text, View } from '@/components/Themed';
import { useAuth } from '@/lib/auth';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

const getPinIcon = (path: string): { name: string; color: string } => {
  if (path.startsWith('/wishlist/')) return { name: 'gift', color: '#f59e0b' };
  if (path.startsWith('/group/')) return { name: 'users', color: '#06b6d4' };
  return { name: 'star', color: '#8b5cf6' };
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

const getActivityIcon = (type: string): { name: string; color: string } => {
  switch (type) {
    case 'dib':
      return { name: 'hand-rock-o', color: '#f59e0b' };
    case 'item_added':
      return { name: 'plus-circle', color: '#22c55e' };
    case 'comment':
      return { name: 'comment', color: '#06b6d4' };
    case 'gift_idea':
    case 'gift_idea_chip_in':
      return { name: 'lightbulb-o', color: '#8b5cf6' };
    default:
      return { name: 'bell', color: '#6b7280' };
  }
};

export default function HomeScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const groupsQuery = trpc.group.list.useQuery(undefined, {
    enabled: !!user,
  });

  const wishlistsQuery = trpc.wishlist.listByUser.useQuery({}, {
    enabled: !!user,
  });

  const activityQuery = trpc.notification.getCrossGroupActivity.useQuery(
    { limit: 5 },
    { enabled: !!user }
  );

  const unreadQuery = trpc.notification.getUnreadCount.useQuery(undefined, {
    enabled: !!user,
  });

  const dibsCountQuery = trpc.dib.getActiveDibsCount.useQuery(undefined, {
    enabled: !!user,
  });

  const pinsQuery = trpc.pin.list.useQuery(undefined, {
    enabled: !!user,
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      groupsQuery.refetch(),
      wishlistsQuery.refetch(),
      activityQuery.refetch(),
      unreadQuery.refetch(),
      dibsCountQuery.refetch(),
      pinsQuery.refetch(),
    ]);
    setRefreshing(false);
  }, [groupsQuery, wishlistsQuery, activityQuery, unreadQuery, dibsCountQuery, pinsQuery]);

  const activities = activityQuery.data?.activities ?? [];
  const unreadCount = unreadQuery.data?.count ?? 0;
  const dibsCount = dibsCountQuery.data?.count ?? 0;
  const pins = pinsQuery.data ?? [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.greeting}>
          Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}!
        </Text>
        <Text style={styles.subtitle}>Here's what's happening with your wishlists</Text>
      </View>

      {/* Notification Banner */}
      {unreadCount > 0 && (
        <TouchableOpacity
          style={[styles.notificationBanner, { backgroundColor: colors.tint + '15' }]}
          activeOpacity={0.7}
          onPress={() => router.push('/notifications')}
        >
          <View style={[styles.notificationIcon, { backgroundColor: colors.tint }]}>
            <FontAwesome name="bell" size={14} color="#fff" />
          </View>
          <Text style={[styles.notificationText, { color: colors.tint }]}>
            You have {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
          </Text>
          <FontAwesome name="chevron-right" size={12} color={colors.tint} />
        </TouchableOpacity>
      )}

      {/* Pinned Pages */}
      {pins.length > 0 && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Pinned</Text>
          </View>
          <View style={styles.pinsGrid}>
            {pins.map((pin) => {
              const icon = getPinIcon(pin.path);
              return (
                <TouchableOpacity
                  key={pin.id}
                  style={[styles.pinCard, { borderColor: colors.text + '15' }]}
                  activeOpacity={0.7}
                  onPress={() => router.push(pin.path as any)}
                >
                  <View style={[styles.pinIcon, { backgroundColor: icon.color + '15' }]}>
                    <FontAwesome name={icon.name as any} size={16} color={icon.color} />
                  </View>
                  <Text style={styles.pinTitle} numberOfLines={1}>
                    {pin.title}
                  </Text>
                  <FontAwesome name="thumb-tack" size={10} color={colors.text + '30'} style={styles.pinIndicator} />
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      )}

      {/* Quick Stats */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Stats</Text>
        <View style={styles.statsRow}>
          <TouchableOpacity
            style={[styles.statCard, { borderColor: colors.text + '15' }]}
            onPress={() => router.push('/(tabs)/groups')}
            activeOpacity={0.7}
          >
            <View style={[styles.statIconContainer, { backgroundColor: colors.tint + '15' }]}>
              <FontAwesome name="users" size={18} color={colors.tint} />
            </View>
            <Text style={styles.statNumber}>{groupsQuery.data?.length ?? 0}</Text>
            <Text style={styles.statLabel}>Groups</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, { borderColor: colors.text + '15' }]}
            onPress={() => router.push('/(tabs)/wishlists')}
            activeOpacity={0.7}
          >
            <View style={[styles.statIconContainer, { backgroundColor: '#f59e0b15' }]}>
              <FontAwesome name="gift" size={18} color="#f59e0b" />
            </View>
            <Text style={styles.statNumber}>{wishlistsQuery.data?.length ?? 0}</Text>
            <Text style={styles.statLabel}>Wishlists</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.statCard, { borderColor: colors.text + '15' }]}
            onPress={() => router.push('/(tabs)/dibs')}
            activeOpacity={0.7}
          >
            <View style={[styles.statIconContainer, { backgroundColor: '#22c55e15' }]}>
              <FontAwesome name="hand-paper-o" size={18} color="#22c55e" />
            </View>
            <Text style={styles.statNumber}>{dibsCount}</Text>
            <Text style={styles.statLabel}>My Dibs</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Recent Activity */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Activity</Text>
          {activities.length > 0 && (
            <TouchableOpacity onPress={() => router.push('/notifications')}>
              <Text style={[styles.seeAllText, { color: colors.tint }]}>See All</Text>
            </TouchableOpacity>
          )}
        </View>

        {activities.length === 0 ? (
          <View style={[styles.emptyState, { borderColor: colors.text + '15' }]}>
            <FontAwesome name="clock-o" size={32} color={colors.text + '30'} />
            <Text style={styles.emptyTitle}>No Recent Activity</Text>
            <Text style={styles.emptyText}>
              Activity from your groups will appear here
            </Text>
          </View>
        ) : (
          <View style={styles.activityList}>
            {activities.map((activity) => {
              const icon = getActivityIcon(activity.type);
              return (
                <TouchableOpacity
                  key={activity.id}
                  style={[styles.activityCard, { borderColor: colors.text + '15' }]}
                  activeOpacity={0.7}
                  onPress={() => {
                    if (activity.itemId) {
                      const groupId = (activity as any).groupId;
                      const itemUrl = groupId
                        ? `/item/${activity.itemId}?groupId=${groupId}`
                        : `/item/${activity.itemId}`;
                      router.push(itemUrl as any);
                    } else if (activity.wishlistId) {
                      router.push(`/wishlist/${activity.wishlistId}`);
                    }
                  }}
                >
                  {activity.actor.avatarUrl ? (
                    <Image
                      source={{ uri: activity.actor.avatarUrl }}
                      style={styles.activityAvatar}
                    />
                  ) : (
                    <View style={[styles.activityAvatarPlaceholder, { backgroundColor: colors.tint + '15' }]}>
                      <Text style={[styles.avatarInitial, { color: colors.tint }]}>
                        {activity.actor.displayName?.[0]?.toUpperCase() || '?'}
                      </Text>
                    </View>
                  )}
                  <View style={styles.activityContent}>
                    <Text style={styles.activityText} numberOfLines={2}>
                      <Text style={styles.activityActorName}>
                        {activity.actor.displayName || 'Someone'}
                      </Text>
                      {' '}{activity.action}{' '}
                      <Text style={styles.activityTarget}>{activity.target}</Text>
                    </Text>
                    <View style={styles.activityMeta}>
                      <Text style={styles.activityGroup}>{activity.groupName}</Text>
                      <Text style={styles.activityTime}>
                        {formatTimeAgo(activity.createdAt)}
                      </Text>
                    </View>
                  </View>
                  <View style={[styles.activityIcon, { backgroundColor: icon.color + '15' }]}>
                    <FontAwesome name={icon.name as any} size={12} color={icon.color} />
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.actionsRow}>
          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.tint }]}
            onPress={() => router.push('/create-wishlist')}
            activeOpacity={0.8}
          >
            <FontAwesome name="plus" size={16} color="#fff" />
            <Text style={styles.actionButtonText}>New Wishlist</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionButton, styles.actionButtonOutline, { borderColor: colors.tint }]}
            onPress={() => router.push('/join-group')}
            activeOpacity={0.8}
          >
            <FontAwesome name="sign-in" size={16} color={colors.tint} />
            <Text style={[styles.actionButtonText, { color: colors.tint }]}>Join Group</Text>
          </TouchableOpacity>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  header: {
    marginBottom: 20,
  },
  greeting: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    opacity: 0.6,
  },
  notificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    marginBottom: 20,
  },
  notificationIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  notificationText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  seeAllText: {
    fontSize: 14,
    fontWeight: '500',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  statIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    opacity: 0.6,
    textTransform: 'uppercase',
  },
  emptyState: {
    padding: 32,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 12,
    marginBottom: 4,
  },
  emptyText: {
    fontSize: 13,
    opacity: 0.5,
    textAlign: 'center',
  },
  activityList: {
    gap: 10,
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  activityAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },
  activityAvatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarInitial: {
    fontSize: 16,
    fontWeight: '600',
  },
  activityContent: {
    flex: 1,
  },
  activityText: {
    fontSize: 14,
    lineHeight: 20,
  },
  activityActorName: {
    fontWeight: '600',
  },
  activityTarget: {
    fontWeight: '500',
  },
  activityMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  activityGroup: {
    fontSize: 12,
    opacity: 0.5,
  },
  activityTime: {
    fontSize: 12,
    opacity: 0.4,
  },
  activityIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 8,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  actionButtonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 2,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  pinsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  pinCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
    minWidth: '45%',
    maxWidth: '100%',
  },
  pinIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  pinTitle: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  pinIndicator: {
    marginLeft: 6,
  },
});
