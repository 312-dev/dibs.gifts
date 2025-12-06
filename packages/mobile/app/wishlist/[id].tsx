/**
 * Wishlist Detail Screen
 */

import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Image,
  Alert,
  View as RNView,
  ActivityIndicator,
} from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  Text,
  Icon,
  Badge,
  Button,
  Switch,
  PageLoading,
  EmptyState,
  PriceDisplay,
} from '@/components/ui';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

type SortBy = 'priority' | 'price-low' | 'price-high';

export default function WishlistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>('priority');
  const [hideClaimedItems, setHideClaimedItems] = useState(false);
  const colors = useThemeColors();
  const { user } = useAuth();
  const utils = trpc.useUtils();

  const wishlistQuery = trpc.wishlist.getById.useQuery({ id: id! }, { enabled: !!id });
  const itemsQuery = trpc.item.listByWishlist.useQuery({ wishlistId: id! }, { enabled: !!id });

  // Pin functionality
  const pinPath = `/wishlist/${id}`;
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
    if (!wishlist) return;
    if (isPinned) {
      unpinMutation.mutate({ path: pinPath });
    } else {
      pinMutation.mutate({ path: pinPath, title: wishlist.name });
    }
  };

  const deleteMutation = trpc.wishlist.deleteWishlist.useMutation({
    onSuccess: () => {
      utils.wishlist.listByUser.invalidate();
      Alert.alert('Success', 'Wishlist deleted', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleDelete = () => {
    if (!id) return;
    Alert.alert(
      'Delete Wishlist',
      'Are you sure you want to delete this wishlist? All items will be removed. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMutation.mutate({ wishlistId: id }),
        },
      ]
    );
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([wishlistQuery.refetch(), itemsQuery.refetch()]);
    setRefreshing(false);
  }, [wishlistQuery, itemsQuery]);

  // Extract data from queries - MUST be before any early returns to maintain hooks order
  const wishlist = wishlistQuery.data;
  const allItems = itemsQuery.data ?? [];
  const isOwner = wishlist?.owner?.id === user?.id;
  // Get groupId from event if available (for comments)
  const groupId = (wishlist as any)?.event?.group?.id;

  // Separate regular items from gift ideas
  const regularItems = allItems.filter((item: any) => item.type !== 'GIFT_IDEA');
  const giftIdeas = allItems.filter((item: any) => item.type === 'GIFT_IDEA');

  // Sort and filter items - useMemo MUST be called on every render (before early returns)
  const items = useMemo(() => {
    let filtered = [...regularItems];

    // Filter out claimed items if toggle is on (only for non-owners)
    if (!isOwner && hideClaimedItems) {
      filtered = filtered.filter((item: any) => {
        const isDibbed = item.dibs && item.dibs.length > 0;
        return !isDibbed;
      });
    }

    // Sort items
    return filtered.sort((a: any, b: any) => {
      if (sortBy === 'priority') {
        return (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
      } else if (sortBy === 'price-low') {
        return (a.price ?? 0) - (b.price ?? 0);
      } else if (sortBy === 'price-high') {
        return (b.price ?? 0) - (a.price ?? 0);
      }
      return 0;
    });
  }, [regularItems, sortBy, hideClaimedItems, isOwner]);

  // Sort gift ideas - useMemo MUST be called on every render (before early returns)
  const sortedGiftIdeas = useMemo(() => {
    return [...giftIdeas].sort((a: any, b: any) => {
      if (sortBy === 'price-low') {
        return (Number(a.price) || 0) - (Number(b.price) || 0);
      } else if (sortBy === 'price-high') {
        return (Number(b.price) || 0) - (Number(a.price) || 0);
      }
      // Default: sort by date added (most recent first)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [giftIdeas, sortBy]);

  // Check if wishlist allows gift suggestions
  const allowOfflistIdeas = (wishlist as any)?.settings?.allowOfflistIdeas !== false;

  // Early returns AFTER all hooks
  if (wishlistQuery.isLoading) {
    return <PageLoading text="Loading wishlist..." />;
  }

  if (!wishlist) {
    return (
      <RNView style={[styles.errorContainer, { backgroundColor: colors.background }]}>
        <Text variant="body" color="muted">Wishlist not found</Text>
      </RNView>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: wishlist.name,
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
              {isOwner ? (
                <>
                  <Pressable
                    onPress={() => router.push(`/wishlist/${id}/add-item`)}
                    style={styles.headerButton}
                  >
                    <Icon name="plus" size="md" customColor={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={() => router.push(`/wishlist/${id}/edit`)}
                    style={styles.headerButton}
                  >
                    <Icon name="pencil" size="sm" customColor={colors.primary} />
                  </Pressable>
                  <Pressable
                    onPress={handleDelete}
                    disabled={deleteMutation.isPending}
                    style={styles.headerButton}
                  >
                    {deleteMutation.isPending ? (
                      <ActivityIndicator size="small" color={colors.error} />
                    ) : (
                      <Icon name="trash-o" size="sm" customColor={colors.error} />
                    )}
                  </Pressable>
                </>
              ) : allowOfflistIdeas ? (
                <Pressable
                  onPress={() => router.push(`/wishlist/${id}/suggest-gift`)}
                  style={styles.headerButton}
                >
                  <Icon name="lightbulb-o" size="md" customColor={colors.primary} />
                </Pressable>
              ) : null}
            </RNView>
          ),
        }}
      />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Wishlist Header */}
        <RNView style={styles.header}>
          <RNView style={[styles.wishlistIcon, { backgroundColor: colors.primary + '20' }]}>
            <Icon name="gift" size="xl" customColor={colors.primary} />
          </RNView>
          <Text variant="h2" style={styles.wishlistName}>{wishlist.name}</Text>
          <Text variant="body" color="muted">
            {isOwner ? 'Your wishlist' : `by ${wishlist.owner?.displayName || 'Unknown'}`}
          </Text>
          {wishlist.description && (
            <Text variant="body" color="muted" style={styles.description}>
              {wishlist.description}
            </Text>
          )}
        </RNView>

        {/* Items List */}
        <RNView style={styles.section}>
          {/* Section Header with Controls */}
          <RNView style={styles.itemsHeader}>
            <Text variant="h5">
              Items ({items.length}{hideClaimedItems ? ` of ${regularItems.length}` : ''})
            </Text>
            {isOwner && items.length > 0 && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Icon name="plus" size="xs" customColor="#fff" />}
                onPress={() => router.push(`/wishlist/${id}/add-item`)}
              >
                Add
              </Button>
            )}
          </RNView>

          {/* Sort and Filter Controls */}
          {items.length > 0 && (
            <RNView style={styles.controlsRow}>
              {/* Sort Control */}
              <RNView style={styles.sortControl}>
                <Text variant="caption" color="muted">Sort:</Text>
                <RNView style={[styles.sortOptions, { backgroundColor: colors.base200 }]}>
                  {(['priority', 'price-low', 'price-high'] as SortBy[]).map((option) => (
                    <Pressable
                      key={option}
                      style={[
                        styles.sortOption,
                        sortBy === option && [styles.sortOptionActive, { backgroundColor: colors.background }],
                      ]}
                      onPress={() => setSortBy(option)}
                    >
                      <Text
                        variant="caption"
                        weight="medium"
                        style={{ color: sortBy === option ? colors.primary : colors.textMuted }}
                      >
                        {option === 'priority' ? 'Priority' : option === 'price-low' ? '$ Low' : '$ High'}
                      </Text>
                    </Pressable>
                  ))}
                </RNView>
              </RNView>

              {/* Hide Claimed Toggle - only for non-owners */}
              {!isOwner && (
                <RNView style={styles.hideClaimedToggle}>
                  <Switch
                    value={hideClaimedItems}
                    onValueChange={setHideClaimedItems}
                  />
                  <Text variant="caption" color="muted">
                    {hideClaimedItems ? 'Available only' : 'All items'}
                  </Text>
                </RNView>
              )}
            </RNView>
          )}

          {items.length === 0 ? (
            <EmptyState
              icon={<Icon name="gift" size="xl" color="muted" />}
              title="No items yet"
              description={
                isOwner
                  ? 'Add items to your wishlist to share with others'
                  : 'This wishlist is empty'
              }
              action={
                isOwner ? { label: 'Add First Item', onPress: () => router.push(`/wishlist/${id}/add-item`) } : undefined
              }
            />
          ) : (
            <RNView style={styles.itemsList}>
              {items.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  isOwner={isOwner}
                  colors={colors}
                  onPress={() => {
                    const itemUrl = groupId
                      ? `/item/${item.id}?groupId=${groupId}`
                      : `/item/${item.id}`;
                    router.push(itemUrl as any);
                  }}
                />
              ))}
            </RNView>
          )}
        </RNView>

        {/* Gift Ideas Section - only for non-owners */}
        {!isOwner && sortedGiftIdeas.length > 0 && (
          <RNView style={styles.section}>
            <RNView style={styles.sectionHeader}>
              <Icon name="lightbulb-o" size="sm" customColor={colors.primary} />
              <Text variant="h5" style={{ marginLeft: spacing[2] }}>
                Gift Ideas ({sortedGiftIdeas.length})
              </Text>
            </RNView>
            <Text variant="caption" color="muted" style={styles.giftIdeasHint}>
              Suggestions from others - hidden from the wishlist owner
            </Text>
            <RNView style={styles.itemsList}>
              {sortedGiftIdeas.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  isOwner={false}
                  colors={colors}
                  isGiftIdea
                  onPress={() => {
                    const itemUrl = groupId
                      ? `/item/${item.id}?groupId=${groupId}`
                      : `/item/${item.id}`;
                    router.push(itemUrl as any);
                  }}
                />
              ))}
            </RNView>
          </RNView>
        )}

        {/* Suggest Gift Button - for non-owners when no ideas exist yet */}
        {!isOwner && allowOfflistIdeas && giftIdeas.length === 0 && (
          <RNView style={styles.suggestSection}>
            <Button
              variant="outline"
              leftIcon={<Icon name="lightbulb-o" size="sm" color="primary" />}
              onPress={() => router.push(`/wishlist/${id}/suggest-gift`)}
            >
              Suggest a Gift Idea
            </Button>
            <Text variant="caption" color="muted" style={styles.suggestHint}>
              Gift ideas are hidden from the wishlist owner
            </Text>
          </RNView>
        )}
      </ScrollView>
    </>
  );
}

