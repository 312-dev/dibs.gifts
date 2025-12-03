import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useState, useCallback } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function SharedWishlistsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const [refreshing, setRefreshing] = useState(false);

  const sharedQuery = trpc.wishlist.listShared.useQuery();

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await sharedQuery.refetch();
    setRefreshing(false);
  }, [sharedQuery]);

  if (sharedQuery.isLoading && !refreshing) {
    return (
      <>
        <Stack.Screen options={{ title: 'Shared Wishlists' }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </>
    );
  }

  const wishlists = sharedQuery.data ?? [];

  // Group by type
  const eventWishlists = wishlists.filter((w) => w.event);
  const birthdayWishlists = wishlists.filter((w) => w.type === 'BIRTHDAY' && !w.event);

  const formatDaysUntil = (days: number | null) => {
    if (days === null) return null;
    if (days < 0) return 'Past';
    if (days === 0) return 'Today';
    if (days === 1) return 'Tomorrow';
    if (days <= 7) return `${days} days`;
    if (days <= 30) return `${Math.ceil(days / 7)} weeks`;
    return `${Math.ceil(days / 30)} months`;
  };

  const renderWishlistCard = (wishlist: typeof wishlists[0]) => {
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
            <View>
              <Text style={styles.ownerName} numberOfLines={1}>
                {wishlist.ownerEffectiveDisplayName || 'Unknown'}
              </Text>
              <Text style={[styles.wishlistName, { color: colors.text + '70' }]} numberOfLines={1}>
                {wishlist.name}
              </Text>
            </View>
          </View>
          {daysText && (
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
                {daysText}
              </Text>
            </View>
          )}
        </View>

        {wishlist.event && (
          <View style={styles.eventInfo}>
            <Text style={styles.eventIcon}>{wishlist.event.icon || '🎁'}</Text>
            <Text style={[styles.eventName, { color: colors.text + '60' }]}>
              {wishlist.event.name}
            </Text>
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
          </View>
          <FontAwesome name="chevron-right" size={12} color={colors.text + '40'} />
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Shared Wishlists' }} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {wishlists.length === 0 ? (
          <View style={styles.emptyState}>
            <FontAwesome name="users" size={48} color={colors.text + '30'} />
            <Text style={styles.emptyTitle}>No Shared Wishlists</Text>
            <Text style={[styles.emptyText, { color: colors.text + '60' }]}>
              Wishlists from your group members for upcoming events will appear here.
            </Text>
          </View>
        ) : (
          <>
            {eventWishlists.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Event Wishlists</Text>
                {eventWishlists.map(renderWishlistCard)}
              </View>
            )}

            {birthdayWishlists.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Birthday Wishlists</Text>
                {birthdayWishlists.map(renderWishlistCard)}
              </View>
            )}
          </>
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  card: {
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 10,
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
  ownerName: {
    fontSize: 15,
    fontWeight: '500',
  },
  wishlistName: {
    fontSize: 13,
    marginTop: 2,
  },
  dateBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  dateBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  eventInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
    marginLeft: 50,
  },
  eventIcon: {
    fontSize: 14,
  },
  eventName: {
    fontSize: 13,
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
  },
  statText: {
    fontSize: 12,
  },
});
