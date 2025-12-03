/**
 * Home Screen - Dashboard with overview and quick actions
 */

import { useState, useCallback } from 'react';
import {
  ScrollView,
  RefreshControl,
  View as RNView,
  Pressable,
  StyleSheet,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  Text,
  Card,
  Avatar,
  Badge,
  Button,
  Icon,
  EmptyState,
  Divider,
} from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

// Helper functions
const getPinIcon = (path: string): { name: 'gift' | 'users' | 'star'; color: string } => {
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

const getActivityColor = (type: string): string => {
  switch (type) {
    case 'dib': return '#f59e0b';
    case 'item_added': return '#22c55e';
    case 'comment': return '#06b6d4';
    case 'gift_idea':
    case 'gift_idea_chip_in': return '#8b5cf6';
    default: return '#6b7280';
  }
};

export default function HomeScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const colors = useThemeColors();

  const groupsQuery = trpc.group.list.useQuery(undefined, { enabled: !!user });
  const wishlistsQuery = trpc.wishlist.listByUser.useQuery({}, { enabled: !!user });
  const activityQuery = trpc.notification.getCrossGroupActivity.useQuery(
    { limit: 5 },
    { enabled: !!user }
  );
  const unreadQuery = trpc.notification.getUnreadCount.useQuery(undefined, { enabled: !!user });
  const dibsCountQuery = trpc.dib.getActiveDibsCount.useQuery(undefined, { enabled: !!user });
  const pinsQuery = trpc.pin.list.useQuery(undefined, { enabled: !!user });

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
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Header */}
      <RNView style={styles.header}>
        <Text variant="h2">
          Welcome back{user?.name ? `, ${user.name.split(' ')[0]}` : ''}!
        </Text>
        <Text variant="body" color="muted">
          Here's what's happening with your wishlists
        </Text>
      </RNView>

      {/* Notification Banner */}
      {unreadCount > 0 && (
        <Pressable
          style={[styles.notificationBanner, { backgroundColor: colors.primary + '15' }]}
          onPress={() => router.push('/notifications')}
        >
          <RNView style={[styles.notificationIcon, { backgroundColor: colors.primary }]}>
            <Icon name="bell" size="sm" customColor="#fff" />
          </RNView>
          <Text variant="body" style={{ flex: 1, color: colors.primary }}>
            You have {unreadCount} unread notification{unreadCount > 1 ? 's' : ''}
          </Text>
          <Icon name="chevron-right" size="xs" customColor={colors.primary} />
        </Pressable>
      )}

      {/* Pinned Pages */}
      {pins.length > 0 && (
        <RNView style={styles.section}>
          <Text variant="h5" style={styles.sectionTitle}>Pinned</Text>
          <RNView style={styles.pinsGrid}>
            {pins.map((pin) => {
              const icon = getPinIcon(pin.path);
              return (
                <Pressable
                  key={pin.id}
                  style={[styles.pinCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => router.push(pin.path as any)}
                >
                  <RNView style={[styles.pinIcon, { backgroundColor: icon.color + '15' }]}>
                    <Icon name={icon.name} customColor={icon.color} size="sm" />
                  </RNView>
                  <Text variant="bodySm" numberOfLines={1} style={styles.pinTitle}>
                    {pin.title}
                  </Text>
                </Pressable>
              );
            })}
          </RNView>
        </RNView>
      )}

      {/* Quick Stats */}
      <RNView style={styles.section}>
        <Text variant="h5" style={styles.sectionTitle}>Quick Stats</Text>
        <RNView style={styles.statsRow}>
          <Pressable
            style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(tabs)/groups')}
          >
            <RNView style={[styles.statIconContainer, { backgroundColor: colors.primary + '15' }]}>
              <Icon name="users" customColor={colors.primary} size="md" />
            </RNView>
            <Text variant="h3">{groupsQuery.data?.length ?? 0}</Text>
            <Text variant="overline" color="muted">Groups</Text>
          </Pressable>

          <Pressable
            style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(tabs)/wishlists')}
          >
            <RNView style={[styles.statIconContainer, { backgroundColor: '#f59e0b15' }]}>
              <Icon name="gift" customColor="#f59e0b" size="md" />
            </RNView>
            <Text variant="h3">{wishlistsQuery.data?.length ?? 0}</Text>
            <Text variant="overline" color="muted">Wishlists</Text>
          </Pressable>

          <Pressable
            style={[styles.statCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(tabs)/dibs')}
          >
            <RNView style={[styles.statIconContainer, { backgroundColor: '#22c55e15' }]}>
              <Icon name="hand-paper-o" customColor="#22c55e" size="md" />
            </RNView>
            <Text variant="h3">{dibsCount}</Text>
            <Text variant="overline" color="muted">My Dibs</Text>
          </Pressable>
        </RNView>
      </RNView>

      {/* Recent Activity */}
      <RNView style={styles.section}>
        <RNView style={styles.sectionHeader}>
          <Text variant="h5">Recent Activity</Text>
          {activities.length > 0 && (
            <Pressable onPress={() => router.push('/notifications')}>
              <Text variant="label" color="primary">See All</Text>
            </Pressable>
          )}
        </RNView>

        {activities.length === 0 ? (
          <EmptyState
            icon={<Icon name="clock-o" size="xl" color="muted" />}
            title="No Recent Activity"
            description="Activity from your groups will appear here"
            compact
          />
        ) : (
          <RNView style={styles.activityList}>
            {activities.map((activity) => {
              const activityColor = getActivityColor(activity.type);
              return (
                <Pressable
                  key={activity.id}
                  style={[styles.activityCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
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
                  <Avatar
                    source={activity.actor.avatarUrl ?? undefined}
                    name={activity.actor.displayName ?? undefined}
                    size="md"
                  />
                  <RNView style={styles.activityContent}>
                    <Text variant="bodySm" numberOfLines={2}>
                      <Text variant="bodySm" weight="semibold">
                        {activity.actor.displayName || 'Someone'}
                      </Text>
                      {' '}{activity.action}{' '}
                      <Text variant="bodySm" weight="medium">
                        {activity.target}
                      </Text>
                    </Text>
                    <RNView style={styles.activityMeta}>
                      <Text variant="caption" color="muted">{activity.groupName}</Text>
                      <Text variant="caption" color="muted">{formatTimeAgo(activity.createdAt)}</Text>
                    </RNView>
                  </RNView>
                  <RNView style={[styles.activityIconBadge, { backgroundColor: activityColor + '15' }]}>
                    <Icon name="bell" customColor={activityColor} size="xs" />
                  </RNView>
                </Pressable>
              );
            })}
          </RNView>
        )}
      </RNView>

      {/* Quick Actions */}
      <RNView style={styles.section}>
        <Text variant="h5" style={styles.sectionTitle}>Quick Actions</Text>
        <RNView style={styles.actionsRow}>
          <Button
            variant="primary"
            leftIcon={<Icon name="plus" customColor="#fff" size="sm" />}
            onPress={() => router.push('/create-wishlist')}
            fullWidth
            style={styles.actionButton}
          >
            New Wishlist
          </Button>
          <Button
            variant="outline"
            leftIcon={<Icon name="sign-in" color="primary" size="sm" />}
            onPress={() => router.push('/join-group')}
            fullWidth
            style={styles.actionButton}
          >
            Join Group
          </Button>
        </RNView>
      </RNView>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
    paddingBottom: spacing[8],
  },
  header: {
    marginBottom: spacing[5],
    gap: spacing[1],
  },
  notificationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    marginBottom: spacing[5],
    gap: spacing[3],
  },
  notificationIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionTitle: {
    marginBottom: spacing[3],
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  pinsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  pinCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.DEFAULT,
    borderWidth: 1,
    flex: 1,
    minWidth: '45%',
    gap: spacing[2],
  },
  pinIcon: {
    width: 32,
    height: 32,
    borderRadius: borderRadius.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  pinTitle: {
    flex: 1,
  },
  statsRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  statCard: {
    flex: 1,
    padding: spacing[4],
    borderRadius: borderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
    gap: spacing[2],
  },
  statIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  activityList: {
    gap: spacing[2],
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing[3],
  },
  activityContent: {
    flex: 1,
    gap: spacing[1],
  },
  activityMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  activityIconBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  actionButton: {
    flex: 1,
  },
});
