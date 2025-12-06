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
  Modal,
  Linking,
} from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  Text,
  Icon,
  Badge,
  Button,
  EmptyDibs,
  PageLoading,
  PriceDisplay,
} from '@/components/ui';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

// Type for dib data used in confirmation modal
interface DibForModal {
  id: string;
  item: {
    id: string;
    name: string;
    url?: string | null;
    notes?: string | null;
    size?: string | null;
    color?: string | null;
    colorHex?: string | null;
    shipDirectlyToOwner?: boolean;
  };
  shippingAddress?: {
    name: string;
    street: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  } | null;
}

export default function DibsScreen() {
  const { user } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const [confirmationDib, setConfirmationDib] = useState<DibForModal | null>(null);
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

  // Check if item needs confirmation before marking purchased
  const needsConfirmation = (dib: DibForModal): boolean => {
    const item = dib.item;
    const hasPreferences = !!(item.notes || item.size || item.color);
    const hasShipping = !!(item.shipDirectlyToOwner && dib.shippingAddress);
    return hasPreferences || hasShipping;
  };

  const handleTogglePurchased = (dib: DibForModal, currentlyPurchased: boolean) => {
    // If marking as purchased and has special requirements, show confirmation
    if (!currentlyPurchased && needsConfirmation(dib)) {
      setConfirmationDib(dib);
      return;
    }
    // Otherwise, just toggle directly
    markPurchasedMutation.mutate({
      dibId: dib.id,
      purchased: !currentlyPurchased,
    });
  };

  const handleConfirmPurchase = async () => {
    if (!confirmationDib) return;

    // Open the item URL if available
    if (confirmationDib.item.url) {
      try {
        await Linking.openURL(confirmationDib.item.url);
      } catch (error) {
        console.error('Failed to open URL:', error);
      }
    }

    // Mark as purchased
    markPurchasedMutation.mutate({
      dibId: confirmationDib.id,
      purchased: true,
    });

    setConfirmationDib(null);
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
                    onTogglePurchased={() => handleTogglePurchased(dib as DibForModal, dib.purchased)}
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
                    onTogglePurchased={() => handleTogglePurchased(dib as DibForModal, dib.purchased)}
                    isPending={markPurchasedMutation.isPending}
                    isPurchased
                  />
                ))}
              </RNView>
            </RNView>
          )}
        </>
      )}

      {/* Purchase Confirmation Modal */}
      <PurchaseConfirmationModal
        dib={confirmationDib}
        colors={colors}
        onClose={() => setConfirmationDib(null)}
        onConfirm={handleConfirmPurchase}
        isLoading={markPurchasedMutation.isPending}
      />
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

  // Check for special requests that need attention
  const hasPreferences = !!(item.notes || item.size || item.color);
  const hasShippingRequest = !!(item.shipDirectlyToOwner && dib.shippingAddress);
  const hasSpecialRequests = hasPreferences || hasShippingRequest;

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
        <RNView style={styles.purchaseButtonInner}>
          {isPending ? (
            <ActivityIndicator size="small" color={isPurchased ? colors.success : colors.textMuted} />
          ) : (
            <Icon
              name={isPurchased ? 'check-circle' : 'circle-o'}
              customColor={isPurchased ? colors.success : colors.textMuted}
              size="lg"
            />
          )}
          {/* Asterisk indicator for items with special requests */}
          {hasSpecialRequests && !isPurchased && (
            <Text
              variant="caption"
              weight="bold"
              style={[
                styles.asteriskIndicator,
                { color: hasShippingRequest ? colors.warning : colors.textMuted },
              ]}
            >
              *
            </Text>
          )}
        </RNView>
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
  purchaseButtonInner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  asteriskIndicator: {
    fontSize: 16,
    marginLeft: 2,
    marginTop: -4,
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing[5],
    paddingBottom: spacing[8],
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  modalSection: {
    marginBottom: spacing[4],
  },
  modalSectionTitle: {
    marginBottom: spacing[2],
  },
  modalSectionContent: {
    padding: spacing[3],
    borderRadius: borderRadius.md,
    gap: spacing[2],
  },
  preferenceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  colorSwatch: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing[3],
    marginTop: spacing[4],
  },
});

