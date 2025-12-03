import { Stack, router } from 'expo-router';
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
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function DraftsScreen() {
  const [refreshing, setRefreshing] = useState(false);
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </>
    );
  }

  const totalDrafts = draftsQuery.data?.length ?? 0;

  return (
    <>
      <Stack.Screen options={{ title: 'Drafts' }} />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={[styles.headerIcon, { backgroundColor: '#f59e0b20' }]}>
            <FontAwesome name="file-text-o" size={32} color="#f59e0b" />
          </View>
          <Text style={styles.headerTitle}>Unpublished Items</Text>
          <Text style={[styles.headerSubtitle, { color: colors.text + '60' }]}>
            {totalDrafts === 0
              ? 'All your items are published'
              : `${totalDrafts} item${totalDrafts !== 1 ? 's' : ''} waiting to be published`}
          </Text>
        </View>

        {groupedDrafts.length === 0 ? (
          <View style={[styles.emptyState, { borderColor: colors.text + '20' }]}>
            <FontAwesome name="check-circle" size={48} color="#22c55e" />
            <Text style={styles.emptyTitle}>No drafts</Text>
            <Text style={[styles.emptyText, { color: colors.text + '60' }]}>
              All your wishlist items have been published. Drafts will appear here when you save items without publishing.
            </Text>
          </View>
        ) : (
          <View style={styles.groupsContainer}>
            {groupedDrafts.map((group) => (
              <View key={group.wishlistId} style={styles.group}>
                {/* Wishlist Header */}
                <TouchableOpacity
                  style={styles.groupHeader}
                  onPress={() => router.push(`/wishlist/${group.wishlistId}`)}
                  activeOpacity={0.7}
                >
                  <Text style={styles.groupTitle}>{group.wishlistName}</Text>
                  <FontAwesome name="chevron-right" size={12} color={colors.text + '40'} />
                </TouchableOpacity>

                {/* Draft Items */}
                <View style={styles.itemsList}>
                  {group.items.map((draft) => (
                    <View key={draft.id} style={[styles.draftCard, { borderColor: '#f59e0b40' }]}>
                      {/* Draft Badge */}
                      <View style={[styles.draftBadge, { backgroundColor: '#f59e0b' }]}>
                        <Text style={styles.draftBadgeText}>DRAFT</Text>
                      </View>

                      <View style={styles.draftContent}>
                        {/* Image */}
                        {draft.thumbnailUrl ? (
                          <Image source={{ uri: draft.thumbnailUrl }} style={styles.draftImage} />
                        ) : (
                          <View style={[styles.draftImagePlaceholder, { backgroundColor: colors.tint + '10' }]}>
                            <FontAwesome name="gift" size={24} color={colors.tint + '40'} />
                          </View>
                        )}

                        {/* Info */}
                        <View style={styles.draftInfo}>
                          <Text style={styles.draftName} numberOfLines={2}>
                            {draft.name}
                          </Text>
                          {draft.price && (
                            <Text style={[styles.draftPrice, { color: colors.tint }]}>
                              ${typeof draft.price === 'number' ? draft.price.toFixed(2) : draft.price}
                            </Text>
                          )}
                        </View>
                      </View>

                      {/* Actions */}
                      <View style={styles.draftActions}>
                        <TouchableOpacity
                          style={[styles.publishButton, { backgroundColor: colors.tint }]}
                          onPress={() => handlePublish(draft.id, draft.name)}
                          disabled={publishMutation.isPending}
                        >
                          {publishMutation.isPending ? (
                            <ActivityIndicator size="small" color="#fff" />
                          ) : (
                            <>
                              <FontAwesome name="check" size={12} color="#fff" />
                              <Text style={styles.publishButtonText}>Publish</Text>
                            </>
                          )}
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.iconButton, { backgroundColor: colors.text + '10' }]}
                          onPress={() => router.push(`/item/${draft.id}/edit`)}
                        >
                          <FontAwesome name="pencil" size={14} color={colors.text + '70'} />
                        </TouchableOpacity>

                        <TouchableOpacity
                          style={[styles.iconButton, { backgroundColor: '#ef444420' }]}
                          onPress={() => handleDelete(draft.id, draft.name)}
                          disabled={deleteMutation.isPending}
                        >
                          <FontAwesome name="trash-o" size={14} color="#ef4444" />
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Info Note */}
        <View style={[styles.infoNote, { backgroundColor: colors.text + '05' }]}>
          <FontAwesome name="info-circle" size={14} color={colors.text + '40'} />
          <Text style={[styles.infoNoteText, { color: colors.text + '60' }]}>
            Draft items are only visible to you until published. Others won't see them on your wishlist.
          </Text>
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
    paddingBottom: 40,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 24,
  },
  headerIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
  emptyState: {
    alignItems: 'center',
    padding: 32,
    borderWidth: 1,
    borderRadius: 16,
    borderStyle: 'dashed',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  groupsContainer: {
    gap: 24,
  },
  group: {
    gap: 12,
  },
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  groupTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  itemsList: {
    gap: 12,
  },
  draftCard: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    overflow: 'hidden',
  },
  draftBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderBottomRightRadius: 8,
  },
  draftBadgeText: {
    color: '#fff',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  draftContent: {
    flexDirection: 'row',
    marginTop: 16,
    marginBottom: 12,
  },
  draftImage: {
    width: 64,
    height: 64,
    borderRadius: 8,
  },
  draftImagePlaceholder: {
    width: 64,
    height: 64,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  draftInfo: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  draftName: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 4,
  },
  draftPrice: {
    fontSize: 14,
    fontWeight: '600',
  },
  draftActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  publishButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 8,
    flex: 1,
    justifyContent: 'center',
  },
  publishButtonText: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
  },
  iconButton: {
    width: 36,
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: 14,
    borderRadius: 10,
    gap: 10,
    marginTop: 24,
  },
  infoNoteText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});
