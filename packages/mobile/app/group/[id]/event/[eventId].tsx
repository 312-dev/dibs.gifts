import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Image,
  View as RNView,
  ActivityIndicator,
} from 'react-native';
import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, PageLoading, EmptyState, Badge } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';
import { useAuth } from '@/lib/auth';

export default function EventDetailScreen() {
  const { id: groupId, eventId } = useLocalSearchParams<{ id: string; eventId: string }>();
  const colors = useThemeColors();
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const eventQuery = trpc.event.getById.useQuery(
    { id: eventId! },
    { enabled: !!eventId }
  );

  const wishlistsQuery = trpc.wishlist.listByEvent.useQuery(
    { eventId: eventId! },
    { enabled: !!eventId }
  );

  const event = eventQuery.data;
  const wishlists = wishlistsQuery.data ?? [];

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      eventQuery.refetch(),
      wishlistsQuery.refetch(),
    ]);
    setRefreshing(false);
  }, [eventQuery, wishlistsQuery]);

  const formatDate = (date: Date | string) => {
    const d = new Date(date);
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const getDaysUntil = (date: Date | string) => {
    const d = new Date(date);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    d.setHours(0, 0, 0, 0);
    const diff = Math.ceil((d.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Today!';
    if (diff === 1) return 'Tomorrow';
    if (diff < 0) return `${Math.abs(diff)} days ago`;
    return `${diff} days away`;
  };

  if (eventQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Event' }} />
        <PageLoading text="Loading event..." />
      </>
    );
  }

  if (!event) {
    return (
      <>
        <Stack.Screen options={{ title: 'Event' }} />
        <RNView style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
          <Text variant="body" color="muted">Event not found</Text>
        </RNView>
      </>
    );
  }

  // Find current user's wishlist
  const myWishlist = wishlists.find((w) => w.owner?.id === user?.id);
  const otherWishlists = wishlists.filter((w) => w.owner?.id !== user?.id);

  return (
    <>
      <Stack.Screen
        options={{
          title: event.name,
          headerRight: () => (
            <Pressable
              onPress={() => router.push(`/group/${groupId}/event/${eventId}/edit`)}
              style={styles.headerButton}
            >
              <Icon name="edit" size="md" customColor={colors.primary} />
            </Pressable>
          ),
        }}
      />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Event Header */}
        <RNView style={[styles.header, { backgroundColor: colors.primary + '10' }]}>
          <Text style={styles.eventIcon}>{event.icon || '🎁'}</Text>
          <Text variant="h2" style={styles.eventName}>{event.name}</Text>
          {event.description && (
            <Text variant="body" color="muted" style={styles.eventDescription}>
              {event.description}
            </Text>
          )}
          <RNView style={styles.dateContainer}>
            <Icon name="calendar" size="sm" customColor={colors.primary} />
            <Text variant="body" weight="medium" color="primary">
              {formatDate(event.startDate)}
            </Text>
          </RNView>
          <RNView style={[styles.countdownBadge, { backgroundColor: colors.primary }]}>
            <Text variant="label" style={styles.countdownText}>{getDaysUntil(event.startDate)}</Text>
          </RNView>
        </RNView>

        {/* My Wishlist */}
        {myWishlist && (
          <RNView style={styles.section}>
            <Text variant="body" weight="semibold" style={styles.sectionTitle}>My Wishlist</Text>
            <Pressable
              style={[styles.wishlistCard, styles.myWishlistCard, { borderColor: colors.primary, backgroundColor: colors.surface }]}
              onPress={() => router.push(`/wishlist/${myWishlist.id}`)}
            >
              <RNView style={styles.wishlistInfo}>
                <RNView style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + '20' }]}>
                  <Icon name="user" size="md" customColor={colors.primary} />
                </RNView>
                <RNView style={styles.wishlistDetails}>
                  <Text variant="body" weight="medium">
                    {myWishlist.ownerEffectiveDisplayName || myWishlist.owner?.displayName || myWishlist.owner?.email}
                  </Text>
                  <Text variant="caption" color="muted">
                    {myWishlist.totalItems || 0} {myWishlist.totalItems === 1 ? 'item' : 'items'}
                  </Text>
                </RNView>
              </RNView>
              <RNView style={[styles.addItemButton, { backgroundColor: colors.primary }]}>
                <Icon name="plus" size="sm" customColor="#fff" />
                <Text variant="label" style={styles.addItemText}>Add Items</Text>
              </RNView>
            </Pressable>
          </RNView>
        )}

        {/* Other Wishlists */}
        <RNView style={styles.section}>
          <Text variant="body" weight="semibold" style={styles.sectionTitle}>
            {myWishlist ? "Others' Wishlists" : 'Wishlists'} ({otherWishlists.length})
          </Text>
          {wishlistsQuery.isLoading ? (
            <ActivityIndicator size="small" color={colors.primary} style={styles.loader} />
          ) : otherWishlists.length === 0 ? (
            <RNView style={[styles.emptyState, { backgroundColor: colors.surface }]}>
              <Icon name="gift" size="xl" color="muted" />
              <Text variant="body" color="muted" style={styles.emptyText}>
                No other wishlists yet
              </Text>
            </RNView>
          ) : (
            otherWishlists.map((wishlist) => (
              <Pressable
                key={wishlist.id}
                style={[styles.wishlistCard, { borderColor: colors.border, backgroundColor: colors.surface }]}
                onPress={() => router.push(`/wishlist/${wishlist.id}?groupId=${groupId}`)}
              >
                <RNView style={styles.wishlistInfo}>
                  {wishlist.ownerEffectiveAvatarUrl ? (
                    <Image
                      source={{ uri: wishlist.ownerEffectiveAvatarUrl }}
                      style={styles.avatar}
                    />
                  ) : (
                    <RNView style={[styles.avatarPlaceholder, { backgroundColor: colors.border }]}>
                      <Text variant="body" weight="semibold" color="muted">
                        {(wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email)?.[0]?.toUpperCase()}
                      </Text>
                    </RNView>
                  )}
                  <RNView style={styles.wishlistDetails}>
                    <Text variant="body" weight="medium">
                      {wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email}
                    </Text>
                    <Text variant="caption" color="muted">
                      {wishlist.totalItems || 0} {wishlist.totalItems === 1 ? 'item' : 'items'}
                      {(wishlist.claimedItems ?? 0) > 0 && (
                        <Text variant="caption" color="primary">
                          {' '}· {wishlist.claimedItems} dibbed
                        </Text>
                      )}
                    </Text>
                  </RNView>
                </RNView>
                <Icon name="chevron-right" size="sm" color="muted" />
              </Pressable>
            ))
          )}
        </RNView>

        {/* Event Info */}
        <RNView style={styles.section}>
          <Text variant="body" weight="semibold" style={styles.sectionTitle}>Event Info</Text>
          <RNView style={[styles.infoCard, { backgroundColor: colors.surface }]}>
            <RNView style={styles.infoRow}>
              <Text variant="body" color="muted">Type</Text>
              <Text variant="body" weight="medium">
                {event.listMode === 'SINGLE_SHARED_LIST' ? 'Shared List' : 'Individual Lists'}
              </Text>
            </RNView>
            <RNView style={styles.infoRow}>
              <Text variant="body" color="muted">Participants</Text>
              <Text variant="body" weight="medium">
                {event.membershipMode === 'ALL_MEMBERS' ? 'All Members' : 'Selected'}
              </Text>
            </RNView>
            <RNView style={styles.infoRow}>
              <Text variant="body" color="muted">Wishlists</Text>
              <Text variant="body" weight="medium">{wishlists.length}</Text>
            </RNView>
          </RNView>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButton: {
    paddingHorizontal: spacing[2],
  },
  header: {
    alignItems: 'center',
    padding: spacing[6],
    borderRadius: borderRadius.xl,
    marginBottom: spacing[6],
  },
  eventIcon: {
    fontSize: 48,
    marginBottom: spacing[3],
  },
  eventName: {
    textAlign: 'center',
    marginBottom: spacing[2],
  },
  eventDescription: {
    textAlign: 'center',
    marginBottom: spacing[3],
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  countdownBadge: {
    marginTop: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[1.5],
    borderRadius: borderRadius.full,
  },
  countdownText: {
    color: '#fff',
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionTitle: {
    marginBottom: spacing[3],
  },
  loader: {
    marginVertical: spacing[5],
  },
  wishlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing[2],
  },
  myWishlistCard: {
    borderWidth: 2,
  },
  wishlistInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  wishlistDetails: {
    marginLeft: spacing[3],
    flex: 1,
  },
  addItemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1.5],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.full,
  },
  addItemText: {
    color: '#fff',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[8],
    borderRadius: borderRadius.lg,
  },
  emptyText: {
    marginTop: spacing[3],
  },
  infoCard: {
    borderRadius: borderRadius.lg,
    padding: spacing[4],
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: spacing[2],
  },
});
