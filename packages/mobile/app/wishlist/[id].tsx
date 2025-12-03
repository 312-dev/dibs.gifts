import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Alert,
} from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type SortBy = 'priority' | 'price-low' | 'price-high';

export default function WishlistDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>('priority');
  const [hideClaimedItems, setHideClaimedItems] = useState(false);
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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

  if (wishlistQuery.isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  const wishlist = wishlistQuery.data;
  const allItems = itemsQuery.data ?? [];
  const isOwner = wishlist?.owner?.id === user?.id;
  // Get groupId from event if available (for comments)
  const groupId = (wishlist as any)?.event?.group?.id;

  // Separate regular items from gift ideas
  const regularItems = allItems.filter((item: any) => item.type !== 'GIFT_IDEA');
  const giftIdeas = allItems.filter((item: any) => item.type === 'GIFT_IDEA');

  // Sort and filter items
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

  // Sort gift ideas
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

  if (!wishlist) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Wishlist not found</Text>
      </View>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: wishlist.name,
          headerRight: () => (
            <View style={styles.headerButtons}>
              <TouchableOpacity
                onPress={handleTogglePin}
                disabled={pinMutation.isPending || unpinMutation.isPending}
                style={styles.headerButton}
              >
                {pinMutation.isPending || unpinMutation.isPending ? (
                  <ActivityIndicator size="small" color={colors.tint} />
                ) : (
                  <FontAwesome
                    name={isPinned ? 'thumb-tack' : 'thumb-tack'}
                    size={18}
                    color={isPinned ? colors.tint : colors.text + '50'}
                    style={isPinned ? undefined : { transform: [{ rotate: '45deg' }] }}
                  />
                )}
              </TouchableOpacity>
              {isOwner ? (
                <>
                  <TouchableOpacity
                    onPress={() => router.push(`/wishlist/${id}/add-item`)}
                    style={styles.headerButton}
                  >
                    <FontAwesome name="plus" size={20} color={colors.tint} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => router.push(`/wishlist/${id}/edit`)}
                    style={styles.headerButton}
                  >
                    <FontAwesome name="pencil" size={18} color={colors.tint} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleDelete}
                    disabled={deleteMutation.isPending}
                    style={styles.headerButton}
                  >
                    {deleteMutation.isPending ? (
                      <ActivityIndicator size="small" color="#ef4444" />
                    ) : (
                      <FontAwesome name="trash-o" size={18} color="#ef4444" />
                    )}
                  </TouchableOpacity>
                </>
              ) : allowOfflistIdeas ? (
                <TouchableOpacity
                  onPress={() => router.push(`/wishlist/${id}/suggest-gift`)}
                  style={styles.headerButton}
                >
                  <FontAwesome name="lightbulb-o" size={20} color={colors.tint} />
                </TouchableOpacity>
              ) : null}
            </View>
          ),
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Wishlist Header */}
        <View style={styles.header}>
          <View style={[styles.wishlistIcon, { backgroundColor: colors.tint + '20' }]}>
            <FontAwesome name="gift" size={32} color={colors.tint} />
          </View>
          <Text style={styles.wishlistName}>{wishlist.name}</Text>
          <Text style={styles.ownerText}>
            {isOwner ? 'Your wishlist' : `by ${wishlist.owner?.displayName || 'Unknown'}`}
          </Text>
          {wishlist.description && <Text style={styles.description}>{wishlist.description}</Text>}
        </View>

        {/* Items List */}
        <View style={styles.section}>
          {/* Section Header with Controls */}
          <View style={styles.itemsHeader}>
            <Text style={styles.sectionTitle}>
              Items ({items.length}{hideClaimedItems ? ` of ${regularItems.length}` : ''})
            </Text>
            {isOwner && items.length > 0 && (
              <TouchableOpacity
                onPress={() => router.push(`/wishlist/${id}/add-item`)}
                style={[styles.addItemButton, { backgroundColor: colors.tint }]}
              >
                <FontAwesome name="plus" size={12} color="#fff" />
                <Text style={styles.addItemButtonText}>Add</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Sort and Filter Controls */}
          {items.length > 0 && (
            <View style={styles.controlsRow}>
              {/* Sort Control */}
              <View style={styles.sortControl}>
                <Text style={[styles.controlLabel, { color: colors.text + '60' }]}>Sort:</Text>
                <View style={[styles.sortOptions, { backgroundColor: colors.text + '08' }]}>
                  <TouchableOpacity
                    style={[
                      styles.sortOption,
                      sortBy === 'priority' && styles.sortOptionActive,
                      sortBy === 'priority' && { backgroundColor: colors.background },
                    ]}
                    onPress={() => setSortBy('priority')}
                  >
                    <Text style={[
                      styles.sortOptionText,
                      { color: sortBy === 'priority' ? colors.tint : colors.text + '60' },
                    ]}>
                      Priority
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.sortOption,
                      sortBy === 'price-low' && styles.sortOptionActive,
                      sortBy === 'price-low' && { backgroundColor: colors.background },
                    ]}
                    onPress={() => setSortBy('price-low')}
                  >
                    <Text style={[
                      styles.sortOptionText,
                      { color: sortBy === 'price-low' ? colors.tint : colors.text + '60' },
                    ]}>
                      $ Low
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.sortOption,
                      sortBy === 'price-high' && styles.sortOptionActive,
                      sortBy === 'price-high' && { backgroundColor: colors.background },
                    ]}
                    onPress={() => setSortBy('price-high')}
                  >
                    <Text style={[
                      styles.sortOptionText,
                      { color: sortBy === 'price-high' ? colors.tint : colors.text + '60' },
                    ]}>
                      $ High
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Hide Claimed Toggle - only for non-owners */}
              {!isOwner && (
                <TouchableOpacity
                  style={styles.hideClaimedToggle}
                  onPress={() => setHideClaimedItems(!hideClaimedItems)}
                >
                  <View style={[
                    styles.toggleTrack,
                    { backgroundColor: hideClaimedItems ? colors.tint : colors.text + '20' },
                  ]}>
                    <View style={[
                      styles.toggleThumb,
                      hideClaimedItems && styles.toggleThumbActive,
                    ]} />
                  </View>
                  <Text style={[styles.hideClaimedText, { color: colors.text + '70' }]}>
                    {hideClaimedItems ? 'Available only' : 'All items'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}
          {items.length === 0 ? (
            <View style={styles.emptyState}>
              <FontAwesome name="gift" size={40} color={colors.text + '30'} />
              <Text style={styles.emptyTitle}>No items yet</Text>
              <Text style={styles.emptyText}>
                {isOwner
                  ? 'Add items to your wishlist to share with others'
                  : 'This wishlist is empty'}
              </Text>
              {isOwner && (
                <TouchableOpacity
                  style={[styles.addButton, { backgroundColor: colors.tint }]}
                  onPress={() => router.push(`/wishlist/${id}/add-item`)}
                >
                  <Text style={styles.addButtonText}>Add First Item</Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <View style={styles.itemsList}>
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
            </View>
          )}
        </View>

        {/* Gift Ideas Section - only for non-owners */}
        {!isOwner && sortedGiftIdeas.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <FontAwesome name="lightbulb-o" size={18} color={colors.tint} />
              <Text style={[styles.sectionTitle, { marginLeft: 8 }]}>
                Gift Ideas ({sortedGiftIdeas.length})
              </Text>
            </View>
            <Text style={[styles.giftIdeasHint, { color: colors.text + '60' }]}>
              Suggestions from others - hidden from the wishlist owner
            </Text>
            <View style={styles.itemsList}>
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
            </View>
          </View>
        )}

        {/* Suggest Gift Button - for non-owners when no ideas exist yet */}
        {!isOwner && allowOfflistIdeas && giftIdeas.length === 0 && (
          <View style={styles.suggestSection}>
            <TouchableOpacity
              style={[styles.suggestButton, { borderColor: colors.tint }]}
              onPress={() => router.push(`/wishlist/${id}/suggest-gift`)}
              activeOpacity={0.7}
            >
              <FontAwesome name="lightbulb-o" size={18} color={colors.tint} />
              <Text style={[styles.suggestButtonText, { color: colors.tint }]}>
                Suggest a Gift Idea
              </Text>
            </TouchableOpacity>
            <Text style={[styles.suggestHint, { color: colors.text + '50' }]}>
              Gift ideas are hidden from the wishlist owner
            </Text>
          </View>
        )}
      </ScrollView>
    </>
  );
}

function ItemCard({
  item,
  isOwner,
  colors,
  onPress,
  isGiftIdea = false,
}: {
  item: any;
  isOwner: boolean;
  colors: typeof Colors.light;
  onPress: () => void;
  isGiftIdea?: boolean;
}) {
  const isDibbed = item.dibs && item.dibs.length > 0;
  const isPurchased = item.dibs?.some((d: any) => d.purchased);

  return (
    <TouchableOpacity
      style={[styles.itemCard, isGiftIdea && { borderColor: colors.tint + '30' }]}
      activeOpacity={0.7}
      onPress={onPress}
    >
      {item.imageUrl ? (
        <Image source={{ uri: item.imageUrl }} style={styles.itemImage} />
      ) : (
        <View style={[styles.itemImagePlaceholder, { backgroundColor: colors.tint + '10' }]}>
          <FontAwesome name={isGiftIdea ? 'lightbulb-o' : 'gift'} size={24} color={colors.tint + '40'} />
        </View>
      )}

      <View style={styles.itemInfo}>
        <Text style={styles.itemName} numberOfLines={2}>
          {item.name}
        </Text>
        {item.price && (
          <Text style={styles.itemPrice}>
            ${typeof item.price === 'number' ? item.price.toFixed(2) : item.price}
          </Text>
        )}
        {!isOwner && (
          <View style={styles.statusRow}>
            {isGiftIdea && (
              <View style={[styles.statusBadge, { backgroundColor: '#f59e0b20' }]}>
                <Text style={[styles.statusText, { color: '#f59e0b' }]}>Idea</Text>
              </View>
            )}
            {isPurchased ? (
              <View style={[styles.statusBadge, { backgroundColor: '#22c55e20' }]}>
                <Text style={[styles.statusText, { color: '#22c55e' }]}>Purchased</Text>
              </View>
            ) : isDibbed ? (
              <View style={[styles.statusBadge, { backgroundColor: colors.tint + '20' }]}>
                <Text style={[styles.statusText, { color: colors.tint }]}>Dibbed</Text>
              </View>
            ) : (
              <View style={[styles.statusBadge, { backgroundColor: '#64748b20' }]}>
                <Text style={[styles.statusText, { color: '#64748b' }]}>Available</Text>
              </View>
            )}
          </View>
        )}
      </View>

      <FontAwesome name="chevron-right" size={14} color={colors.text + '30'} />
    </TouchableOpacity>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    fontSize: 16,
    opacity: 0.7,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerButton: {
    padding: 8,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 24,
    marginBottom: 8,
  },
  wishlistIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  wishlistName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
    textAlign: 'center',
  },
  ownerText: {
    fontSize: 14,
    opacity: 0.6,
  },
  description: {
    fontSize: 14,
    opacity: 0.7,
    textAlign: 'center',
    marginTop: 8,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  // Items header and controls
  itemsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  addItemButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  addItemButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  sortControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  controlLabel: {
    fontSize: 13,
  },
  sortOptions: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 2,
  },
  sortOption: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  sortOptionActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  sortOptionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  hideClaimedToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  toggleTrack: {
    width: 36,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleThumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  toggleThumbActive: {
    alignSelf: 'flex-end',
  },
  hideClaimedText: {
    fontSize: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  giftIdeasHint: {
    fontSize: 13,
    marginBottom: 12,
  },
  suggestSection: {
    alignItems: 'center',
    paddingVertical: 16,
    marginBottom: 24,
  },
  suggestButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
  },
  suggestButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  suggestHint: {
    fontSize: 12,
    marginTop: 8,
  },
  emptyState: {
    padding: 32,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
  },
  addButton: {
    marginTop: 16,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  itemsList: {
    gap: 12,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  itemImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
  },
  itemImagePlaceholder: {
    width: 60,
    height: 60,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  itemInfo: {
    flex: 1,
    marginLeft: 12,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 4,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  statusRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
