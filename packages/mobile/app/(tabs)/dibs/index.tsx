/**
 * Dibs Screen - User's claimed items
 */

import { useState, useCallback } from 'react';
import {
  ScrollView,
  RefreshControl,
  View as RNView,
  Pressable,
  Image,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  Text,
  Icon,
  Badge,
  EmptyDibs,
  PageLoading,
  PriceDisplay,
} from '@/components/ui';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

export default function DibsScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const colors = useThemeColors();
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
    return <PageLoading text="Loading your dibs..." />;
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
      style={[styles.container, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
    >
      {dibs.length === 0 ? (
        <EmptyDibs />
      ) : (
        <>
          {/* Unpurchased Section */}
          {unpurchasedDibs.length > 0 && (
            <RNView style={styles.section}>
              <RNView style={styles.sectionHeader}>
                <Text variant="h5">To Buy</Text>
                <Badge variant="warning" size="sm">{unpurchasedDibs.length}</Badge>
              </RNView>
              <RNView style={styles.dibsList}>
                {unpurchasedDibs.map((dib) => (
                  <DibCard
                    key={dib.id}
                    dib={dib}
                    colors={colors}
                    onTogglePurchased={() => handleTogglePurchased(dib.id, dib.purchased)}
                    isPending={markPurchasedMutation.isPending}
                  />
                ))}
              </RNView>
            </RNView>
          )}

          {/* Purchased Section */}
          {purchasedDibs.length > 0 && (
            <RNView style={styles.section}>
              <RNView style={styles.sectionHeader}>
                <Text variant="h5">Purchased</Text>
                <Badge variant="success" size="sm">{purchasedDibs.length}</Badge>
              </RNView>
              <RNView style={styles.dibsList}>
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
              </RNView>
            </RNView>
          )}
        </>
      )}
    </ScrollView>
  );
}

interface DibCardProps {
  dib: any;
  colors: any;
  onTogglePurchased: () => void;
  isPending: boolean;
  isPurchased?: boolean;
}

function DibCard({
  dib,
  colors,
  onTogglePurchased,
  isPending,
  isPurchased = false,
}: DibCardProps) {
  const item = dib.item;
  const isGroupDib = dib.dibType === 'GROUP_INITIATOR' || dib.dibType === 'GROUP_PARTICIPANT';
  const isInitiator = dib.dibType === 'GROUP_INITIATOR';

  return (
    <RNView style={[styles.dibCard, { backgroundColor: colors.surface, borderColor: colors.border }, isPurchased && styles.dibCardPurchased]}>
      <Pressable
        style={styles.dibCardContent}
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
          <RNView style={[styles.itemImagePlaceholder, { backgroundColor: colors.primary + '10' }]}>
            <Icon name="gift" customColor={colors.primary + '40'} size="md" />
          </RNView>
        )}

        <RNView style={styles.itemInfo}>
          <Text
            variant="body"
            weight="medium"
            numberOfLines={2}
            strikethrough={isPurchased}
            color={isPurchased ? 'muted' : 'default'}
          >
            {item.name}
          </Text>

          <RNView style={styles.priceRow}>
            {item.price != null && (
              <PriceDisplay value={Math.round(item.price * 100)} size="sm" />
            )}
            {isGroupDib && dib.contributionAmount != null && (
              <Text variant="caption" color="primary" weight="medium">
                Your share: ${dib.contributionAmount.toFixed(2)}
              </Text>
            )}
          </RNView>

          <Text variant="caption" color="muted" numberOfLines={1}>
            For {dib.wishlist.owner.displayName}
          </Text>

          <RNView style={styles.badgeRow}>
            {isGroupDib && (
              <Pressable
                style={[styles.groupDibBadge, { backgroundColor: '#8b5cf615' }]}
                onPress={() => router.push(`/group-dib/${item.id}`)}
              >
                <Icon name="users" customColor="#8b5cf6" size="xs" />
                <Text variant="caption" style={{ color: '#8b5cf6' }} weight="semibold">
                  {isInitiator ? 'Leader' : 'Group'}
                </Text>
                <Icon name="chevron-right" customColor="#8b5cf6" size="xs" />
              </Pressable>
            )}
            {dib.event && (
              <Badge variant="ghost" size="sm">{dib.event.name}</Badge>
            )}
          </RNView>
        </RNView>
      </Pressable>

      <Pressable
        style={styles.purchaseButton}
        onPress={onTogglePurchased}
        disabled={isPending}
      >
        {isPending ? (
          <ActivityIndicator size="small" color={isPurchased ? colors.success : colors.textMuted} />
        ) : (
          <Icon
            name={isPurchased ? 'check-circle' : 'circle-o'}
            customColor={isPurchased ? colors.success : colors.textMuted}
            size="lg"
          />
        )}
      </Pressable>
    </RNView>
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
  section: {
    marginBottom: spacing[7],
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginBottom: spacing[3],
    paddingHorizontal: spacing[0.5],
  },
  dibsList: {
    gap: spacing[3],
  },
  dibCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    ...shadows.sm,
  },
  dibCardPurchased: {
    opacity: 0.75,
  },
  dibCardContent: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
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
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[1.5],
    marginTop: spacing[1],
  },
  groupDibBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.md,
    gap: spacing[1],
  },
  purchaseButton: {
    padding: spacing[3],
    marginLeft: spacing[2],
  },
});
