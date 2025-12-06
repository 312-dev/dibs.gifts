/**
 * Wishlists Screen - User's wishlists list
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
  Icon,
  EmptyWishlist,
  PageLoading,
  Badge,
} from '@/components/ui';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

export default function WishlistsScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const colors = useThemeColors();

  const wishlistsQuery = trpc.wishlist.listByUser.useQuery({}, {
    enabled: !!user,
  });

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
    return <PageLoading text="Loading wishlists..." />;
  }

  const wishlists = wishlistsQuery.data ?? [];

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {/* Drafts Banner */}
      {draftsCount > 0 && (
        <Pressable
          style={[styles.draftsBanner, { backgroundColor: '#f59e0b15', borderColor: '#f59e0b40' }]}
          onPress={() => router.push('/drafts')}
        >
          <RNView style={[styles.draftsBannerIcon, { backgroundColor: '#f59e0b' }]}>
            <Icon name="file-text-o" customColor="#fff" size="sm" />
          </RNView>
          <RNView style={styles.draftsBannerContent}>
            <Text variant="label" style={{ color: '#f59e0b' }}>
              {draftsCount} Unpublished Draft{draftsCount !== 1 ? 's' : ''}
            </Text>
            <Text variant="caption" color="muted">
              Tap to review and publish
            </Text>
          </RNView>
          <Icon name="chevron-right" customColor="#f59e0b" size="xs" />
        </Pressable>
      )}

      {wishlists.length === 0 ? (
        <EmptyWishlist
          onAddItem={() => router.push('/create-wishlist')}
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
                <Icon name="gift" customColor={colors.primary} size="md" />
              </RNView>
              <RNView style={styles.wishlistInfo}>
                <Text variant="body" weight="semibold" numberOfLines={1}>
                  {wishlist.name}
                </Text>
                <Text variant="caption" color="muted">
                  {wishlist.itemCount} item{wishlist.itemCount !== 1 ? 's' : ''}
                  {wishlist.type && ` · ${wishlist.type}`}
                </Text>
              </RNView>
              <Icon name="chevron-right" size="xs" color="muted" />
            </Pressable>
          ))}
        </RNView>
      )}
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
  draftsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    marginBottom: spacing[5],
    gap: spacing[3],
    ...shadows.sm,
  },
  draftsBannerIcon: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  draftsBannerContent: {
    flex: 1,
    gap: spacing[0.5],
  },
  wishlistList: {
    gap: spacing[3],
  },
  wishlistCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing[3],
    ...shadows.sm,
  },
  wishlistIcon: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wishlistInfo: {
    flex: 1,
    gap: spacing[1],
  },
});
