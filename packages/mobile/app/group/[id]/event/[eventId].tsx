import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  ActivityIndicator,
  Image,
} from 'react-native';
import { useState, useCallback } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useAuth } from '@/lib/auth';

export default function EventDetailScreen() {
  const { id: groupId, eventId } = useLocalSearchParams<{ id: string; eventId: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </>
    );
  }

  if (!event) {
    return (
      <>
        <Stack.Screen options={{ title: 'Event' }} />
        <View style={styles.loadingContainer}>
          <Text>Event not found</Text>
        </View>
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
            <TouchableOpacity
              onPress={() => router.push(`/group/${groupId}/event/${eventId}/edit`)}
              style={styles.headerButton}
            >
              <FontAwesome name="edit" size={20} color={colors.tint} />
            </TouchableOpacity>
          ),
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Event Header */}
        <View style={[styles.header, { backgroundColor: colors.tint + '10' }]}>
          <Text style={styles.eventIcon}>{event.icon || '🎁'}</Text>
          <Text style={styles.eventName}>{event.name}</Text>
          {event.description && (
            <Text style={[styles.eventDescription, { color: colors.text + '80' }]}>
              {event.description}
            </Text>
          )}
          <View style={styles.dateContainer}>
            <FontAwesome name="calendar" size={14} color={colors.tint} />
            <Text style={[styles.eventDate, { color: colors.tint }]}>
              {formatDate(event.startDate)}
            </Text>
          </View>
          <View style={[styles.countdownBadge, { backgroundColor: colors.tint }]}>
            <Text style={styles.countdownText}>{getDaysUntil(event.startDate)}</Text>
          </View>
        </View>

        {/* My Wishlist */}
        {myWishlist && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>My Wishlist</Text>
            <TouchableOpacity
              style={[styles.wishlistCard, styles.myWishlistCard, { borderColor: colors.tint }]}
              onPress={() => router.push(`/wishlist/${myWishlist.id}`)}
              activeOpacity={0.7}
            >
              <View style={styles.wishlistInfo}>
                <View style={[styles.avatarPlaceholder, { backgroundColor: colors.tint + '20' }]}>
                  <FontAwesome name="user" size={20} color={colors.tint} />
                </View>
                <View style={styles.wishlistDetails}>
                  <Text style={styles.wishlistName}>
                    {myWishlist.ownerEffectiveDisplayName || myWishlist.owner?.displayName || myWishlist.owner?.email}
                  </Text>
                  <Text style={[styles.wishlistStats, { color: colors.text + '60' }]}>
                    {myWishlist.totalItems || 0} {myWishlist.totalItems === 1 ? 'item' : 'items'}
                  </Text>
                </View>
              </View>
              <View style={[styles.addItemButton, { backgroundColor: colors.tint }]}>
                <FontAwesome name="plus" size={14} color="#fff" />
                <Text style={styles.addItemText}>Add Items</Text>
              </View>
            </TouchableOpacity>
          </View>
        )}

        {/* Other Wishlists */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>
            {myWishlist ? "Others' Wishlists" : 'Wishlists'} ({otherWishlists.length})
          </Text>
          {wishlistsQuery.isLoading ? (
            <ActivityIndicator size="small" color={colors.tint} style={styles.loader} />
          ) : otherWishlists.length === 0 ? (
            <View style={[styles.emptyState, { backgroundColor: colors.text + '05' }]}>
              <FontAwesome name="gift" size={32} color={colors.text + '30'} />
              <Text style={[styles.emptyText, { color: colors.text + '60' }]}>
                No other wishlists yet
              </Text>
            </View>
          ) : (
            otherWishlists.map((wishlist) => (
              <TouchableOpacity
                key={wishlist.id}
                style={[styles.wishlistCard, { borderColor: colors.text + '15' }]}
                onPress={() => router.push(`/wishlist/${wishlist.id}?groupId=${groupId}`)}
                activeOpacity={0.7}
              >
                <View style={styles.wishlistInfo}>
                  {wishlist.ownerEffectiveAvatarUrl ? (
                    <Image
                      source={{ uri: wishlist.ownerEffectiveAvatarUrl }}
                      style={styles.avatar}
                    />
                  ) : (
                    <View style={[styles.avatarPlaceholder, { backgroundColor: colors.text + '10' }]}>
                      <Text style={styles.avatarInitial}>
                        {(wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email)?.[0]?.toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={styles.wishlistDetails}>
                    <Text style={styles.wishlistName}>
                      {wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email}
                    </Text>
                    <Text style={[styles.wishlistStats, { color: colors.text + '60' }]}>
                      {wishlist.totalItems || 0} {wishlist.totalItems === 1 ? 'item' : 'items'}
                      {(wishlist.claimedItems ?? 0) > 0 && (
                        <Text style={{ color: colors.tint }}>
                          {' '}· {wishlist.claimedItems} dibbed
                        </Text>
                      )}
                    </Text>
                  </View>
                </View>
                <FontAwesome name="chevron-right" size={14} color={colors.text + '30'} />
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Event Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Event Info</Text>
          <View style={[styles.infoCard, { backgroundColor: colors.text + '05' }]}>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: colors.text + '60' }]}>Type</Text>
              <Text style={styles.infoValue}>
                {event.listMode === 'SINGLE_SHARED_LIST' ? 'Shared List' : 'Individual Lists'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: colors.text + '60' }]}>Participants</Text>
              <Text style={styles.infoValue}>
                {event.membershipMode === 'ALL_MEMBERS' ? 'All Members' : 'Selected'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={[styles.infoLabel, { color: colors.text + '60' }]}>Wishlists</Text>
              <Text style={styles.infoValue}>{wishlists.length}</Text>
            </View>
          </View>
        </View>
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
    paddingBottom: 32,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButton: {
    paddingHorizontal: 8,
  },
  header: {
    alignItems: 'center',
    padding: 24,
    borderRadius: 16,
    marginBottom: 24,
  },
  eventIcon: {
    fontSize: 48,
    marginBottom: 12,
  },
  eventName: {
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
    marginBottom: 8,
  },
  eventDescription: {
    fontSize: 15,
    textAlign: 'center',
    marginBottom: 12,
  },
  dateContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  eventDate: {
    fontSize: 15,
    fontWeight: '500',
  },
  countdownBadge: {
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  countdownText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  loader: {
    marginVertical: 20,
  },
  wishlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 8,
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
  avatarInitial: {
    fontSize: 18,
    fontWeight: '600',
  },
  wishlistDetails: {
    marginLeft: 12,
    flex: 1,
  },
  wishlistName: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 2,
  },
  wishlistStats: {
    fontSize: 14,
  },
  addItemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
  },
  addItemText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    borderRadius: 12,
  },
  emptyText: {
    marginTop: 12,
    fontSize: 15,
  },
  infoCard: {
    borderRadius: 12,
    padding: 16,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  infoLabel: {
    fontSize: 14,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '500',
  },
});
