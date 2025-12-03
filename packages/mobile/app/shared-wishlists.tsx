import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Image,
  View as RNView,
} from 'react-native';
import { useState, useCallback } from 'react';
import { Text, Icon, PageLoading, EmptyState } from '@/components/ui';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function SharedWishlistsScreen() {
  const colors = useThemeColors();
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
        <PageLoading text="Loading wishlists..." />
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
          {daysText && (
            <RNView
              style={[
                styles.dateBadge,
                { backgroundColor: isUrgent ? colors.error + '20' : colors.primary + '15' },
              ]}
            >
              <Text
                variant="caption"
                weight="semibold"
                style={{ color: isUrgent ? colors.error : colors.primary }}
              >
                {daysText}
              </Text>
            </RNView>
          )}
        </RNView>

        {wishlist.event && (
          <RNView style={styles.eventInfo}>
            <Text style={styles.eventIcon}>{wishlist.event.icon || '🎁'}</Text>
            <Text variant="caption" color="muted">
              {wishlist.event.name}
            </Text>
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
          </RNView>
          <Icon name="chevron-right" size="xs" color="muted" />
        </RNView>
      </Pressable>
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Shared Wishlists' }} />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {wishlists.length === 0 ? (
          <EmptyState
            icon="users"
            title="No Shared Wishlists"
            description="Wishlists from your group members for upcoming events will appear here."
          />
        ) : (
          <>
            {eventWishlists.length > 0 && (
              <RNView style={styles.section}>
                <Text variant="body" weight="semibold" style={styles.sectionTitle}>
                  Event Wishlists
                </Text>
                {eventWishlists.map(renderWishlistCard)}
              </RNView>
            )}

            {birthdayWishlists.length > 0 && (
              <RNView style={styles.section}>
                <Text variant="body" weight="semibold" style={styles.sectionTitle}>
                  Birthday Wishlists
                </Text>
                {birthdayWishlists.map(renderWishlistCard)}
              </RNView>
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
    padding: spacing[4],
    paddingBottom: spacing[10],
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionTitle: {
    marginBottom: spacing[3],
  },
  card: {
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing[2.5],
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
  dateBadge: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.sm,
  },
  eventInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1.5],
    marginBottom: spacing[1.5],
    marginLeft: 50,
  },
  eventIcon: {
    fontSize: 14,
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
  },
});
