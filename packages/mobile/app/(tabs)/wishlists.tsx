import { StyleSheet, ScrollView, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useState, useCallback } from 'react';
import { router } from 'expo-router';
import { Text, View } from '@/components/Themed';
import { useAuth } from '@/lib/auth';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function WishlistsScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  // Get user's wishlists
  const wishlistsQuery = trpc.wishlist.listByUser.useQuery({}, {
    enabled: !!user,
  });

  // Get drafts count
  const draftsQuery = trpc.item.getDrafts.useQuery(undefined, {
    enabled: !!user,
  });
  const draftsCount = draftsQuery.data?.length ?? 0;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([wishlistsQuery.refetch(), draftsQuery.refetch()]);
    setRefreshing(false);
  }, [wishlistsQuery, draftsQuery]);

  if (wishlistsQuery.isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  const wishlists = wishlistsQuery.data ?? [];

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Drafts Banner */}
      {draftsCount > 0 && (
        <TouchableOpacity
          style={[styles.draftsBanner, { backgroundColor: '#f59e0b15', borderColor: '#f59e0b40' }]}
          onPress={() => router.push('/drafts')}
          activeOpacity={0.7}
        >
          <View style={[styles.draftsBannerIcon, { backgroundColor: '#f59e0b' }]}>
            <FontAwesome name="file-text-o" size={14} color="#fff" />
          </View>
          <View style={styles.draftsBannerContent}>
            <Text style={styles.draftsBannerTitle}>
              {draftsCount} Unpublished Draft{draftsCount !== 1 ? 's' : ''}
            </Text>
            <Text style={[styles.draftsBannerText, { color: colors.text + '60' }]}>
              Tap to review and publish
            </Text>
          </View>
          <FontAwesome name="chevron-right" size={14} color="#f59e0b" />
        </TouchableOpacity>
      )}

      {wishlists.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyTitle}>No Wishlists Yet</Text>
          <Text style={styles.emptyText}>Create a wishlist to start adding items you'd love to receive.</Text>
        </View>
      ) : (
        <View style={styles.wishlistList}>
          {wishlists.map((wishlist) => (
            <TouchableOpacity
              key={wishlist.id}
              style={styles.wishlistCard}
              activeOpacity={0.7}
              onPress={() => router.push(`/wishlist/${wishlist.id}`)}
            >
              <View style={styles.wishlistInfo}>
                <Text style={styles.wishlistName}>{wishlist.name}</Text>
                <Text style={styles.wishlistMeta}>
                  {wishlist.itemCount} item{wishlist.itemCount !== 1 ? 's' : ''}
                  {wishlist.type && ` · ${wishlist.type}`}
                </Text>
              </View>
              <FontAwesome name="gift" size={20} color={colors.tint} />
            </TouchableOpacity>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  draftsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 16,
  },
  draftsBannerIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  draftsBannerContent: {
    flex: 1,
  },
  draftsBannerTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f59e0b',
  },
  draftsBannerText: {
    fontSize: 12,
    marginTop: 2,
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
  },
  wishlistList: {
    gap: 12,
  },
  wishlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  wishlistInfo: {
    flex: 1,
  },
  wishlistName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  wishlistMeta: {
    fontSize: 13,
    opacity: 0.6,
  },
  emoji: {
    fontSize: 24,
  },
});
