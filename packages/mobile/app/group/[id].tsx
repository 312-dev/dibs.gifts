/**
 * Group Detail Screen
 */

import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Alert,
  View as RNView,
  ActivityIndicator,
} from 'react-native';
import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  Text,
  Icon,
  Avatar,
  Badge,
  Button,
  PageLoading,
  EmptyState,
} from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function GroupDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const colors = useThemeColors();
  const { user } = useAuth();
  const utils = trpc.useUtils();

  const groupQuery = trpc.group.getById.useQuery({ id: id! }, { enabled: !!id });
  const membersQuery = trpc.group.listMembers.useQuery({ groupId: id! }, { enabled: !!id });
  const wishlistsQuery = trpc.wishlist.listByGroup.useQuery({ groupId: id! }, { enabled: !!id });
  const eventsQuery = trpc.event.listByGroup.useQuery({ groupId: id!, includeStats: true }, { enabled: !!id });

  // Pin functionality
  const pinPath = `/group/${id}`;
  const isPinnedQuery = trpc.pin.isPinned.useQuery({ path: pinPath }, { enabled: !!id });
  const isPinned = isPinnedQuery.data ?? false;

  const pinMutation = trpc.pin.pin.useMutation({
    onSuccess: () => {
      isPinnedQuery.refetch();
      utils.pin.list.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const unpinMutation = trpc.pin.unpin.useMutation({
    onSuccess: () => {
      isPinnedQuery.refetch();
      utils.pin.list.invalidate();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const handleTogglePin = () => {
    if (!groupQuery.data) return;
    if (isPinned) {
      unpinMutation.mutate({ path: pinPath });
    } else {
      pinMutation.mutate({ path: pinPath, title: groupQuery.data.name });
    }
  };

  const leaveMutation = trpc.group.leaveGroup.useMutation({
    onSuccess: () => {
      utils.group.list.invalidate();
      Alert.alert('Left Group', 'You have left the group.', [
        { text: 'OK', onPress: () => router.replace('/(tabs)/groups') },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleLeaveGroup = () => {
    if (!id) return;
    Alert.alert(
      'Leave Group',
      'Are you sure you want to leave this group? You will no longer see wishlists from this group.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: () => leaveMutation.mutate({ groupId: id }),
        },
      ]
    );
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([groupQuery.refetch(), membersQuery.refetch(), wishlistsQuery.refetch(), eventsQuery.refetch()]);
    setRefreshing(false);
  }, [groupQuery, membersQuery, wishlistsQuery, eventsQuery]);

  if (groupQuery.isLoading) {
    return <PageLoading text="Loading group..." />;
  }

  const group = groupQuery.data;
  const members = membersQuery.data ?? [];
  const wishlists = wishlistsQuery.data ?? [];
  const events = eventsQuery.data ?? [];

  if (!group) {
    return (
      <RNView style={[styles.errorContainer, { backgroundColor: colors.background }]}>
        <Text variant="body" color="muted">Group not found</Text>
      </RNView>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: group.name,
          headerRight: () => (
            <RNView style={styles.headerButtons}>
              <Pressable
                onPress={handleTogglePin}
                disabled={pinMutation.isPending || unpinMutation.isPending}
                style={styles.headerButton}
              >
                {pinMutation.isPending || unpinMutation.isPending ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Icon
                    name="thumb-tack"
                    size="sm"
                    customColor={isPinned ? colors.primary : colors.textMuted}
                    style={isPinned ? undefined : { transform: [{ rotate: '45deg' }] }}
                  />
                )}
              </Pressable>
              <Pressable
                onPress={() => router.push(`/group/${id}/edit`)}
                style={styles.headerButton}
              >
                <Icon name="pencil" size="sm" customColor={colors.primary} />
              </Pressable>
              <Pressable
                onPress={() => router.push(`/group/${id}/invite`)}
                style={styles.headerButton}
              >
                <Icon name="user-plus" size="sm" customColor={colors.primary} />
              </Pressable>
            </RNView>
          ),
        }}
      />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Group Header */}
        <RNView style={styles.header}>
          <RNView style={[styles.groupIcon, { backgroundColor: colors.secondary + '20' }]}>
            <Icon name="users" size="xl" customColor={colors.secondary} />
          </RNView>
          <Text variant="h2" style={styles.groupName}>{group.name}</Text>
          {group.description && (
            <Text variant="body" color="muted" style={styles.description}>
              {group.description}
            </Text>
          )}
        </RNView>

        {/* Members Section */}
        <RNView style={styles.section}>
          <RNView style={styles.sectionHeader}>
            <Text variant="h5">Members ({members.length})</Text>
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Icon name="cog" size="xs" color="primary" />}
              onPress={() => router.push(`/group/${id}/members`)}
            >
              Manage
            </Button>
          </RNView>
          <RNView style={styles.membersList}>
            {members.slice(0, 6).map((member) => (
              <Pressable
                key={member.id}
                style={[styles.memberItem, { backgroundColor: colors.surface, borderColor: colors.border }]}
                onPress={() => router.push(`/group/${id}/members`)}
              >
                <Avatar
                  source={member.user.effectiveAvatarUrl || undefined}
                  name={member.user.effectiveDisplayName || 'Unknown'}
                  size="md"
                />
                <RNView style={styles.memberInfo}>
                  <Text variant="body" weight="medium" numberOfLines={1}>
                    {member.user.effectiveDisplayName || 'Unknown'}
                  </Text>
                  <Text variant="caption" color="muted" style={{ textTransform: 'capitalize' }}>
                    {member.role}
                  </Text>
                </RNView>
                {member.isSuperAdmin && (
                  <RNView style={[styles.ownerBadge, { backgroundColor: colors.primary + '20' }]}>
                    <Icon name="star" size="xs" customColor={colors.primary} />
                  </RNView>
                )}
              </Pressable>
            ))}
            {members.length > 6 && (
              <Pressable
                style={styles.viewAllButton}
                onPress={() => router.push(`/group/${id}/members`)}
              >
                <Text variant="label" color="primary">
                  View all {members.length} members
                </Text>
              </Pressable>
            )}
          </RNView>
        </RNView>

        {/* Events Section */}
        <RNView style={styles.section}>
          <RNView style={styles.sectionHeader}>
            <Text variant="h5">Events ({events.length})</Text>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Icon name="plus" size="xs" customColor="#fff" />}
              onPress={() => router.push(`/group/${id}/create-event`)}
            >
              New Event
            </Button>
          </RNView>
          {events.length === 0 ? (
            <EmptyState
              icon={<Icon name="calendar" size="xl" color="muted" />}
              title="No events yet"
              description="Create an event to organize gift-giving occasions"
              compact
            />
          ) : (
            <RNView style={styles.eventsList}>
              {events.map((event) => (
                <Pressable
                  key={event.id}
                  style={[styles.eventCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => router.push(`/group/${id}/event/${event.id}`)}
                >
                  <RNView style={[styles.eventIcon, { backgroundColor: colors.primary + '15' }]}>
                    <Text style={styles.eventEmoji}>{event.icon || '🎉'}</Text>
                  </RNView>
                  <RNView style={styles.eventInfo}>
                    <Text variant="body" weight="medium">{event.name}</Text>
                    <Text variant="caption" color="muted">
                      {new Date(event.startDate).toLocaleDateString('en-US', {
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric',
                      })}
                    </Text>
                    {(event as any).wishlistCount != null && (
                      <Text variant="caption" color="muted">
                        {(event as any).wishlistCount} wishlist{(event as any).wishlistCount !== 1 ? 's' : ''}
                      </Text>
                    )}
                  </RNView>
                  <Icon name="chevron-right" size="xs" color="muted" />
                </Pressable>
              ))}
            </RNView>
          )}
        </RNView>

        {/* Wishlists Section */}
        <RNView style={styles.section}>
          <RNView style={styles.sectionHeader}>
            <Text variant="h5">Wishlists ({wishlists.length})</Text>
          </RNView>
          {wishlists.length === 0 ? (
            <EmptyState
              icon={<Icon name="gift" size="xl" color="muted" />}
              title="No wishlists yet"
              description="Wishlists shared with this group will appear here"
              compact
            />
          ) : (
            <RNView style={styles.wishlistList}>
              {wishlists.map((wishlist) => (
                <Pressable
                  key={wishlist.id}
                  style={[styles.wishlistCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
                  onPress={() => router.push(`/wishlist/${wishlist.id}`)}
                >
                  <RNView style={[styles.wishlistIcon, { backgroundColor: colors.primary + '15' }]}>
                    <Icon name="gift" size="sm" customColor={colors.primary} />
                  </RNView>
                  <RNView style={styles.wishlistInfo}>
                    <Text variant="body" weight="medium">{wishlist.name}</Text>
                    <Text variant="caption" color="muted">
                      by {wishlist.owner?.displayName || 'Unknown'}
                    </Text>
                  </RNView>
                  <Icon name="chevron-right" size="xs" color="muted" />
                </Pressable>
              ))}
            </RNView>
          )}
        </RNView>

        {/* Leave Group */}
        <RNView style={[styles.dangerSection, { borderTopColor: colors.border }]}>
          <Button
            variant="outline"
            leftIcon={<Icon name="sign-out" size="sm" customColor={colors.error} />}
            onPress={handleLeaveGroup}
            disabled={leaveMutation.isPending}
            fullWidth
            style={[styles.leaveButton, { borderColor: colors.error + '40' }]}
            textStyle={{ color: colors.error }}
          >
            {leaveMutation.isPending ? 'Leaving...' : 'Leave Group'}
          </Button>
        </RNView>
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
    paddingBottom: spacing[8],
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    paddingVertical: spacing[6],
    marginBottom: spacing[4],
  },
  groupIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  groupName: {
    marginBottom: spacing[1],
  },
  description: {
    textAlign: 'center',
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  membersList: {
    gap: spacing[2],
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing[3],
  },
  memberInfo: {
    flex: 1,
    gap: spacing[0.5],
  },
  ownerBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewAllButton: {
    padding: spacing[3],
    alignItems: 'center',
  },
  wishlistList: {
    gap: spacing[2],
  },
  wishlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing[3],
  },
  wishlistIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.DEFAULT,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wishlistInfo: {
    flex: 1,
    gap: spacing[0.5],
  },
  eventsList: {
    gap: spacing[2],
  },
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    gap: spacing[3],
  },
  eventIcon: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.DEFAULT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  eventEmoji: {
    fontSize: 22,
  },
  eventInfo: {
    flex: 1,
    gap: spacing[0.5],
  },
  dangerSection: {
    marginTop: spacing[4],
    marginBottom: spacing[8],
    paddingTop: spacing[4],
    borderTopWidth: 1,
  },
  leaveButton: {
    borderWidth: 1,
  },
});