// Purchase Confirmation Modal Component
interface PurchaseConfirmationModalProps {
  dib: DibForModal | null;
  colors: any;
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
}

function PurchaseConfirmationModal({
  dib,
  colors,
  onClose,
  onConfirm,
  isLoading,
}: PurchaseConfirmationModalProps) {
  if (!dib) return null;

  const item = dib.item;
  const hasPreferences = !!(item.notes || item.size || item.color);
  const hasShipping = !!(item.shipDirectlyToOwner && dib.shippingAddress);

  return (
    <Modal
      visible={!!dib}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <Pressable style={styles.modalOverlay} onPress={onClose}>
        <Pressable
          style={[styles.modalContent, { backgroundColor: colors.surface }]}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <RNView style={styles.modalHeader}>
            <Text variant="h4">Before You Buy</Text>
            <Pressable onPress={onClose}>
              <Icon name="close" customColor={colors.textMuted} size="md" />
            </Pressable>
          </RNView>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Item name */}
            <Text variant="body" weight="medium" numberOfLines={2} style={{ marginBottom: spacing[4] }}>
              {item.name}
            </Text>

            {/* Preferences Section */}
            {hasPreferences && (
              <RNView style={styles.modalSection}>
                <Text variant="h6" style={styles.modalSectionTitle}>
                  Special Requests
                </Text>
                <RNView style={[styles.modalSectionContent, { backgroundColor: colors.background }]}>
                  {item.notes && (
                    <RNView style={styles.preferenceRow}>
                      <Icon name="file-text" customColor={colors.textMuted} size="sm" />
                      <Text variant="body" color="muted" style={{ flex: 1 }}>
                        {item.notes}
                      </Text>
                    </RNView>
                  )}
                  {item.size && (
                    <RNView style={styles.preferenceRow}>
                      <Icon name="ruler" customColor={colors.textMuted} size="sm" />
                      <Text variant="body">Size: {item.size}</Text>
                    </RNView>
                  )}
                  {item.color && (
                    <RNView style={styles.preferenceRow}>
                      <RNView
                        style={[
                          styles.colorSwatch,
                          { backgroundColor: item.colorHex || colors.primary },
                        ]}
                      />
                      <Text variant="body">Color: {item.color}</Text>
                    </RNView>
                  )}
                </RNView>
              </RNView>
            )}

            {/* Shipping Section */}
            {hasShipping && dib.shippingAddress && (
              <RNView style={styles.modalSection}>
                <Text variant="h6" color="warning" style={styles.modalSectionTitle}>
                  Ship Directly To Recipient
                </Text>
                <RNView style={[styles.modalSectionContent, { backgroundColor: colors.warning + '15' }]}>
                  <RNView style={styles.preferenceRow}>
                    <Icon name="map-pin" customColor={colors.warning} size="sm" />
                    <RNView style={{ flex: 1 }}>
                      <Text variant="body" weight="medium">{dib.shippingAddress.name}</Text>
                      <Text variant="caption" color="muted">{dib.shippingAddress.street}</Text>
                      <Text variant="caption" color="muted">
                        {dib.shippingAddress.city}, {dib.shippingAddress.state} {dib.shippingAddress.postalCode}
                      </Text>
                      <Text variant="caption" color="muted">{dib.shippingAddress.country}</Text>
                    </RNView>
                  </RNView>
                </RNView>
              </RNView>
            )}
          </ScrollView>

          {/* Actions */}
          <RNView style={styles.modalActions}>
            <Button
              variant="ghost"
              onPress={onClose}
              style={{ flex: 1 }}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              onPress={onConfirm}
              loading={isLoading}
              style={{ flex: 2 }}
            >
              {item.url ? 'Continue to Purchase' : 'Mark as Purchased'}
            </Button>
          </RNView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
