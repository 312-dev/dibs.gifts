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
import { router } from 'expo-router';
import { Text, View } from '@/components/Themed';
import { useAuth } from '@/lib/auth';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function DibsScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const utils = trpc.useUtils();

  const dibsQuery = trpc.dib.getMyDibs.useQuery(undefined, {
    enabled: !!user,
  });

  const markPurchasedMutation = trpc.dib.markPurchased.useMutation({
    onSuccess: () => {
      utils.dib.getMyDibs.invalidate();
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await dibsQuery.refetch();
    setRefreshing(false);
  }, [dibsQuery]);

  if (dibsQuery.isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.tint} />
      </View>
    );
  }

  const dibs = dibsQuery.data ?? [];
  const unpurchasedDibs = dibs.filter((d) => !d.purchased);
  const purchasedDibs = dibs.filter((d) => d.purchased);

  const handleTogglePurchased = (dibId: string, currentlyPurchased: boolean) => {
    markPurchasedMutation.mutate({
      dibId,
      purchased: !currentlyPurchased,
    });
  };

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {dibs.length === 0 ? (
        <View style={styles.emptyState}>
          <FontAwesome name="hand-paper-o" size={48} color={colors.text + '30'} />
          <Text style={styles.emptyTitle}>No Dibs Yet</Text>
          <Text style={styles.emptyText}>
            When you dib items from other people's wishlists, they'll appear here.
          </Text>
        </View>
      ) : (
        <>
          {/* Unpurchased Section */}
          {unpurchasedDibs.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>To Buy ({unpurchasedDibs.length})</Text>
              <View style={styles.dibsList}>
                {unpurchasedDibs.map((dib) => (
                  <DibCard
                    key={dib.id}
                    dib={dib}
                    colors={colors}
                    onTogglePurchased={() => handleTogglePurchased(dib.id, dib.purchased)}
                    isPending={markPurchasedMutation.isPending}
                  />
                ))}
              </View>
            </View>
          )}

          {/* Purchased Section */}
          {purchasedDibs.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Purchased ({purchasedDibs.length})</Text>
              <View style={styles.dibsList}>
                {purchasedDibs.map((dib) => (
                  <DibCard
                    key={dib.id}
                    dib={dib}
                    colors={colors}
                    onTogglePurchased={() => handleTogglePurchased(dib.id, dib.purchased)}
                    isPending={markPurchasedMutation.isPending}
                    isPurchased
                  />
                ))}
              </View>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

function DibCard({
  dib,
  colors,
  onTogglePurchased,
  isPending,
  isPurchased = false,
}: {
  dib: any;
  colors: typeof Colors.light;
  onTogglePurchased: () => void;
  isPending: boolean;
  isPurchased?: boolean;
}) {
  const item = dib.item;
  const isGroupDib = dib.dibType === 'GROUP_INITIATOR' || dib.dibType === 'GROUP_PARTICIPANT';
  const isInitiator = dib.dibType === 'GROUP_INITIATOR';

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  return (
    <View style={[styles.dibCard, isPurchased && styles.dibCardPurchased]}>
      <TouchableOpacity
        style={styles.dibCardContent}
        activeOpacity={0.7}
        onPress={() => {
          const groupId = dib.event?.groupId;
          const itemUrl = groupId
            ? `/item/${item.id}?groupId=${groupId}`
            : `/item/${item.id}`;
          router.push(itemUrl as any);
        }}
      >
        {item.thumbnailUrl ? (
          <Image source={{ uri: item.thumbnailUrl }} style={styles.itemImage} />
        ) : (
          <View style={[styles.itemImagePlaceholder, { backgroundColor: colors.tint + '10' }]}>
            <FontAwesome name="gift" size={20} color={colors.tint + '40'} />
          </View>
        )}

        <View style={styles.itemInfo}>
          <View style={styles.itemNameRow}>
            <Text
              style={[styles.itemName, isPurchased && styles.itemNamePurchased]}
              numberOfLines={2}
            >
              {item.name}
            </Text>
          </View>
          <View style={styles.priceRow}>
            {item.price != null && (
              <Text style={styles.itemPrice}>${item.price.toFixed(2)}</Text>
            )}
            {isGroupDib && dib.contributionAmount != null && (
              <Text style={[styles.contributionText, { color: colors.tint }]}>
                Your share: {formatCurrency(dib.contributionAmount)}
              </Text>
            )}
          </View>
          <Text style={styles.wishlistName} numberOfLines={1}>
            For {dib.wishlist.owner.displayName}
          </Text>
          <View style={styles.badgeRow}>
            {isGroupDib && (
              <TouchableOpacity
                style={[styles.groupDibBadge, { backgroundColor: '#8b5cf6' + '20' }]}
                onPress={() => router.push(`/group-dib/${item.id}`)}
              >
                <FontAwesome name="users" size={10} color="#8b5cf6" />
                <Text style={[styles.groupDibText, { color: '#8b5cf6' }]}>
                  {isInitiator ? 'Group Dib Leader' : 'Group Dib'}
                </Text>
                <FontAwesome name="chevron-right" size={8} color="#8b5cf6" />
              </TouchableOpacity>
            )}
            {dib.event && (
              <View style={styles.eventBadge}>
                <Text style={styles.eventText}>{dib.event.name}</Text>
              </View>
            )}
          </View>
        </View>
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.purchaseButton,
          isPurchased && styles.purchaseButtonActive,
        ]}
        onPress={onTogglePurchased}
        disabled={isPending}
      >
        {isPending ? (
          <ActivityIndicator size="small" color={isPurchased ? '#22c55e' : colors.tint} />
        ) : (
          <FontAwesome
            name={isPurchased ? 'check-circle' : 'circle-o'}
            size={24}
            color={isPurchased ? '#22c55e' : colors.text + '40'}
          />
        )}
      </TouchableOpacity>
    </View>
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
  emptyState: {
    padding: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  dibsList: {
    gap: 12,
  },
  dibCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  dibCardPurchased: {
    opacity: 0.7,
  },
  dibCardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemImage: {
    width: 56,
    height: 56,
    borderRadius: 8,
  },
  itemImagePlaceholder: {
    width: 56,
    height: 56,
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
    marginBottom: 2,
  },
  itemNamePurchased: {
    textDecorationLine: 'line-through',
    opacity: 0.7,
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
    marginBottom: 4,
  },
  wishlistName: {
    fontSize: 12,
    opacity: 0.5,
  },
  eventBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    backgroundColor: 'rgba(0,0,0,0.05)',
    borderRadius: 4,
  },
  eventText: {
    fontSize: 11,
    opacity: 0.7,
  },
  purchaseButton: {
    padding: 8,
    marginLeft: 8,
  },
  purchaseButtonActive: {
    // Active state styling
  },
  itemNameRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  contributionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  groupDibBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    gap: 4,
  },
  groupDibText: {
    fontSize: 10,
    fontWeight: '600',
  },
});
