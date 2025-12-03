import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { useState, useCallback } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function FollowedWishlistsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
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
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {wishlists.length === 0 ? (
          <View style={styles.emptyState}>
            <FontAwesome name="heart-o" size={48} color={colors.text + '30'} />
            <Text style={styles.emptyTitle}>No Followed Wishlists</Text>
            <Text style={[styles.emptyText, { color: colors.text + '60' }]}>
              When you follow public wishlists, they'll appear here so you can keep track of what people want.
            </Text>
          </View>
        ) : (
          <View style={styles.list}>
            {wishlists.map((wishlist) => {
              const daysText = formatDaysUntil(wishlist.daysUntil);
              const isUrgent = wishlist.daysUntil !== null && wishlist.daysUntil <= 7 && wishlist.daysUntil >= 0;

              return (
                <TouchableOpacity
                  key={wishlist.id}
                  style={[styles.card, { borderColor: colors.text + '15' }]}
                  onPress={() => router.push(`/wishlist/${wishlist.id}`)}
                  activeOpacity={0.7}
                >
                  <View style={styles.cardHeader}>
                    <View style={styles.ownerInfo}>
                      {wishlist.ownerEffectiveAvatarUrl ? (
                        <Image
                          source={{ uri: wishlist.ownerEffectiveAvatarUrl }}
                          style={styles.avatar}
                        />
                      ) : (
                        <View style={[styles.avatarPlaceholder, { backgroundColor: colors.tint + '20' }]}>
                          <Text style={[styles.avatarInitial, { color: colors.tint }]}>
                            {wishlist.ownerEffectiveDisplayName?.[0]?.toUpperCase() || '?'}
                          </Text>
                        </View>
                      )}
                      <View style={styles.nameContainer}>
                        <Text style={styles.ownerName} numberOfLines={1}>
                          {wishlist.ownerEffectiveDisplayName || 'Unknown'}
                        </Text>
                        <Text style={[styles.wishlistName, { color: colors.text + '70' }]} numberOfLines={1}>
                          {wishlist.name}
                        </Text>
                      </View>
                    </View>
                    <TouchableOpacity
                      style={[styles.unfollowButton, { backgroundColor: colors.text + '10' }]}
                      onPress={() => handleUnfollow(wishlist.id, wishlist.ownerEffectiveDisplayName || 'Unknown')}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <FontAwesome name="heart" size={14} color={colors.tint} />
                    </TouchableOpacity>
                  </View>

                  {daysText && (
                    <View style={styles.eventRow}>
                      {wishlist.event && (
                        <Text style={styles.eventIcon}>{wishlist.event.icon || '🎁'}</Text>
                      )}
                      <View
                        style={[
                          styles.dateBadge,
                          { backgroundColor: isUrgent ? '#ef444420' : colors.tint + '15' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.dateBadgeText,
                            { color: isUrgent ? '#ef4444' : colors.tint },
                          ]}
                        >
                          {wishlist.event?.name ? `${wishlist.event.name} - ` : ''}
                          {daysText}
                        </Text>
                      </View>
                    </View>
                  )}

                  {wishlist.group && (
                    <View style={styles.groupInfo}>
                      <FontAwesome name="users" size={12} color={colors.text + '50'} />
                      <Text style={[styles.groupName, { color: colors.text + '50' }]}>
                        {wishlist.group.name}
                      </Text>
                    </View>
                  )}

                  <View style={styles.cardFooter}>
                    <View style={styles.stats}>
                      <Text style={[styles.statText, { color: colors.text + '60' }]}>
                        {wishlist.totalItems} item{wishlist.totalItems !== 1 ? 's' : ''}
                      </Text>
                      {wishlist.claimedItems > 0 && (
                        <Text style={[styles.statText, { color: colors.tint }]}>
                          {' '}• {wishlist.claimedItems} claimed
                        </Text>
                      )}
                      {wishlist.remainingItems > 0 && (
                        <Text style={[styles.statText, { color: '#22c55e' }]}>
                          {' '}• {wishlist.remainingItems} available
                        </Text>
                      )}
                    </View>
                    <FontAwesome name="chevron-right" size={12} color={colors.text + '40'} />
                  </View>
                </TouchableOpacity>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
    textAlign: 'center',
    maxWidth: 280,
    lineHeight: 20,
  },
  list: {
    gap: 10,
  },
  card: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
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
    marginRight: 10,
  },
  avatarPlaceholder: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  avatarInitial: {
    fontSize: 16,
    fontWeight: '600',
  },
  nameContainer: {
    flex: 1,
  },
  ownerName: {
    fontSize: 15,
    fontWeight: '500',
  },
  wishlistName: {
    fontSize: 13,
    marginTop: 2,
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
    gap: 8,
    marginLeft: 50,
    marginBottom: 6,
  },
  eventIcon: {
    fontSize: 14,
  },
  dateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  dateBadgeText: {
    fontSize: 12,
    fontWeight: '500',
  },
  groupInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginLeft: 50,
    marginBottom: 8,
  },
  groupName: {
    fontSize: 12,
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginLeft: 50,
    marginTop: 4,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  stats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  statText: {
    fontSize: 12,
  },
});
