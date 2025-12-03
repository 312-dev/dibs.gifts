/**
 * Drafts Screen - Unpublished wishlist items
 */

import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  ActivityIndicator,
  Image,
  Alert,
  View as RNView,
} from 'react-native';
import { useState, useCallback, useMemo } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, PageLoading } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function DraftsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const colors = useThemeColors();
  const utils = trpc.useUtils();

  const draftsQuery = trpc.item.getDrafts.useQuery();

  const publishMutation = trpc.item.publishDraft.useMutation({
    onSuccess: () => {
      draftsQuery.refetch();
      utils.item.listByWishlist.invalidate();
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const deleteMutation = trpc.item.delete.useMutation({
    onSuccess: () => {
      draftsQuery.refetch();
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await draftsQuery.refetch();
    setRefreshing(false);
  }, [draftsQuery]);

  const handlePublish = (itemId: string, itemName: string) => {
    Alert.alert(
      'Publish Item',
      `Make "${itemName}" visible to others?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Publish',
          onPress: () => publishMutation.mutate({ id: itemId }),
        },
      ]
    );
  };

  const handleDelete = (itemId: string, itemName: string) => {
    Alert.alert(
      'Delete Draft',
      `Are you sure you want to delete "${itemName}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMutation.mutate({ id: itemId, confirmedContact: true }),
        },
      ]
    );
  };

  // Group drafts by wishlist
  const groupedDrafts = useMemo(() => {
    const drafts = draftsQuery.data ?? [];
    if (drafts.length === 0) return [];

    const groups: Record<string, {
      wishlistId: string;
      wishlistName: string;
      items: typeof drafts;
    }> = {};

    for (const draft of drafts) {
      if (!groups[draft.wishlistId]) {
        groups[draft.wishlistId] = {
          wishlistId: draft.wishlistId,
          wishlistName: draft.wishlistName,
          items: [],
        };
      }
      groups[draft.wishlistId].items.push(draft);
    }

    return Object.values(groups).sort((a, b) =>
      a.wishlistName.localeCompare(b.wishlistName)
    );
  }, [draftsQuery.data]);

  if (draftsQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Drafts' }} />
        <PageLoading text="Loading drafts..." />
      </>
    );
  }

  const totalDrafts = draftsQuery.data?.length ?? 0;

  return (
    <>
      <Stack.Screen options={{ title: 'Drafts' }} />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <RNView style={styles.header}>
          <RNView style={[styles.headerIcon, { backgroundColor: colors.warning + '20' }]}>
            <Icon name="file-text-o" size="xl" customColor={colors.warning} />
          </RNView>
          <Text variant="h2" style={styles.headerTitle}>Unpublished Items</Text>
          <Text variant="body" color="muted">
            {totalDrafts === 0
              ? 'All your items are published'
              : `${totalDrafts} item${totalDrafts !== 1 ? 's' : ''} waiting to be published`}
          </Text>
        </RNView>

        {groupedDrafts.length === 0 ? (
          <RNView style={[styles.emptyState, { borderColor: colors.border }]}>
            <Icon name="check-circle" size="xl" customColor={colors.success} />
            <Text variant="h4" style={styles.emptyTitle}>No drafts</Text>
            <Text variant="body" color="muted" style={styles.emptyText}>
              All your wishlist items have been published. Drafts will appear here when you save items without publishing.
            </Text>
          </RNView>
        ) : (
          <RNView style={styles.groupsContainer}>
            {groupedDrafts.map((group) => (
              <RNView key={group.wishlistId} style={styles.group}>
                {/* Wishlist Header */}
                <Pressable
                  style={styles.groupHeader}
                  onPress={() => router.push(`/wishlist/${group.wishlistId}`)}
                >
                  <Text variant="body" weight="semibold">{group.wishlistName}</Text>
                  <Icon name="chevron-right" size="xs" color="muted" />
                </Pressable>

                {/* Draft Items */}
                <RNView style={styles.itemsList}>
                  {group.items.map((draft) => (
                    <RNView key={draft.id} style={[styles.draftCard, { borderColor: colors.warning + '40' }]}>
                      {/* Draft Badge */}
                      <RNView style={[styles.draftBadge, { backgroundColor: colors.warning }]}>
                        <Text variant="caption" weight="bold" style={styles.draftBadgeText}>DRAFT</Text>
                      </RNView>

                      <RNView style={styles.draftContent}>
                        {/* Image */}
                        {draft.thumbnailUrl ? (
                          <Image source={{ uri: draft.thumbnailUrl }} style={styles.draftImage} />
                        ) : (
                          <RNView style={[styles.draftImagePlaceholder, { backgroundColor: colors.primary + '10' }]}>
                            <Icon name="gift" size="lg" color="muted" />
                          </RNView>
                        )}

                        {/* Info */}
                        <RNView style={styles.draftInfo}>
                          <Text variant="body" weight="medium" numberOfLines={2}>
                            {draft.name}
                          </Text>
                          {draft.price != null && (
                            <Text variant="label" color="primary">
                              ${Number(draft.price).toFixed(2)}
                            </Text>
                          )}
                        </RNView>
                      </RNView>

                      {/* Actions */}
                      <RNView style={styles.draftActions}>
                        <Pressable
                          style={[styles.publishButton, { backgroundColor: colors.primary }]}
                          onPress={() => handlePublish(draft.id, draft.name)}
                          disabled={publishMutation.isPending}
                        >
                          {publishMutation.isPending ? (
                            <ActivityIndicator size="small" color="#fff" />
                          ) : (
                            <>
                              <Icon name="check" size="xs" customColor="#fff" />
                              <Text variant="label" style={styles.publishButtonText}>Publish</Text>
                            </>
                          )}
                        </Pressable>

                        <Pressable
                          style={[styles.iconButton, { backgroundColor: colors.border }]}
                          onPress={() => router.push(`/item/${draft.id}/edit`)}
                        >
                          <Icon name="pencil" size="sm" color="muted" />
                        </Pressable>

                        <Pressable
                          style={[styles.iconButton, { backgroundColor: colors.error + '20' }]}
                          onPress={() => handleDelete(draft.id, draft.name)}
                          disabled={deleteMutation.isPending}
                        >
                          <Icon name="trash-o" size="sm" customColor={colors.error} />
                        </Pressable>
                      </RNView>
                    </RNView>
                  ))}
                </RNView>
              </RNView>
            ))}
          </RNView>
        )}

        {/* Info Note */}
        <RNView style={[styles.infoNote, { backgroundColor: colors.surface }]}>
          <Icon name="info-circle" size="sm" color="muted" />
          <Text variant="caption" color="muted" style={styles.infoNoteText}>
            Draft items are only visible to you until published. Others won't see them on your wishlist.
          </Text>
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
    paddingBottom: spacing[10],
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  headerIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  headerTitle: {
    marginBottom: spacing[1],
  },
  emptyState: {
    alignItems: 'center',
    padding: spacing[8],
    borderWidth: 1,
    borderRadius: borderRadius.xl,
    borderStyle: 'dashed',
  },
  emptyTitle: {
    marginTop: spacing[4],
    marginBottom: spacing[2],
  },
  emptyText: {
    textAlign: 'center',
    lineHeight: 20,
  },
  groupsContainer: {
    gap: spacing[6],
  },
  group: {
    gap: spacing[3],
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing[1],
  },
  itemsList: {
    gap: spacing[3],
  },
  draftCard: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    padding: spacing[3],
    overflow: 'hidden',
  },
  draftBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderBottomRightRadius: borderRadius.md,
  },
  draftBadgeText: {
    color: '#fff',
    fontSize: 9,
    letterSpacing: 0.5,
  },
  draftContent: {
    flexDirection: 'row',
    marginTop: spacing[4],
    marginBottom: spacing[3],
  },
  draftImage: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.md,
  },
  draftImagePlaceholder: {
    width: 64,
    height: 64,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  draftInfo: {
    flex: 1,
    marginLeft: spacing[3],
    justifyContent: 'center',
  },
  draftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  publishButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1.5],
    paddingHorizontal: spacing[3.5],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.md,
    flex: 1,
    justifyContent: 'center',
  },
  publishButtonText: {
    color: '#fff',
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing[3.5],
    borderRadius: borderRadius.md,
    gap: spacing[2.5],
    marginTop: spacing[6],
  },
  infoNoteText: {
    flex: 1,
    lineHeight: 18,
  },
});