interface ItemCardProps {
  item: any;
  isOwner: boolean;
  colors: any;
  onPress: () => void;
  isGiftIdea?: boolean;
}

function ItemCard({
  item,
  isOwner,
  colors,
  onPress,
  isGiftIdea = false,
}: ItemCardProps) {
  const isDibbed = item.dibs && item.dibs.length > 0;
  const isPurchased = item.dibs?.some((d: any) => d.purchased);

  return (
    <Pressable
      style={[
        styles.itemCard,
        { backgroundColor: colors.surface, borderColor: colors.border },
        isGiftIdea && { borderColor: colors.primary + '30' },
      ]}
      onPress={onPress}
    >
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.itemImage} />
      ) : (
        <RNView style={[styles.itemImagePlaceholder, { backgroundColor: colors.primary + '10' }]}>
          <Icon name={isGiftIdea ? 'lightbulb-o' : 'gift'} size="md" customColor={colors.primary + '40'} />
        </RNView>
      )}

      <RNView style={styles.itemInfo}>
        <Text variant="body" weight="medium" numberOfLines={2}>
          {item.name}
        </Text>
        {item.price != null && (
          <PriceDisplay value={Math.round(item.price * 100)} size="sm" />
        )}
        {!isOwner && (
          <RNView style={styles.statusRow}>
            {isGiftIdea && (
              <Badge variant="warning" size="sm">Idea</Badge>
            )}
            {isPurchased ? (
              <Badge variant="success" size="sm">Purchased</Badge>
            ) : isDibbed ? (
              <Badge variant="primary" size="sm">Dibbed</Badge>
            ) : (
              <Badge variant="ghost" size="sm">Available</Badge>
            )}
          </RNView>
        )}
      </RNView>

      <Icon name="chevron-right" size="xs" color="muted" />
    </Pressable>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  headerButton: {
    padding: spacing[2],
  },
  header: {
    alignItems: 'center',
    paddingVertical: spacing[6],
    marginBottom: spacing[2],
  },
  wishlistIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  wishlistName: {
    marginBottom: spacing[1],
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    marginTop: spacing[2],
  },
  section: {
    marginBottom: spacing[6],
  },
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing[3],
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing[3],
    marginBottom: spacing[4],
  },
  sortControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  sortOptions: {
    flexDirection: 'row',
    borderRadius: borderRadius.DEFAULT,
    padding: spacing[0.5],
  },
  sortOption: {
    paddingHorizontal: spacing[2.5],
    paddingVertical: spacing[1.5],
    borderRadius: borderRadius.sm,
  },
  sortOptionActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  hideClaimedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[1],
  },
  giftIdeasHint: {
    marginBottom: spacing[3],
  },
  suggestSection: {
    alignItems: 'center',
    paddingVertical: spacing[4],
    marginBottom: spacing[6],
  },
  suggestHint: {
    marginTop: spacing[2],
  },
  itemsList: {
    gap: spacing[3],
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing[3],
    ...shadows.sm,
  },
  itemImage: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.md,
  },
  itemImagePlaceholder: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
    gap: spacing[1],
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[1],
    marginTop: spacing[1],
  },
});
