/**
 * Item Detail Screen
 */

import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  Pressable,
  Image,
  Linking,
  Alert,
  Share,
  TextInput,
  View as RNView,
  ActivityIndicator,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  Text,
  Icon,
  Avatar,
  Badge,
  Button,
  PageLoading,
  EmptyState,
  PriceDisplay,
} from '@/components/ui';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

// Helper to format relative time
function formatRelativeTime(date: Date | string): string {
  const now = new Date();
  const then = new Date(date);
  const diffMs = now.getTime() - then.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return then.toLocaleDateString();
}

interface ReplyTarget {
  commentId: string;
  userName: string;
  isVisible: boolean;
}

export default function ItemDetailScreen() {
  const { id, groupId } = useLocalSearchParams<{ id: string; groupId?: string }>();
  const [refreshing, setRefreshing] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [shareWithOwner, setShareWithOwner] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [replyTarget, setReplyTarget] = useState<ReplyTarget | null>(null);
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState('');
  const colors = useThemeColors();
  const { user } = useAuth();
  const utils = trpc.useUtils();

  // Fetch item details
  const itemQuery = trpc.item.getById.useQuery(
    { id: id! },
    { enabled: !!id }
  );

  const item = itemQuery.data;

  // Group dib queries
  const groupDibEligibilityQuery = trpc.dib.checkGroupDibEligibility.useQuery(
    { itemId: id! },
    { enabled: !!id && !!user && !item?.isOwner }
  );

  const groupDibDetailsQuery = trpc.dib.getGroupDibDetails.useQuery(
    { itemId: id! },
    { enabled: !!id && !!user && !item?.isOwner }
  );

  // Dib mutations
  const dibMutation = trpc.dib.callDibs.useMutation({
    onSuccess: () => {
      utils.item.getById.invalidate({ id });
      Alert.alert('Success', 'You dibbed this item!');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const undibMutation = trpc.dib.undoDibs.useMutation({
    onSuccess: () => {
      utils.item.getById.invalidate({ id });
      Alert.alert('Success', 'Dib removed');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const markPurchasedMutation = trpc.dib.markPurchased.useMutation({
    onSuccess: () => {
      utils.item.getById.invalidate({ id });
      Alert.alert('Success', 'Marked as purchased!');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const deleteMutation = trpc.item.delete.useMutation({
    onSuccess: () => {
      Alert.alert('Success', 'Item deleted', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  // Group dib mutations
  const startGroupDibMutation = trpc.dib.startGroupDib.useMutation({
    onSuccess: () => {
      utils.item.getById.invalidate({ id });
      utils.dib.getGroupDibDetails.invalidate({ itemId: id });
      utils.dib.checkGroupDibEligibility.invalidate({ itemId: id });
      utils.dib.getMyDibs.invalidate();
      Alert.alert('Success', 'Group dib started! Others can now join.');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const joinGroupDibMutation = trpc.dib.joinGroupDib.useMutation({
    onSuccess: () => {
      utils.item.getById.invalidate({ id });
      utils.dib.getGroupDibDetails.invalidate({ itemId: id });
      utils.dib.getMyDibs.invalidate();
      Alert.alert('Success', 'You joined the group dib!');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const leaveGroupDibMutation = trpc.dib.leaveGroupDib.useMutation({
    onSuccess: () => {
      utils.item.getById.invalidate({ id });
      utils.dib.getGroupDibDetails.invalidate({ itemId: id });
      utils.dib.getMyDibs.invalidate();
      Alert.alert('Success', 'You left the group dib.');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  // Reactions queries and mutations (only when groupId is available)
  const reactionsQuery = trpc.reaction.listByItem.useQuery(
    { itemId: id!, groupId: groupId! },
    { enabled: !!id && !!groupId }
  );

  const toggleReactionMutation = trpc.reaction.toggle.useMutation({
    onSuccess: () => {
      reactionsQuery.refetch();
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  // Comments queries and mutations (only when groupId is available)
  const commentsQuery = trpc.comment.listByItem.useQuery(
    { itemId: id!, groupId: groupId! },
    { enabled: !!id && !!groupId }
  );

  const createCommentMutation = trpc.comment.create.useMutation({
    onSuccess: () => {
      setCommentText('');
      setShareWithOwner(false);
      commentsQuery.refetch();
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const deleteCommentMutation = trpc.comment.delete.useMutation({
    onSuccess: () => {
      commentsQuery.refetch();
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const updateCommentMutation = trpc.comment.update.useMutation({
    onSuccess: () => {
      setEditingCommentId(null);
      setEditCommentText('');
      commentsQuery.refetch();
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleSubmitComment = () => {
    if (!commentText.trim() || !groupId) return;

    const shouldBeVisible = replyTarget?.isVisible || shareWithOwner;

    createCommentMutation.mutate({
      itemId: id!,
      groupId,
      content: commentText.trim(),
      visibleToOwner: shouldBeVisible,
      parentCommentId: replyTarget?.commentId,
    });

    setReplyTarget(null);
  };

  const handleStartReply = (commentId: string, userName: string, isVisible: boolean) => {
    setReplyTarget({ commentId, userName, isVisible });
    if (isVisible) {
      setShareWithOwner(true);
    }
  };

  const handleCancelReply = () => {
    setReplyTarget(null);
    setShareWithOwner(false);
  };

  const handleStartEdit = (commentId: string, content: string) => {
    setEditingCommentId(commentId);
    setEditCommentText(content);
  };

  const handleSaveEdit = () => {
    if (!editingCommentId || !editCommentText.trim()) return;
    updateCommentMutation.mutate({
      id: editingCommentId,
      content: editCommentText.trim(),
    });
  };

  const handleCancelEdit = () => {
    setEditingCommentId(null);
    setEditCommentText('');
  };

  const handleDeleteComment = (commentId: string) => {
    Alert.alert(
      'Delete Comment',
      'Are you sure you want to delete this comment?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteCommentMutation.mutate({ id: commentId }),
        },
      ]
    );
  };

  const handleDelete = () => {
    if (!id) return;
    Alert.alert(
      'Delete Item',
      'Are you sure you want to delete this item? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMutation.mutate({ id }),
        },
      ]
    );
  };

  const handleShare = async () => {
    if (!item) return;
    try {
      const message = item.url
        ? `Check out "${item.name}" ${item.price ? `- $${item.price.toFixed(2)}` : ''}\n${item.url}`
        : `Check out "${item.name}" on my wishlist! ${item.price ? `$${item.price.toFixed(2)}` : ''}`;
      await Share.share({
        message,
        title: item.name,
      });
    } catch {
      // User cancelled or share failed
    }
  };

  const handleCopyUrl = async () => {
    if (!item?.url) return;
    await Clipboard.setStringAsync(item.url);
    Alert.alert('Copied!', 'Link copied to clipboard');
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([
      itemQuery.refetch(),
      groupId ? commentsQuery.refetch() : Promise.resolve(),
    ]);
    setRefreshing(false);
  }, [itemQuery, commentsQuery, groupId]);

  const handleDib = () => {
    if (!id) return;
    Alert.alert(
      'Dib This Item',
      'Are you sure you want to dib this item? Others will know someone has claimed it.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Dib It!',
          onPress: () => dibMutation.mutate({ itemId: id }),
        },
      ]
    );
  };

  const handleUndib = () => {
    if (!id) return;
    Alert.alert(
      'Remove Dib',
      'Are you sure you want to remove your dib on this item?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () => undibMutation.mutate({ itemId: id }),
        },
      ]
    );
  };

  const handleMarkPurchased = () => {
    if (!item?.userDibId) return;
    const isPurchased = item.dibs.find((d) => d.id === item.userDibId)?.purchased;
    markPurchasedMutation.mutate({
      dibId: item.userDibId,
      purchased: !isPurchased,
    });
  };

  const handleStartGroupDib = () => {
    if (!id) return;
    Alert.alert(
      'Start Group Dib',
      'Start a group dib so others can chip in on this item. You can coordinate contributions once others join.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Start Group Dib',
          onPress: () => startGroupDibMutation.mutate({ itemId: id }),
        },
      ]
    );
  };

  const handleJoinGroupDib = () => {
    if (!id) return;
    Alert.alert(
      'Join Group Dib',
      'Join this group dib to chip in on purchasing this item together with others.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Join',
          onPress: () => joinGroupDibMutation.mutate({ itemId: id }),
        },
      ]
    );
  };

  const handleLeaveGroupDib = () => {
    if (!id) return;
    Alert.alert(
      'Leave Group Dib',
      'Are you sure you want to leave this group dib?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Leave',
          style: 'destructive',
          onPress: () => leaveGroupDibMutation.mutate({ itemId: id }),
        },
      ]
    );
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // Match web's exact 4 reactions with icon names
  const AVAILABLE_REACTIONS = [
    { emoji: 'thumbs-up', icon: 'thumbs-up' as const, label: 'Like' },
    { emoji: 'heart', icon: 'heart' as const, label: 'Love' },
    { emoji: 'party', icon: 'trophy' as const, label: 'Celebrate' },
    { emoji: 'question', icon: 'question-circle' as const, label: 'Question' },
  ];

  const handleToggleReaction = (emoji: string) => {
    if (!id || !groupId) return;
    toggleReactionMutation.mutate({ itemId: id, groupId, emoji });
    setShowEmojiPicker(false);
  };

  const getReactionSummary = () => {
    const reactions = reactionsQuery.data ?? [];
    const summary: Record<string, { count: number; userReacted: boolean }> = {};
    const currentUserId = user?.id;

    for (const reaction of reactions) {
      if (!summary[reaction.emoji]) {
        summary[reaction.emoji] = { count: 0, userReacted: false };
      }
      summary[reaction.emoji].count++;
      if (reaction.user?.id === currentUserId) {
        summary[reaction.emoji].userReacted = true;
      }
    }

    return summary;
  };

  const getUserReaction = () => {
    const reactions = reactionsQuery.data ?? [];
    return reactions.find((r) => r.user?.id === user?.id);
  };

  if (itemQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Item Details' }} />
        <PageLoading text="Loading item..." />
      </>
    );
  }

  if (itemQuery.isError || !item) {
    return (
      <>
        <Stack.Screen options={{ title: 'Item Details' }} />
        <RNView style={[styles.container, { backgroundColor: colors.background }]}>
          <EmptyState
            icon={<Icon name="exclamation-circle" size="xl" color="muted" />}
            title="Item Not Found"
            description={itemQuery.error?.message || 'This item could not be loaded.'}
            action={{ label: 'Go Back', onPress: () => router.back(), variant: 'outline' }}
          />
        </RNView>
      </>
    );
  }

  const isPurchased = item.userHasDibbed && item.dibs.find((d) => d.id === item.userDibId)?.purchased;
  const canDib = !item.isOwner && item.availableQuantity > 0 && !item.userHasDibbed;
  const showDibActions = !item.isOwner;

  return (
    <>
      <Stack.Screen
        options={{
          title: item.name,
          headerRight: () => (
            <RNView style={styles.headerButtons}>
              <Pressable onPress={handleShare} style={styles.headerButton}>
                <Icon name="share" size="sm" customColor={colors.primary} />
              </Pressable>
              {item.isOwner && (
                <>
                  <Pressable
                    onPress={() => router.push(`/item/${id}/edit`)}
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
                      <Icon name="trash-o" size="md" customColor={colors.error} />
                    )}
                  </Pressable>
                </>
              )}
            </RNView>
          ),
        }}
      />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {item.thumbnailUrl && (
          <Image source={{ uri: item.thumbnailUrl }} style={styles.itemImage} resizeMode="cover" />
        )}

        <RNView style={styles.details}>
          <Text variant="h2" style={styles.itemName}>{item.name}</Text>

          {item.price != null && (
            <RNView style={styles.price}>
              <PriceDisplay value={Math.round(item.price * 100)} size="lg" />
            </RNView>
          )}

          {/* Availability status */}
          <RNView style={styles.statusContainer}>
            {item.isOwner ? (
              <Badge variant="primary" size="md">Your Item</Badge>
            ) : item.availableQuantity === 0 ? (
              <Badge variant="error" size="md">Fully Dibbed</Badge>
            ) : item.totalClaimed > 0 ? (
              <Badge variant="warning" size="md">
                {item.availableQuantity} of {item.quantity} Available
              </Badge>
            ) : (
              <Badge variant="success" size="md">Available</Badge>
            )}

            {item.userHasDibbed && (
              <Badge variant="primary" size="md" style={{ marginLeft: spacing[2] }}>
                {isPurchased ? 'Purchased' : 'You Dibbed'}
              </Badge>
            )}
          </RNView>

          {/* Item details */}
          {item.notes && (
            <RNView style={styles.section}>
              <Text variant="overline" color="muted" style={styles.sectionTitle}>Notes</Text>
              <Text variant="body">{item.notes}</Text>
            </RNView>
          )}

          {(item.size || item.color) && (
            <RNView style={styles.section}>
              <Text variant="overline" color="muted" style={styles.sectionTitle}>Specifications</Text>
              {item.size && (
                <RNView style={styles.specRow}>
                  <Text variant="body" color="muted" style={styles.specLabel}>Size:</Text>
                  <Text variant="body" weight="medium">{item.size}</Text>
                </RNView>
              )}
              {item.color && (
                <RNView style={styles.specRow}>
                  <Text variant="body" color="muted" style={styles.specLabel}>Color:</Text>
                  <RNView style={styles.colorContainer}>
                    {item.colorHex && (
                      <RNView style={[styles.colorSwatch, { backgroundColor: item.colorHex }]} />
                    )}
                    <Text variant="body" weight="medium">{item.color}</Text>
                  </RNView>
                </RNView>
              )}
            </RNView>
          )}

          {item.quantity > 1 && (
            <RNView style={styles.section}>
              <Text variant="overline" color="muted" style={styles.sectionTitle}>Quantity</Text>
              <Text variant="body">
                Wants {item.quantity} · {item.availableQuantity} still needed
              </Text>
            </RNView>
          )}

          {/* Wishlist info */}
          <RNView style={styles.section}>
            <Text variant="overline" color="muted" style={styles.sectionTitle}>From Wishlist</Text>
            <Pressable
              style={[styles.wishlistLink, { backgroundColor: colors.base200 }]}
              onPress={() => router.push(`/wishlist/${item.wishlist.id}`)}
            >
              <Text variant="body" weight="semibold" color="primary">{item.wishlist.name}</Text>
              <Text variant="caption" color="muted">by {item.wishlist.ownerName}</Text>
            </Pressable>
          </RNView>

          {/* Product link */}
          {item.url && (
            <RNView style={styles.linkButtons}>
              <Button
                variant="primary"
                leftIcon={<Icon name="external-link" size="sm" customColor="#fff" />}
                onPress={() => Linking.openURL(item.url!)}
                style={{ flex: 1 }}
              >
                View Product
              </Button>
              <Button
                variant="outline"
                leftIcon={<Icon name="copy" size="sm" color="primary" />}
                onPress={handleCopyUrl}
                style={styles.copyButton}
              />
            </RNView>
          )}

          {/* Dib actions */}
          {showDibActions && (
            <RNView style={styles.actionSection}>
              {canDib && (
                <Button
                  variant="primary"
                  leftIcon={<Icon name="hand-paper-o" size="sm" customColor="#fff" />}
                  onPress={handleDib}
                  loading={dibMutation.isPending}
                  fullWidth
                  size="lg"
                >
                  Dib This Item
                </Button>
              )}

              {item.userHasDibbed && (
                <>
                  <Pressable
                    style={[
                      styles.purchasedButton,
                      isPurchased && styles.purchasedButtonActive,
                      { borderColor: isPurchased ? colors.success : colors.primary },
                    ]}
                    onPress={handleMarkPurchased}
                    disabled={markPurchasedMutation.isPending}
                  >
                    {markPurchasedMutation.isPending ? (
                      <ActivityIndicator color={colors.primary} />
                    ) : (
                      <>
                        <Icon
                          name={isPurchased ? 'check-circle' : 'circle-o'}
                          size="sm"
                          customColor={isPurchased ? colors.success : colors.primary}
                        />
                        <Text
                          variant="body"
                          weight="semibold"
                          style={{ color: isPurchased ? colors.success : colors.primary }}
                        >
                          {isPurchased ? 'Marked as Purchased' : 'Mark as Purchased'}
                        </Text>
                      </>
                    )}
                  </Pressable>

                  <Button
                    variant="outline"
                    leftIcon={<Icon name="times" size="sm" customColor={colors.error} />}
                    onPress={handleUndib}
                    loading={undibMutation.isPending}
                    fullWidth
                    style={{ borderColor: colors.error }}
                    textStyle={{ color: colors.error }}
                  >
                    Remove Dib
                  </Button>
                </>
              )}
            </RNView>
          )}

          {/* Group Dib Section */}
          {showDibActions && groupDibEligibilityQuery.data?.eligible && (
            <RNView style={[styles.groupDibSection, { borderTopColor: colors.border }]}>
              <Text variant="overline" color="muted" style={styles.sectionTitle}>Group Dib</Text>

              {groupDibDetailsQuery.data?.groupDibId ? (
                <RNView style={[styles.groupDibCard, { borderColor: '#8b5cf640' }]}>
                  <RNView style={styles.groupDibHeader}>
                    <RNView style={[styles.groupDibIconContainer, { backgroundColor: '#8b5cf620' }]}>
                      <Icon name="users" size="sm" customColor="#8b5cf6" />
                    </RNView>
                    <RNView style={styles.groupDibInfo}>
                      <Text variant="body" weight="semibold">Group Dib Active</Text>
                      <Text variant="caption" color="muted">
                        {groupDibDetailsQuery.data.currentParticipants} participant{groupDibDetailsQuery.data.currentParticipants !== 1 ? 's' : ''}
                        {(() => {
                          const initiator = groupDibDetailsQuery.data.participants?.find(p => p.type === 'GROUP_INITIATOR');
                          return initiator?.displayName ? ` · Started by ${initiator.displayName}` : '';
                        })()}
                      </Text>
                    </RNView>
                  </RNView>

                  {item.price != null && (
                    <RNView style={[styles.groupDibPriceInfo, { backgroundColor: colors.base200 }]}>
                      <RNView style={styles.groupDibPriceRow}>
                        <Text variant="body" color="muted">Total price:</Text>
                        <Text variant="body" weight="semibold">{formatCurrency(item.price)}</Text>
                      </RNView>
                      {groupDibDetailsQuery.data.yourContribution != null && (
                        <RNView style={styles.groupDibPriceRow}>
                          <Text variant="body" color="muted">Your share:</Text>
                          <Text variant="body" weight="semibold" style={{ color: '#8b5cf6' }}>
                            {formatCurrency(groupDibDetailsQuery.data.yourContribution)}
                          </Text>
                        </RNView>
                      )}
                    </RNView>
                  )}

                  {groupDibDetailsQuery.data.isParticipant ? (
                    <RNView style={styles.groupDibActions}>
                      <Button
                        variant="primary"
                        leftIcon={<Icon name="info-circle" size="sm" customColor="#fff" />}
                        onPress={() => router.push(`/group-dib/${id}`)}
                        style={{ flex: 1, backgroundColor: '#8b5cf6' }}
                      >
                        View Details
                      </Button>
                      <Button
                        variant="outline"
                        leftIcon={<Icon name="sign-out" size="sm" customColor={colors.error} />}
                        onPress={handleLeaveGroupDib}
                        loading={leaveGroupDibMutation.isPending}
                        style={{ borderColor: colors.error }}
                        textStyle={{ color: colors.error }}
                      >
                        Leave
                      </Button>
                    </RNView>
                  ) : (
                    <Button
                      variant="primary"
                      leftIcon={<Icon name="user-plus" size="sm" customColor="#fff" />}
                      onPress={handleJoinGroupDib}
                      loading={joinGroupDibMutation.isPending}
                      fullWidth
                      style={{ backgroundColor: '#8b5cf6' }}
                    >
                      Join Group Dib
                    </Button>
                  )}
                </RNView>
              ) : (
                !item.userHasDibbed && (
                  <RNView style={[styles.groupDibCard, { borderColor: colors.border }]}>
                    <RNView style={styles.groupDibHeader}>
                      <RNView style={[styles.groupDibIconContainer, { backgroundColor: colors.primary + '15' }]}>
                        <Icon name="users" size="sm" customColor={colors.primary} />
                      </RNView>
                      <RNView style={styles.groupDibInfo}>
                        <Text variant="body" weight="semibold">Start a Group Dib</Text>
                        <Text variant="caption" color="muted">
                          Invite others to chip in on this item
                        </Text>
                      </RNView>
                    </RNView>
                    <Text variant="body" color="muted" style={styles.groupDibDescription}>
                      Group dibs let multiple people contribute toward purchasing a gift together.
                      Great for expensive items!
                    </Text>
                    <Button
                      variant="primary"
                      leftIcon={<Icon name="users" size="sm" customColor="#fff" />}
                      onPress={handleStartGroupDib}
                      loading={startGroupDibMutation.isPending}
                      fullWidth
                    >
                      Start Group Dib
                    </Button>
                  </RNView>
                )
              )}
            </RNView>
          )}

          {/* Reactions Section */}
          {groupId && !item.isOwner && (
            <RNView style={[styles.reactionsSection, { borderTopColor: colors.border }]}>
              <Text variant="overline" color="muted" style={styles.sectionTitle}>Reactions</Text>
              <RNView style={styles.reactionsContainer}>
                <RNView style={styles.reactionsList}>
                  {Object.entries(getReactionSummary()).map(([emoji, { count, userReacted }]) => {
                    const reactionDef = AVAILABLE_REACTIONS.find((r) => r.emoji === emoji);
                    const iconName = reactionDef?.icon || 'thumbs-up';
                    return (
                      <Pressable
                        key={emoji}
                        style={[
                          styles.reactionChip,
                          userReacted && [styles.reactionChipActive, { borderColor: colors.primary }],
                          { borderColor: userReacted ? colors.primary : colors.border },
                        ]}
                        onPress={() => handleToggleReaction(emoji)}
                        disabled={toggleReactionMutation.isPending}
                      >
                        <Icon name={iconName} size="xs" customColor={userReacted ? colors.primary : colors.textMuted} />
                        <Text variant="caption" weight="medium" style={{ color: userReacted ? colors.primary : colors.text }}>
                          {count}
                        </Text>
                      </Pressable>
                    );
                  })}
                </RNView>

                <Pressable
                  style={[styles.addReactionButton, { borderColor: colors.border }]}
                  onPress={() => setShowEmojiPicker(!showEmojiPicker)}
                >
                  <Icon name="smile-o" size="sm" customColor={colors.textMuted} />
                  <Text variant="caption" color="muted">
                    {getUserReaction() ? 'Change' : 'React'}
                  </Text>
                </Pressable>

                {showEmojiPicker && (
                  <RNView style={[styles.emojiPicker, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    {AVAILABLE_REACTIONS.map((reaction) => {
                      const isSelected = getUserReaction()?.emoji === reaction.emoji;
                      return (
                        <Pressable
                          key={reaction.emoji}
                          style={[
                            styles.emojiOption,
                            isSelected && { backgroundColor: colors.primary + '20' },
                          ]}
                          onPress={() => handleToggleReaction(reaction.emoji)}
                          disabled={toggleReactionMutation.isPending}
                        >
                          <Icon
                            name={reaction.icon}
                            size="md"
                            customColor={isSelected ? colors.primary : colors.textMuted}
                          />
                        </Pressable>
                      );
                    })}
                  </RNView>
                )}
              </RNView>
            </RNView>
          )}

          {/* Comments Section */}
          {groupId && !item.isOwner && (
            <RNView style={[styles.commentsSection, { borderTopColor: colors.border }]}>
              <Text variant="overline" color="muted" style={styles.sectionTitle}>Comments</Text>
              <Text variant="caption" color="muted" style={styles.commentsHint}>
                Coordinate with others about this gift. Comments hidden from wishlist owner by default.
              </Text>

              {/* Reply indicator */}
              {replyTarget && (
                <RNView style={[styles.replyIndicator, { backgroundColor: colors.primary + '10', borderColor: colors.primary + '30' }]}>
                  <RNView style={styles.replyIndicatorContent}>
                    <Icon name="reply" size="xs" customColor={colors.primary} />
                    <Text variant="caption" style={{ color: colors.primary }}>
                      Replying to <Text weight="semibold">{replyTarget.userName}</Text>
                      {replyTarget.isVisible && <Text style={{ color: colors.success }}> (public)</Text>}
                    </Text>
                  </RNView>
                  <Pressable onPress={handleCancelReply} style={styles.cancelReplyButton}>
                    <Icon name="times" size="xs" customColor={colors.textMuted} />
                  </Pressable>
                </RNView>
              )}

              {/* Comment Input */}
              <RNView style={[styles.commentInputContainer, { borderColor: colors.border }]}>
                <TextInput
                  style={[styles.commentInput, { color: colors.text }]}
                  placeholder={replyTarget ? `Reply to ${replyTarget.userName}...` : 'Add a comment...'}
                  placeholderTextColor={colors.textMuted}
                  value={commentText}
                  onChangeText={setCommentText}
                  multiline
                  maxLength={2000}
                />
                <RNView style={styles.commentInputFooter}>
                  <RNView style={[styles.visibilityToggleContainer, { backgroundColor: colors.base200 }]}>
                    <Pressable
                      style={[
                        styles.visibilityOption,
                        !shareWithOwner && [styles.visibilityOptionActive, { backgroundColor: colors.background }],
                      ]}
                      onPress={() => setShareWithOwner(false)}
                      disabled={replyTarget?.isVisible}
                    >
                      <Icon name="eye-slash" size="xs" customColor={!shareWithOwner ? colors.text : colors.textMuted} />
                      <Text variant="caption" weight="medium" style={{ color: !shareWithOwner ? colors.text : colors.textMuted }}>
                        Secret
                      </Text>
                    </Pressable>
                    <Pressable
                      style={[
                        styles.visibilityOption,
                        shareWithOwner && [styles.visibilityOptionActive, { backgroundColor: colors.success + '20' }],
                      ]}
                      onPress={() => setShareWithOwner(true)}
                    >
                      <Icon name="eye" size="xs" customColor={shareWithOwner ? colors.success : colors.textMuted} />
                      <Text variant="caption" weight="medium" style={{ color: shareWithOwner ? colors.success : colors.textMuted }}>
                        Public
                      </Text>
                    </Pressable>
                  </RNView>
                  <Pressable
                    style={[styles.sendButton, { backgroundColor: colors.primary }]}
                    onPress={handleSubmitComment}
                    disabled={!commentText.trim() || createCommentMutation.isPending}
                  >
                    {createCommentMutation.isPending ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Icon name="send" size="xs" customColor="#fff" />
                    )}
                  </Pressable>
                </RNView>
              </RNView>

              {/* Comments List */}
              {commentsQuery.isLoading ? (
                <ActivityIndicator style={styles.commentsLoading} color={colors.primary} />
              ) : commentsQuery.data?.comments && commentsQuery.data.comments.length > 0 ? (
                <RNView style={styles.commentsList}>
                  {commentsQuery.data.comments.map((comment) => (
                    <CommentItem
                      key={comment.id}
                      comment={comment}
                      colors={colors}
                      editingCommentId={editingCommentId}
                      editCommentText={editCommentText}
                      setEditCommentText={setEditCommentText}
                      onStartReply={handleStartReply}
                      onStartEdit={handleStartEdit}
                      onSaveEdit={handleSaveEdit}
                      onCancelEdit={handleCancelEdit}
                      onDelete={handleDeleteComment}
                      updateMutationPending={updateCommentMutation.isPending}
                    />
                  ))}
                </RNView>
              ) : (
                <Text variant="body" color="muted" style={styles.noComments}>
                  No comments yet. Be the first to comment!
                </Text>
              )}
            </RNView>
          )}
        </RNView>
      </ScrollView>
    </>
  );
}

interface CommentItemProps {
  comment: any;
  colors: any;
  editingCommentId: string | null;
  editCommentText: string;
  setEditCommentText: (text: string) => void;
  onStartReply: (commentId: string, userName: string, isVisible: boolean) => void;
  onStartEdit: (commentId: string, content: string) => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onDelete: (commentId: string) => void;
  updateMutationPending: boolean;
}

function CommentItem({
  comment,
  colors,
  editingCommentId,
  editCommentText,
  setEditCommentText,
  onStartReply,
  onStartEdit,
  onSaveEdit,
  onCancelEdit,
  onDelete,
  updateMutationPending,
}: CommentItemProps) {
  return (
    <RNView style={[styles.commentItem, { borderColor: colors.border }]}>
      <RNView style={styles.commentHeader}>
        <Avatar
          source={comment.userEffectiveAvatarUrl || undefined}
          name={comment.userEffectiveDisplayName || 'User'}
          size="sm"
        />
        <RNView style={styles.commentMeta}>
          <RNView style={styles.commentAuthorRow}>
            <Text variant="caption" weight="semibold">{comment.userEffectiveDisplayName}</Text>
            {comment.visibleToOwner && !comment.isFromOwner && (
              <Icon name="check-circle" size="xs" customColor={colors.success} style={{ marginLeft: spacing[1] }} />
            )}
          </RNView>
          <RNView style={styles.commentTimeRow}>
            <Text variant="caption" color="muted">{formatRelativeTime(comment.createdAt)}</Text>
            {comment.isEdited && <Text variant="caption" color="muted"> · edited</Text>}
          </RNView>
        </RNView>
        {!comment.visibleToOwner && (
          <RNView style={[styles.hiddenBadge, { backgroundColor: colors.base200 }]}>
            <Icon name="eye-slash" size="xs" customColor={colors.textMuted} />
          </RNView>
        )}
      </RNView>

      {editingCommentId === comment.id ? (
        <RNView style={styles.editCommentContainer}>
          <TextInput
            style={[styles.editCommentInput, { color: colors.text, borderColor: colors.border }]}
            value={editCommentText}
            onChangeText={setEditCommentText}
            multiline
            autoFocus
          />
          <RNView style={styles.editCommentActions}>
            <Pressable onPress={onCancelEdit} style={styles.editCancelButton}>
              <Text variant="caption" color="muted">Cancel</Text>
            </Pressable>
            <Pressable
              onPress={onSaveEdit}
              disabled={!editCommentText.trim() || updateMutationPending}
              style={[styles.editSaveButton, { backgroundColor: colors.primary }]}
            >
              {updateMutationPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text variant="caption" weight="medium" style={{ color: '#fff' }}>Save</Text>
              )}
            </Pressable>
          </RNView>
        </RNView>
      ) : (
        <>
          <Text variant="body" style={styles.commentContent}>{comment.content}</Text>

          <RNView style={styles.commentActions}>
            <Pressable
              onPress={() => onStartReply(comment.id, comment.userEffectiveDisplayName, comment.visibleToOwner || comment.isFromOwner)}
              style={styles.commentActionButton}
            >
              <Text variant="caption" weight="medium" color="primary">Reply</Text>
            </Pressable>
            {comment.isOwnComment && (
              <>
                <Text variant="caption" color="muted" style={{ marginHorizontal: spacing[1] }}>·</Text>
                <Pressable
                  onPress={() => onStartEdit(comment.id, comment.content)}
                  style={styles.commentActionButton}
                >
                  <Text variant="caption" weight="medium" color="primary">Edit</Text>
                </Pressable>
                <Text variant="caption" color="muted" style={{ marginHorizontal: spacing[1] }}>·</Text>
                <Pressable onPress={() => onDelete(comment.id)} style={styles.commentActionButton}>
                  <Text variant="caption" weight="medium" style={{ color: colors.error }}>Delete</Text>
                </Pressable>
              </>
            )}
          </RNView>

          {/* Nested replies */}
          {comment.replies && comment.replies.length > 0 && (
            <RNView style={[styles.repliesContainer, { borderLeftColor: colors.border }]}>
              {comment.replies.map((reply: any) => (
                <RNView key={reply.id} style={styles.replyItem}>
                  <RNView style={styles.replyHeader}>
                    <Avatar
                      source={reply.userEffectiveAvatarUrl || undefined}
                      name={reply.userEffectiveDisplayName || 'User'}
                      size="xs"
                    />
                    <RNView style={styles.replyMeta}>
                      <RNView style={styles.replyAuthorRow}>
                        <Text variant="caption" weight="semibold">{reply.userEffectiveDisplayName}</Text>
                        {reply.visibleToOwner && (
                          <Icon name="check-circle" size="xs" customColor={colors.success} style={{ marginLeft: spacing[0.5] }} />
                        )}
                        {reply.replyToDisplayName && (
                          <Text variant="caption" style={{ color: colors.primary }}>
                            {' '}@{reply.replyToDisplayName}
                          </Text>
                        )}
                      </RNView>
                      <RNView style={styles.replyTimeRow}>
                        <Text variant="caption" color="muted">{formatRelativeTime(reply.createdAt)}</Text>
                        {reply.isEdited && <Text variant="caption" color="muted"> · edited</Text>}
                      </RNView>
                    </RNView>
                  </RNView>

                  {editingCommentId === reply.id ? (
                    <RNView style={styles.editCommentContainer}>
                      <TextInput
                        style={[styles.editCommentInput, { color: colors.text, borderColor: colors.border }]}
                        value={editCommentText}
                        onChangeText={setEditCommentText}
                        multiline
                        autoFocus
                      />
                      <RNView style={styles.editCommentActions}>
                        <Pressable onPress={onCancelEdit} style={styles.editCancelButton}>
                          <Text variant="caption" color="muted">Cancel</Text>
                        </Pressable>
                        <Pressable
                          onPress={onSaveEdit}
                          disabled={!editCommentText.trim() || updateMutationPending}
                          style={[styles.editSaveButton, { backgroundColor: colors.primary }]}
                        >
                          {updateMutationPending ? (
                            <ActivityIndicator size="small" color="#fff" />
                          ) : (
                            <Text variant="caption" weight="medium" style={{ color: '#fff' }}>Save</Text>
                          )}
                        </Pressable>
                      </RNView>
                    </RNView>
                  ) : (
                    <>
                      <Text variant="bodySm" style={styles.replyContent}>{reply.content}</Text>

                      <RNView style={styles.commentActions}>
                        <Pressable
                          onPress={() => onStartReply(reply.id, reply.userEffectiveDisplayName, reply.visibleToOwner)}
                          style={styles.commentActionButton}
                        >
                          <Text variant="caption" weight="medium" color="primary">Reply</Text>
                        </Pressable>
                        {reply.isOwnComment && (
                          <>
                            <Text variant="caption" color="muted" style={{ marginHorizontal: spacing[1] }}>·</Text>
                            <Pressable
                              onPress={() => onStartEdit(reply.id, reply.content)}
                              style={styles.commentActionButton}
                            >
                              <Text variant="caption" weight="medium" color="primary">Edit</Text>
                            </Pressable>
                            <Text variant="caption" color="muted" style={{ marginHorizontal: spacing[1] }}>·</Text>
                            <Pressable onPress={() => onDelete(reply.id)} style={styles.commentActionButton}>
                              <Text variant="caption" weight="medium" style={{ color: colors.error }}>Delete</Text>
                            </Pressable>
                          </>
                        )}
                      </RNView>
                    </>
                  )}
                </RNView>
              ))}
            </RNView>
          )}
        </>
      )}
    </RNView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingBottom: spacing[8],
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  headerButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  itemImage: {
    width: '100%',
    height: 300,
  },
  details: {
    padding: spacing[4],
  },
  itemName: {
    marginBottom: spacing[2],
  },
  price: {
    marginBottom: spacing[3],
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: spacing[4],
  },
  section: {
    marginBottom: spacing[5],
  },
  sectionTitle: {
    marginBottom: spacing[2],
  },
  specRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[1.5],
  },
  specLabel: {
    width: 60,
  },
  colorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorSwatch: {
    width: 16,
    height: 16,
    borderRadius: borderRadius.sm,
    marginRight: spacing[2],
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  wishlistLink: {
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    gap: spacing[1],
  },
  linkButtons: {
    flexDirection: 'row',
    gap: spacing[2.5],
    marginTop: spacing[2],
    marginBottom: spacing[4],
  },
  copyButton: {
    paddingHorizontal: spacing[4],
  },
  actionSection: {
    marginTop: spacing[2],
    gap: spacing[3],
  },
  purchasedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2.5],
    paddingVertical: spacing[3.5],
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  purchasedButtonActive: {
    backgroundColor: '#22c55e10',
    borderColor: '#22c55e',
  },
  // Group Dib styles
  groupDibSection: {
    marginTop: spacing[6],
    paddingTop: spacing[5],
    borderTopWidth: 1,
  },
  groupDibCard: {
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    ...shadows.sm,
  },
  groupDibHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  groupDibIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing[3],
  },
  groupDibInfo: {
    flex: 1,
    gap: spacing[0.5],
  },
  groupDibDescription: {
    lineHeight: 20,
    marginBottom: spacing[4],
  },
  groupDibPriceInfo: {
    borderRadius: borderRadius.DEFAULT,
    padding: spacing[3],
    marginBottom: spacing[4],
  },
  groupDibPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing[1],
  },
  groupDibActions: {
    flexDirection: 'row',
    gap: spacing[2.5],
  },
  // Reactions styles
  reactionsSection: {
    marginTop: spacing[6],
    paddingTop: spacing[5],
    borderTopWidth: 1,
  },
  reactionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: spacing[2],
  },
  reactionsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[2.5],
    paddingVertical: spacing[1.5],
    borderRadius: borderRadius.full,
    borderWidth: 1,
    gap: spacing[1],
  },
  reactionChipActive: {
    backgroundColor: 'rgba(0,122,255,0.1)',
  },
  addReactionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1.5],
    borderRadius: borderRadius.full,
    borderWidth: 1,
    borderStyle: 'dashed',
    gap: spacing[1.5],
  },
  emojiPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: spacing[2],
    borderRadius: borderRadius.md,
    borderWidth: 1,
    marginTop: spacing[2],
    width: '100%',
    gap: spacing[1],
  },
  emojiOption: {
    padding: spacing[2],
    borderRadius: borderRadius.DEFAULT,
  },
  // Comments styles
  commentsSection: {
    marginTop: spacing[6],
    paddingTop: spacing[5],
    borderTopWidth: 1,
  },
  commentsHint: {
    marginBottom: spacing[4],
  },
  commentInputContainer: {
    borderWidth: 1,
    borderRadius: borderRadius.md,
    padding: spacing[3],
    marginBottom: spacing[4],
  },
  commentInput: {
    fontSize: 15,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  commentInputFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing[2],
  },
  visibilityToggleContainer: {
    flexDirection: 'row',
    borderRadius: borderRadius.DEFAULT,
    padding: spacing[0.5],
  },
  visibilityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[2.5],
    paddingVertical: spacing[1.5],
    borderRadius: borderRadius.sm,
  },
  visibilityOptionActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentsLoading: {
    marginVertical: spacing[5],
  },
  commentsList: {
    gap: spacing[3],
  },
  commentItem: {
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    ...shadows.sm,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[2],
    gap: spacing[2],
  },
  commentMeta: {
    flex: 1,
    gap: spacing[0.5],
  },
  commentAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  commentTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hiddenBadge: {
    paddingHorizontal: spacing[1.5],
    paddingVertical: spacing[0.5],
    borderRadius: borderRadius.sm,
  },
  commentContent: {
    lineHeight: 20,
  },
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[1.5],
  },
  commentActionButton: {
    paddingVertical: spacing[0.5],
    paddingHorizontal: spacing[0.5],
  },
  noComments: {
    textAlign: 'center',
    paddingVertical: spacing[5],
  },
  replyIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[2.5],
    borderRadius: borderRadius.DEFAULT,
    borderWidth: 1,
    marginBottom: spacing[3],
  },
  replyIndicatorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1.5],
    flex: 1,
  },
  cancelReplyButton: {
    padding: spacing[1],
  },
  editCommentContainer: {
    marginTop: spacing[2],
  },
  editCommentInput: {
    borderWidth: 1,
    borderRadius: borderRadius.DEFAULT,
    padding: spacing[2.5],
    fontSize: 14,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  editCommentActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  editCancelButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1.5],
  },
  editSaveButton: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
    borderRadius: borderRadius.sm,
  },
  repliesContainer: {
    marginTop: spacing[3],
    marginLeft: spacing[4],
    paddingLeft: spacing[3],
    borderLeftWidth: 2,
  },
  replyItem: {
    marginBottom: spacing[3],
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[1],
    gap: spacing[2],
  },
  replyMeta: {
    flex: 1,
    gap: spacing[0.5],
  },
  replyAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  replyTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  replyContent: {
    lineHeight: 18,
    marginLeft: spacing[8],
  },
});
