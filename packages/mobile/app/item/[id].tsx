import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Image,
  Linking,
  Alert,
  Share,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useState, useCallback, useMemo } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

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
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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

    // Determine visibility - if replying to visible comment, force visible
    const shouldBeVisible = replyTarget?.isVisible || shareWithOwner;

    createCommentMutation.mutate({
      itemId: id!,
      groupId,
      content: commentText.trim(),
      visibleToOwner: shouldBeVisible,
      parentCommentId: replyTarget?.commentId,
    });

    // Clear reply target after submit
    setReplyTarget(null);
  };

  const handleStartReply = (commentId: string, userName: string, isVisible: boolean) => {
    setReplyTarget({ commentId, userName, isVisible });
    // Auto-force public if replying to visible comment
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

  // Match web's exact 4 reactions with icon names (not emoji characters)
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

  // Get reaction summary for display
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
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </>
    );
  }

  if (itemQuery.isError || !item) {
    return (
      <>
        <Stack.Screen options={{ title: 'Item Details' }} />
        <View style={styles.container}>
          <View style={styles.errorContent}>
            <FontAwesome name="exclamation-circle" size={64} color={colors.tint + '50'} />
            <Text style={styles.errorTitle}>Item Not Found</Text>
            <Text style={styles.errorText}>
              {itemQuery.error?.message || 'This item could not be loaded.'}
            </Text>
            <TouchableOpacity
              style={[styles.backButton, { borderColor: colors.tint }]}
              onPress={() => router.back()}
            >
              <Text style={[styles.backButtonText, { color: colors.tint }]}>Go Back</Text>
            </TouchableOpacity>
          </View>
        </View>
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
            <View style={styles.headerButtons}>
              <TouchableOpacity
                onPress={handleShare}
                style={styles.headerButton}
              >
                <FontAwesome name="share" size={18} color={colors.tint} />
              </TouchableOpacity>
              {item.isOwner && (
                <>
                  <TouchableOpacity
                    onPress={() => router.push(`/item/${id}/edit`)}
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
                      <FontAwesome name="trash-o" size={20} color="#ef4444" />
                    )}
                  </TouchableOpacity>
                </>
              )}
            </View>
          ),
        }}
      />
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {item.thumbnailUrl && (
          <Image source={{ uri: item.thumbnailUrl }} style={styles.itemImage} resizeMode="cover" />
        )}

        <View style={styles.details}>
          <Text style={styles.itemName}>{item.name}</Text>

          {item.price != null && (
            <Text style={[styles.price, { color: colors.tint }]}>
              ${item.price.toFixed(2)}
            </Text>
          )}

          {/* Availability status */}
          <View style={styles.statusContainer}>
            {item.isOwner ? (
              <View style={[styles.statusBadge, { backgroundColor: colors.tint + '20' }]}>
                <Text style={[styles.statusText, { color: colors.tint }]}>Your Item</Text>
              </View>
            ) : item.availableQuantity === 0 ? (
              <View style={[styles.statusBadge, { backgroundColor: '#ef4444' + '20' }]}>
                <Text style={[styles.statusText, { color: '#ef4444' }]}>Fully Dibbed</Text>
              </View>
            ) : item.totalClaimed > 0 ? (
              <View style={[styles.statusBadge, { backgroundColor: '#f59e0b' + '20' }]}>
                <Text style={[styles.statusText, { color: '#f59e0b' }]}>
                  {item.availableQuantity} of {item.quantity} Available
                </Text>
              </View>
            ) : (
              <View style={[styles.statusBadge, { backgroundColor: '#22c55e' + '20' }]}>
                <Text style={[styles.statusText, { color: '#22c55e' }]}>Available</Text>
              </View>
            )}

            {item.userHasDibbed && (
              <View style={[styles.statusBadge, { backgroundColor: colors.tint + '20', marginLeft: 8 }]}>
                <FontAwesome name="check" size={12} color={colors.tint} />
                <Text style={[styles.statusText, { color: colors.tint, marginLeft: 4 }]}>
                  {isPurchased ? 'Purchased' : 'You Dibbed'}
                </Text>
              </View>
            )}
          </View>

          {/* Item details */}
          {item.notes && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Notes</Text>
              <Text style={styles.description}>{item.notes}</Text>
            </View>
          )}

          {(item.size || item.color) && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Specifications</Text>
              {item.size && (
                <View style={styles.specRow}>
                  <Text style={styles.specLabel}>Size:</Text>
                  <Text style={styles.specValue}>{item.size}</Text>
                </View>
              )}
              {item.color && (
                <View style={styles.specRow}>
                  <Text style={styles.specLabel}>Color:</Text>
                  <View style={styles.colorContainer}>
                    {item.colorHex && (
                      <View style={[styles.colorSwatch, { backgroundColor: item.colorHex }]} />
                    )}
                    <Text style={styles.specValue}>{item.color}</Text>
                  </View>
                </View>
              )}
            </View>
          )}

          {item.quantity > 1 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Quantity</Text>
              <Text style={styles.description}>
                Wants {item.quantity} • {item.availableQuantity} still needed
              </Text>
            </View>
          )}

          {/* Wishlist info */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>From Wishlist</Text>
            <TouchableOpacity
              style={styles.wishlistLink}
              onPress={() => router.push(`/wishlist/${item.wishlist.id}`)}
            >
              <Text style={[styles.wishlistName, { color: colors.tint }]}>{item.wishlist.name}</Text>
              <Text style={styles.wishlistOwner}>by {item.wishlist.ownerName}</Text>
            </TouchableOpacity>
          </View>

          {/* Product link */}
          {item.url && (
            <View style={styles.linkButtons}>
              <TouchableOpacity
                style={[styles.linkButton, styles.linkButtonPrimary, { backgroundColor: colors.tint }]}
                onPress={() => Linking.openURL(item.url!)}
              >
                <FontAwesome name="external-link" size={16} color="#fff" />
                <Text style={styles.linkButtonText}>View Product</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.linkButton, styles.linkButtonSecondary, { borderColor: colors.tint }]}
                onPress={handleCopyUrl}
              >
                <FontAwesome name="copy" size={16} color={colors.tint} />
              </TouchableOpacity>
            </View>
          )}

          {/* Dib actions */}
          {showDibActions && (
            <View style={styles.actionSection}>
              {canDib && (
                <TouchableOpacity
                  style={[styles.dibButton, { backgroundColor: colors.tint }]}
                  onPress={handleDib}
                  disabled={dibMutation.isPending}
                >
                  {dibMutation.isPending ? (
                    <ActivityIndicator color="#fff" />
                  ) : (
                    <>
                      <FontAwesome name="hand-paper-o" size={18} color="#fff" />
                      <Text style={styles.dibButtonText}>Dib This Item</Text>
                    </>
                  )}
                </TouchableOpacity>
              )}

              {item.userHasDibbed && (
                <>
                  <TouchableOpacity
                    style={[
                      styles.purchasedButton,
                      isPurchased && styles.purchasedButtonActive,
                      { borderColor: colors.tint },
                    ]}
                    onPress={handleMarkPurchased}
                    disabled={markPurchasedMutation.isPending}
                  >
                    {markPurchasedMutation.isPending ? (
                      <ActivityIndicator color={colors.tint} />
                    ) : (
                      <>
                        <FontAwesome
                          name={isPurchased ? 'check-circle' : 'circle-o'}
                          size={18}
                          color={isPurchased ? '#22c55e' : colors.tint}
                        />
                        <Text
                          style={[
                            styles.purchasedButtonText,
                            { color: isPurchased ? '#22c55e' : colors.tint },
                          ]}
                        >
                          {isPurchased ? 'Marked as Purchased' : 'Mark as Purchased'}
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.undibButton, { borderColor: '#ef4444' }]}
                    onPress={handleUndib}
                    disabled={undibMutation.isPending}
                  >
                    {undibMutation.isPending ? (
                      <ActivityIndicator color="#ef4444" />
                    ) : (
                      <>
                        <FontAwesome name="times" size={18} color="#ef4444" />
                        <Text style={[styles.undibButtonText, { color: '#ef4444' }]}>
                          Remove Dib
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                </>
              )}
            </View>
          )}

          {/* Group Dib Section */}
          {showDibActions && groupDibEligibilityQuery.data?.eligible && (
            <View style={styles.groupDibSection}>
              <Text style={styles.sectionTitle}>Group Dib</Text>

              {groupDibDetailsQuery.data?.hasGroupDib ? (
                // Show existing group dib details
                <View style={[styles.groupDibCard, { borderColor: '#8b5cf6' + '40' }]}>
                  <View style={styles.groupDibHeader}>
                    <View style={[styles.groupDibIconContainer, { backgroundColor: '#8b5cf6' + '20' }]}>
                      <FontAwesome name="users" size={18} color="#8b5cf6" />
                    </View>
                    <View style={styles.groupDibInfo}>
                      <Text style={styles.groupDibTitle}>Group Dib Active</Text>
                      <Text style={[styles.groupDibSubtitle, { color: colors.text + '60' }]}>
                        {groupDibDetailsQuery.data.participantCount} participant{groupDibDetailsQuery.data.participantCount !== 1 ? 's' : ''}
                        {groupDibDetailsQuery.data.initiatorName && ` • Started by ${groupDibDetailsQuery.data.initiatorName}`}
                      </Text>
                    </View>
                  </View>

                  {item.price != null && (
                    <View style={styles.groupDibPriceInfo}>
                      <View style={styles.groupDibPriceRow}>
                        <Text style={[styles.groupDibPriceLabel, { color: colors.text + '60' }]}>
                          Total price:
                        </Text>
                        <Text style={styles.groupDibPriceValue}>{formatCurrency(item.price)}</Text>
                      </View>
                      {groupDibDetailsQuery.data.userContribution != null && (
                        <View style={styles.groupDibPriceRow}>
                          <Text style={[styles.groupDibPriceLabel, { color: colors.text + '60' }]}>
                            Your share:
                          </Text>
                          <Text style={[styles.groupDibPriceValue, { color: '#8b5cf6' }]}>
                            {formatCurrency(groupDibDetailsQuery.data.userContribution)}
                          </Text>
                        </View>
                      )}
                    </View>
                  )}

                  {groupDibDetailsQuery.data.isParticipant ? (
                    <View style={styles.groupDibActions}>
                      <TouchableOpacity
                        style={[styles.viewGroupDibButton, { backgroundColor: '#8b5cf6' }]}
                        onPress={() => router.push(`/group-dib/${id}`)}
                      >
                        <FontAwesome name="info-circle" size={16} color="#fff" />
                        <Text style={styles.viewGroupDibText}>View Details</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.leaveGroupDibButton, { borderColor: '#ef4444' }]}
                        onPress={handleLeaveGroupDib}
                        disabled={leaveGroupDibMutation.isPending}
                      >
                        {leaveGroupDibMutation.isPending ? (
                          <ActivityIndicator color="#ef4444" />
                        ) : (
                          <>
                            <FontAwesome name="sign-out" size={16} color="#ef4444" />
                            <Text style={[styles.leaveGroupDibText, { color: '#ef4444' }]}>
                              Leave
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  ) : (
                    <TouchableOpacity
                      style={[styles.joinGroupDibButton, { backgroundColor: '#8b5cf6' }]}
                      onPress={handleJoinGroupDib}
                      disabled={joinGroupDibMutation.isPending}
                    >
                      {joinGroupDibMutation.isPending ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <>
                          <FontAwesome name="user-plus" size={16} color="#fff" />
                          <Text style={styles.joinGroupDibText}>Join Group Dib</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  )}
                </View>
              ) : (
                // Show option to start a group dib
                !item.userHasDibbed && (
                  <View style={[styles.groupDibCard, { borderColor: colors.text + '15' }]}>
                    <View style={styles.groupDibHeader}>
                      <View style={[styles.groupDibIconContainer, { backgroundColor: colors.tint + '15' }]}>
                        <FontAwesome name="users" size={18} color={colors.tint} />
                      </View>
                      <View style={styles.groupDibInfo}>
                        <Text style={styles.groupDibTitle}>Start a Group Dib</Text>
                        <Text style={[styles.groupDibSubtitle, { color: colors.text + '60' }]}>
                          Invite others to chip in on this item
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.groupDibDescription, { color: colors.text + '70' }]}>
                      Group dibs let multiple people contribute toward purchasing a gift together.
                      Great for expensive items!
                    </Text>
                    <TouchableOpacity
                      style={[styles.startGroupDibButton, { backgroundColor: colors.tint }]}
                      onPress={handleStartGroupDib}
                      disabled={startGroupDibMutation.isPending}
                    >
                      {startGroupDibMutation.isPending ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <>
                          <FontAwesome name="users" size={16} color="#fff" />
                          <Text style={styles.startGroupDibText}>Start Group Dib</Text>
                        </>
                      )}
                    </TouchableOpacity>
                  </View>
                )
              )}
            </View>
          )}

          {/* Reactions Section */}
          {groupId && !item.isOwner && (
            <View style={styles.reactionsSection}>
              <Text style={styles.sectionTitle}>Reactions</Text>
              <View style={styles.reactionsContainer}>
                {/* Show existing reactions summary */}
                <View style={styles.reactionsList}>
                  {Object.entries(getReactionSummary()).map(([emoji, { count, userReacted }]) => {
                    const reactionDef = AVAILABLE_REACTIONS.find((r) => r.emoji === emoji);
                    const iconName = reactionDef?.icon || 'thumbs-up';
                    return (
                      <TouchableOpacity
                        key={emoji}
                        style={[
                          styles.reactionChip,
                          userReacted && styles.reactionChipActive,
                          { borderColor: userReacted ? colors.tint : colors.text + '20' },
                        ]}
                        onPress={() => handleToggleReaction(emoji)}
                        disabled={toggleReactionMutation.isPending}
                      >
                        <FontAwesome name={iconName} size={14} color={userReacted ? colors.tint : colors.text + '70'} />
                        <Text style={[styles.reactionCount, userReacted && { color: colors.tint }]}>
                          {count}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {/* Add reaction button */}
                <TouchableOpacity
                  style={[styles.addReactionButton, { borderColor: colors.text + '20' }]}
                  onPress={() => setShowEmojiPicker(!showEmojiPicker)}
                >
                  <FontAwesome name="smile-o" size={18} color={colors.text + '60'} />
                  <Text style={[styles.addReactionText, { color: colors.text + '60' }]}>
                    {getUserReaction() ? 'Change' : 'React'}
                  </Text>
                </TouchableOpacity>

                {/* Reaction picker */}
                {showEmojiPicker && (
                  <View style={[styles.emojiPicker, { backgroundColor: colors.background, borderColor: colors.text + '20' }]}>
                    {AVAILABLE_REACTIONS.map((reaction) => {
                      const isSelected = getUserReaction()?.emoji === reaction.emoji;
                      return (
                        <TouchableOpacity
                          key={reaction.emoji}
                          style={[
                            styles.emojiOption,
                            isSelected && { backgroundColor: colors.tint + '20' },
                          ]}
                          onPress={() => handleToggleReaction(reaction.emoji)}
                          disabled={toggleReactionMutation.isPending}
                        >
                          <FontAwesome
                            name={reaction.icon}
                            size={20}
                            color={isSelected ? colors.tint : colors.text + '70'}
                          />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                )}
              </View>
            </View>
          )}

          {/* Comments Section */}
          {groupId && !item.isOwner && (
            <View style={styles.commentsSection}>
              <Text style={styles.sectionTitle}>Comments</Text>
              <Text style={[styles.commentsHint, { color: colors.text + '60' }]}>
                Coordinate with others about this gift. Comments hidden from wishlist owner by default.
              </Text>

              {/* Reply indicator */}
              {replyTarget && (
                <View style={[styles.replyIndicator, { backgroundColor: colors.tint + '10', borderColor: colors.tint + '30' }]}>
                  <View style={styles.replyIndicatorContent}>
                    <FontAwesome name="reply" size={12} color={colors.tint} />
                    <Text style={[styles.replyIndicatorText, { color: colors.tint }]}>
                      Replying to <Text style={{ fontWeight: '600' }}>{replyTarget.userName}</Text>
                      {replyTarget.isVisible && <Text style={{ color: '#22c55e' }}> (public)</Text>}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={handleCancelReply} style={styles.cancelReplyButton}>
                    <FontAwesome name="times" size={14} color={colors.text + '60'} />
                  </TouchableOpacity>
                </View>
              )}

              {/* Comment Input */}
              <View style={[styles.commentInputContainer, { borderColor: colors.text + '20' }]}>
                <TextInput
                  style={[styles.commentInput, { color: colors.text }]}
                  placeholder={replyTarget ? `Reply to ${replyTarget.userName}...` : 'Add a comment...'}
                  placeholderTextColor={colors.text + '50'}
                  value={commentText}
                  onChangeText={setCommentText}
                  multiline
                  maxLength={2000}
                />
                <View style={styles.commentInputFooter}>
                  {/* Secret/Public toggle */}
                  <View style={[styles.visibilityToggleContainer, { backgroundColor: colors.text + '08' }]}>
                    <TouchableOpacity
                      style={[
                        styles.visibilityOption,
                        !shareWithOwner && styles.visibilityOptionActive,
                        !shareWithOwner && { backgroundColor: colors.background },
                      ]}
                      onPress={() => setShareWithOwner(false)}
                      disabled={replyTarget?.isVisible}
                    >
                      <FontAwesome name="eye-slash" size={12} color={!shareWithOwner ? colors.text : colors.text + '50'} />
                      <Text style={[styles.visibilityOptionText, { color: !shareWithOwner ? colors.text : colors.text + '50' }]}>
                        Secret
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.visibilityOption,
                        shareWithOwner && styles.visibilityOptionActive,
                        shareWithOwner && { backgroundColor: '#22c55e20' },
                      ]}
                      onPress={() => setShareWithOwner(true)}
                    >
                      <FontAwesome name="eye" size={12} color={shareWithOwner ? '#22c55e' : colors.text + '50'} />
                      <Text style={[styles.visibilityOptionText, { color: shareWithOwner ? '#22c55e' : colors.text + '50' }]}>
                        Public
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <TouchableOpacity
                    style={[styles.sendButton, { backgroundColor: colors.tint }]}
                    onPress={handleSubmitComment}
                    disabled={!commentText.trim() || createCommentMutation.isPending}
                  >
                    {createCommentMutation.isPending ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <FontAwesome name="send" size={14} color="#fff" />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              {/* Comments List */}
              {commentsQuery.isLoading ? (
                <ActivityIndicator style={styles.commentsLoading} color={colors.tint} />
              ) : commentsQuery.data?.comments && commentsQuery.data.comments.length > 0 ? (
                <View style={styles.commentsList}>
                  {commentsQuery.data.comments.map((comment) => (
                    <View key={comment.id} style={[styles.commentItem, { borderColor: colors.text + '10' }]}>
                      <View style={styles.commentHeader}>
                        {comment.userEffectiveAvatarUrl ? (
                          <Image
                            source={{ uri: comment.userEffectiveAvatarUrl }}
                            style={styles.commentAvatar}
                          />
                        ) : (
                          <View style={[styles.commentAvatarPlaceholder, { backgroundColor: colors.tint + '20' }]}>
                            <FontAwesome name="user" size={12} color={colors.tint} />
                          </View>
                        )}
                        <View style={styles.commentMeta}>
                          <View style={styles.commentAuthorRow}>
                            <Text style={styles.commentAuthor}>{comment.userEffectiveDisplayName}</Text>
                            {comment.visibleToOwner && !comment.isFromOwner && (
                              <FontAwesome name="check-circle" size={12} color="#22c55e" style={{ marginLeft: 4 }} />
                            )}
                          </View>
                          <View style={styles.commentTimeRow}>
                            <Text style={[styles.commentTime, { color: colors.text + '50' }]}>
                              {formatRelativeTime(comment.createdAt)}
                            </Text>
                            {comment.isEdited && (
                              <Text style={[styles.editedLabel, { color: colors.text + '40' }]}> · edited</Text>
                            )}
                          </View>
                        </View>
                        {!comment.visibleToOwner && (
                          <View style={[styles.hiddenBadge, { backgroundColor: colors.text + '10' }]}>
                            <FontAwesome name="eye-slash" size={10} color={colors.text + '60'} />
                          </View>
                        )}
                      </View>

                      {/* Comment content or edit mode */}
                      {editingCommentId === comment.id ? (
                        <View style={styles.editCommentContainer}>
                          <TextInput
                            style={[styles.editCommentInput, { color: colors.text, borderColor: colors.text + '20' }]}
                            value={editCommentText}
                            onChangeText={setEditCommentText}
                            multiline
                            autoFocus
                          />
                          <View style={styles.editCommentActions}>
                            <TouchableOpacity onPress={handleCancelEdit} style={styles.editCancelButton}>
                              <Text style={[styles.editCancelText, { color: colors.text + '60' }]}>Cancel</Text>
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={handleSaveEdit}
                              disabled={!editCommentText.trim() || updateCommentMutation.isPending}
                              style={[styles.editSaveButton, { backgroundColor: colors.tint }]}
                            >
                              {updateCommentMutation.isPending ? (
                                <ActivityIndicator size="small" color="#fff" />
                              ) : (
                                <Text style={styles.editSaveText}>Save</Text>
                              )}
                            </TouchableOpacity>
                          </View>
                        </View>
                      ) : (
                        <>
                          <Text style={[styles.commentContent, { color: colors.text }]}>
                            {comment.content}
                          </Text>

                          {/* Comment actions */}
                          <View style={styles.commentActions}>
                            <TouchableOpacity
                              onPress={() => handleStartReply(comment.id, comment.userEffectiveDisplayName, comment.visibleToOwner || comment.isFromOwner)}
                              style={styles.commentActionButton}
                            >
                              <Text style={[styles.commentActionText, { color: colors.tint }]}>Reply</Text>
                            </TouchableOpacity>
                            {comment.isOwnComment && (
                              <>
                                <Text style={[styles.commentActionDot, { color: colors.text + '30' }]}>·</Text>
                                <TouchableOpacity
                                  onPress={() => handleStartEdit(comment.id, comment.content)}
                                  style={styles.commentActionButton}
                                >
                                  <Text style={[styles.commentActionText, { color: colors.tint }]}>Edit</Text>
                                </TouchableOpacity>
                                <Text style={[styles.commentActionDot, { color: colors.text + '30' }]}>·</Text>
                                <TouchableOpacity
                                  onPress={() => handleDeleteComment(comment.id)}
                                  style={styles.commentActionButton}
                                >
                                  <Text style={[styles.commentActionText, { color: '#ef4444' }]}>Delete</Text>
                                </TouchableOpacity>
                              </>
                            )}
                          </View>

                          {/* Nested replies */}
                          {comment.replies && comment.replies.length > 0 && (
                            <View style={[styles.repliesContainer, { borderLeftColor: colors.text + '15' }]}>
                              {comment.replies.map((reply: typeof comment & { replyToDisplayName?: string | null }) => (
                                <View key={reply.id} style={styles.replyItem}>
                                  <View style={styles.replyHeader}>
                                    {reply.userEffectiveAvatarUrl ? (
                                      <Image
                                        source={{ uri: reply.userEffectiveAvatarUrl }}
                                        style={styles.replyAvatar}
                                      />
                                    ) : (
                                      <View style={[styles.replyAvatarPlaceholder, { backgroundColor: colors.tint + '20' }]}>
                                        <FontAwesome name="user" size={10} color={colors.tint} />
                                      </View>
                                    )}
                                    <View style={styles.replyMeta}>
                                      <View style={styles.replyAuthorRow}>
                                        <Text style={styles.replyAuthor}>{reply.userEffectiveDisplayName}</Text>
                                        {reply.visibleToOwner && (
                                          <FontAwesome name="check-circle" size={10} color="#22c55e" style={{ marginLeft: 3 }} />
                                        )}
                                        {reply.replyToDisplayName && (
                                          <Text style={[styles.replyToLabel, { color: colors.tint + '80' }]}>
                                            {' '}@{reply.replyToDisplayName}
                                          </Text>
                                        )}
                                      </View>
                                      <View style={styles.replyTimeRow}>
                                        <Text style={[styles.replyTime, { color: colors.text + '50' }]}>
                                          {formatRelativeTime(reply.createdAt)}
                                        </Text>
                                        {reply.isEdited && (
                                          <Text style={[styles.editedLabel, { color: colors.text + '40' }]}> · edited</Text>
                                        )}
                                      </View>
                                    </View>
                                  </View>

                                  {editingCommentId === reply.id ? (
                                    <View style={styles.editCommentContainer}>
                                      <TextInput
                                        style={[styles.editCommentInput, { color: colors.text, borderColor: colors.text + '20' }]}
                                        value={editCommentText}
                                        onChangeText={setEditCommentText}
                                        multiline
                                        autoFocus
                                      />
                                      <View style={styles.editCommentActions}>
                                        <TouchableOpacity onPress={handleCancelEdit} style={styles.editCancelButton}>
                                          <Text style={[styles.editCancelText, { color: colors.text + '60' }]}>Cancel</Text>
                                        </TouchableOpacity>
                                        <TouchableOpacity
                                          onPress={handleSaveEdit}
                                          disabled={!editCommentText.trim() || updateCommentMutation.isPending}
                                          style={[styles.editSaveButton, { backgroundColor: colors.tint }]}
                                        >
                                          {updateCommentMutation.isPending ? (
                                            <ActivityIndicator size="small" color="#fff" />
                                          ) : (
                                            <Text style={styles.editSaveText}>Save</Text>
                                          )}
                                        </TouchableOpacity>
                                      </View>
                                    </View>
                                  ) : (
                                    <>
                                      <Text style={[styles.replyContent, { color: colors.text }]}>
                                        {reply.content}
                                      </Text>

                                      {/* Reply actions */}
                                      <View style={styles.commentActions}>
                                        <TouchableOpacity
                                          onPress={() => handleStartReply(reply.id, reply.userEffectiveDisplayName, reply.visibleToOwner)}
                                          style={styles.commentActionButton}
                                        >
                                          <Text style={[styles.commentActionText, { color: colors.tint }]}>Reply</Text>
                                        </TouchableOpacity>
                                        {reply.isOwnComment && (
                                          <>
                                            <Text style={[styles.commentActionDot, { color: colors.text + '30' }]}>·</Text>
                                            <TouchableOpacity
                                              onPress={() => handleStartEdit(reply.id, reply.content)}
                                              style={styles.commentActionButton}
                                            >
                                              <Text style={[styles.commentActionText, { color: colors.tint }]}>Edit</Text>
                                            </TouchableOpacity>
                                            <Text style={[styles.commentActionDot, { color: colors.text + '30' }]}>·</Text>
                                            <TouchableOpacity
                                              onPress={() => handleDeleteComment(reply.id)}
                                              style={styles.commentActionButton}
                                            >
                                              <Text style={[styles.commentActionText, { color: '#ef4444' }]}>Delete</Text>
                                            </TouchableOpacity>
                                          </>
                                        )}
                                      </View>
                                    </>
                                  )}
                                </View>
                              ))}
                            </View>
                          )}
                        </>
                      )}
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={[styles.noComments, { color: colors.text + '50' }]}>
                  No comments yet. Be the first to comment!
                </Text>
              )}
            </View>
          )}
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
    paddingBottom: 32,
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  errorText: {
    fontSize: 14,
    opacity: 0.6,
    textAlign: 'center',
    marginBottom: 24,
  },
  backButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  backButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  itemImage: {
    width: '100%',
    height: 300,
  },
  details: {
    padding: 16,
  },
  itemName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  price: {
    fontSize: 22,
    fontWeight: '600',
    marginBottom: 12,
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  statusText: {
    fontSize: 13,
    fontWeight: '500',
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    opacity: 0.5,
    marginBottom: 8,
  },
  description: {
    fontSize: 15,
    lineHeight: 22,
    opacity: 0.8,
  },
  specRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  specLabel: {
    fontSize: 14,
    opacity: 0.6,
    width: 60,
  },
  specValue: {
    fontSize: 14,
    fontWeight: '500',
  },
  colorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorSwatch: {
    width: 16,
    height: 16,
    borderRadius: 4,
    marginRight: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  wishlistLink: {
    padding: 12,
    borderRadius: 8,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  wishlistName: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 2,
  },
  wishlistOwner: {
    fontSize: 13,
    opacity: 0.6,
  },
  linkButtons: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
    marginBottom: 16,
  },
  linkButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
  },
  linkButtonPrimary: {
    flex: 1,
  },
  linkButtonSecondary: {
    paddingHorizontal: 16,
    borderWidth: 1,
  },
  linkButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  actionSection: {
    marginTop: 8,
    gap: 12,
  },
  dibButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 16,
    borderRadius: 12,
  },
  dibButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  purchasedButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  purchasedButtonActive: {
    backgroundColor: '#22c55e' + '10',
    borderColor: '#22c55e',
  },
  purchasedButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  undibButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
  },
  undibButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  // Group Dib styles
  groupDibSection: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  groupDibCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  groupDibHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  groupDibIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  groupDibInfo: {
    flex: 1,
  },
  groupDibTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  groupDibSubtitle: {
    fontSize: 13,
    marginTop: 2,
  },
  groupDibDescription: {
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 16,
  },
  groupDibPriceInfo: {
    backgroundColor: 'rgba(0,0,0,0.03)',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  groupDibPriceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  groupDibPriceLabel: {
    fontSize: 14,
  },
  groupDibPriceValue: {
    fontSize: 15,
    fontWeight: '600',
  },
  startGroupDibButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
  },
  startGroupDibText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  joinGroupDibButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
  },
  joinGroupDibText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  leaveGroupDibButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
    borderWidth: 1,
  },
  leaveGroupDibText: {
    fontSize: 15,
    fontWeight: '600',
  },
  groupDibActions: {
    flexDirection: 'row',
    gap: 10,
  },
  viewGroupDibButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 10,
  },
  viewGroupDibText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  // Reactions styles
  reactionsSection: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  reactionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 8,
  },
  reactionsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  reactionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    gap: 4,
  },
  reactionChipActive: {
    backgroundColor: 'rgba(0,122,255,0.1)',
  },
  reactionCount: {
    fontSize: 13,
    fontWeight: '500',
  },
  addReactionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderStyle: 'dashed',
    gap: 6,
  },
  addReactionText: {
    fontSize: 13,
  },
  emojiPicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 8,
    borderRadius: 12,
    borderWidth: 1,
    marginTop: 8,
    width: '100%',
    gap: 4,
  },
  emojiOption: {
    padding: 8,
    borderRadius: 8,
  },
  // Comments styles
  commentsSection: {
    marginTop: 24,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  commentsHint: {
    fontSize: 13,
    marginBottom: 16,
  },
  commentInputContainer: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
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
    marginTop: 8,
  },
  visibilityToggleContainer: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 2,
  },
  visibilityOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  visibilityOptionActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 1,
  },
  visibilityOptionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  sendButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentsLoading: {
    marginVertical: 20,
  },
  commentsList: {
    gap: 12,
  },
  commentItem: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  commentAvatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  commentAvatarPlaceholder: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentMeta: {
    flex: 1,
    marginLeft: 8,
  },
  commentAuthor: {
    fontSize: 13,
    fontWeight: '600',
  },
  commentTime: {
    fontSize: 11,
  },
  hiddenBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  deleteCommentButton: {
    padding: 4,
  },
  commentContent: {
    fontSize: 14,
    lineHeight: 20,
  },
  noComments: {
    textAlign: 'center',
    fontSize: 14,
    paddingVertical: 20,
  },
  // Reply indicator styles
  replyIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    marginBottom: 12,
  },
  replyIndicatorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  replyIndicatorText: {
    fontSize: 13,
  },
  cancelReplyButton: {
    padding: 4,
  },
  // Comment author row
  commentAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  commentTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editedLabel: {
    fontSize: 11,
  },
  // Comment actions
  commentActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  commentActionButton: {
    paddingVertical: 2,
    paddingHorizontal: 2,
  },
  commentActionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  commentActionDot: {
    fontSize: 12,
    marginHorizontal: 4,
  },
  // Edit comment styles
  editCommentContainer: {
    marginTop: 8,
  },
  editCommentInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    fontSize: 14,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  editCommentActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
    marginTop: 8,
  },
  editCancelButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  editCancelText: {
    fontSize: 14,
  },
  editSaveButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  editSaveText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  // Replies container styles
  repliesContainer: {
    marginTop: 12,
    marginLeft: 16,
    paddingLeft: 12,
    borderLeftWidth: 2,
  },
  replyItem: {
    marginBottom: 12,
  },
  replyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  replyAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
  },
  replyAvatarPlaceholder: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replyMeta: {
    flex: 1,
    marginLeft: 8,
  },
  replyAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  replyAuthor: {
    fontSize: 12,
    fontWeight: '600',
  },
  replyToLabel: {
    fontSize: 12,
  },
  replyTimeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  replyTime: {
    fontSize: 10,
  },
  replyContent: {
    fontSize: 13,
    lineHeight: 18,
    marginLeft: 32,
  },
});
