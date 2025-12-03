import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Image,
  Alert,
  View as RNView,
} from 'react-native';
import { useState, useCallback } from 'react';
import { Text, Icon, PageLoading, EmptyState } from '@/components/ui';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function FollowedWishlistsScreen() {
  const colors = useThemeColors();
  const [refreshing, setRefreshing] = useState(false);
  const utils = trpc.useUtils();

  const followedQuery = trpc.wishlistFollower.listFollowed.useQuery();

  const unfollowMutation = trpc.wishlistFollower.unfollow.useMutation({
    onSuccess: () => {
      followedQuery.refetch();
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await followedQuery.refetch();
    setRefreshing(false);
  }, [followedQuery]);

  const handleUnfollow = (wishlistId: string, ownerName: string) => {
    Alert.alert(
      'Unfollow Wishlist',
      `Are you sure you want to unfollow ${ownerName}'s wishlist?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Unfollow',
          style: 'destructive',
          onPress: () => unfollowMutation.mutate({ wishlistId }),
        },
      ]
    );
  };

  if (followedQuery.isLoading && !refreshing) {
    return (
      <>
        <Stack.Screen options={{ title: 'Followed Wishlists' }} />
        <PageLoading text="Loading wishlists..." />
      </>
    );
  }

  const wishlists = followedQuery.data ?? [];

  const formatDaysUntil = (days: number | null) => {
    if (days === null) return null;
    if (days < 0) return 'Past';
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    if (days <= 7) return `${days} days`;
    if (days <= 30) return `${Math.ceil(days / 7)} weeks`;
    return `${Math.ceil(days / 30)} months`;
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Followed Wishlists' }} />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {wishlists.length === 0 ? (
          <EmptyState
            icon="heart"
            title="No Followed Wishlists"
            description="When you follow public wishlists, they'll appear here so you can keep track of what people want."
          />
        ) : (
          <RNView style={styles.list}>
            {wishlists.map((wishlist) => {
              const daysText = formatDaysUntil(wishlist.daysUntil);
              const isUrgent = wishlist.daysUntil !== null && wishlist.daysUntil <= 7 && wishlist.daysUntil >= 0;

              return (
                <Pressable
                  key={wishlist.id}
                  style={[styles.card, { borderColor: colors.border, backgroundColor: colors.surface }]}
                  onPress={() => router.push(`/wishlist/${wishlist.id}`)}
                >
                  <RNView style={styles.cardHeader}>
                    <RNView style={styles.ownerInfo}>
                      {wishlist.ownerEffectiveAvatarUrl ? (
                        <Image
                          source={{ uri: wishlist.ownerEffectiveAvatarUrl }}
                          style={styles.avatar}
                        />
                      ) : (
                        <RNView style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + '20' }]}>
                          <Text variant="body" weight="semibold" color="primary">
                            {wishlist.ownerEffectiveDisplayName?.[0]?.toUpperCase() || '?'}
                          </Text>
                        </RNView>
                      )}
                      <RNView style={styles.nameContainer}>
                        <Text variant="body" weight="medium" numberOfLines={1}>
                          {wishlist.ownerEffectiveDisplayName || 'Unknown'}
                        </Text>
                        <Text variant="caption" color="muted" numberOfLines={1}>
                          {wishlist.name}
                        </Text>
                      </RNView>
                    </RNView>
                    <Pressable
                      style={[styles.unfollowButton, { backgroundColor: colors.surface }]}
                      onPress={() => handleUnfollow(wishlist.id, wishlist.ownerEffectiveDisplayName || 'Unknown')}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Icon name="heart" size="sm" customColor={colors.primary} />
                    </Pressable>
                  </RNView>

                  {daysText && (
                    <RNView style={styles.eventRow}>
                      {wishlist.event && (
                        <Text style={styles.eventIcon}>{wishlist.event.icon || '🎁'}</Text>
                      )}
                      <RNView
                        style={[
                          styles.dateBadge,
                          { backgroundColor: isUrgent ? colors.error + '20' : colors.primary + '15' },
                        ]}
                      >
                        <Text
                          variant="caption"
                          weight="medium"
                          style={{ color: isUrgent ? colors.error : colors.primary }}
                        >
                          {wishlist.event?.name ? `${wishlist.event.name} - ` : ''}
                          {daysText}
                        </Text>
                      </RNView>
                    </RNView>
                  )}

                  {wishlist.group && (
                    <RNView style={styles.groupInfo}>
                      <Icon name="users" size="xs" color="muted" />
                      <Text variant="caption" color="muted">
                        {wishlist.group.name}
                      </Text>
                    </RNView>
                  )}

                  <RNView style={[styles.cardFooter, { borderTopColor: colors.border }]}>
                    <RNView style={styles.stats}>
                      <Text variant="caption" color="muted">
                        {wishlist.totalItems} item{wishlist.totalItems !== 1 ? 's' : ''}
                      </Text>
                      {wishlist.claimedItems > 0 && (
                        <Text variant="caption" color="primary">
                          {' '}• {wishlist.claimedItems} claimed
                        </Text>
                      )}
                      {wishlist.remainingItems > 0 && (
                        <Text variant="caption" style={{ color: colors.success }}>
                          {' '}• {wishlist.remainingItems} available
                        </Text>
                      )}
                    </RNView>
                    <Icon name="chevron-right" size="xs" color="muted" />
                  </RNView>
                </Pressable>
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
  list: {
    gap: spacing[2.5],
  },
  card: {
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: spacing[2],
  },
  ownerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: spacing[2.5],
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing[2.5],
  },
  nameContainer: {
    flex: 1,
  },
  unfollowButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginLeft: 50,
    marginBottom: spacing[1.5],
  },
  eventIcon: {
    fontSize: 14,
  },
  dateBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
  },
  groupInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1.5],
    marginLeft: 50,
    marginBottom: spacing[2],
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginLeft: 50,
    marginTop: spacing[1],
    paddingTop: spacing[2],
    borderTopWidth: 1,
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
});
