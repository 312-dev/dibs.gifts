'use client';

import { useState, useCallback, useMemo, useEffect } from 'react';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';

export const COMMENTS_PER_PAGE = 3;

export interface ReplyTarget {
  commentId: string;
  userName: string;
  isVisible: boolean; // If replying to visible comment, force reply visible
}

export interface CommentData {
  id: string;
  content: string;
  createdAt: Date;
  visibleToOwner: boolean;
  isEdited: boolean;
  isOwnComment: boolean;
  isFromOwner: boolean;
  userEffectiveDisplayName: string;
  userEffectiveAvatarUrl: string | null;
  replies: CommentData[];
  replyToDisplayName?: string | null;
}

export interface CommentPreview {
  count: number;
  latestComment: {
    id: string;
    content: string;
    createdAt: Date;
    userEffectiveDisplayName: string;
    userEffectiveAvatarUrl: string | null;
    visibleToOwner: boolean;
  } | null;
}

export interface UseItemCommentsOptions {
  itemIds: string[];
  groupId: string | undefined;
  wishlistOwnerId?: string;
  enabled?: boolean;
  /** Item ID to auto-expand comments for (from URL param) */
  initialExpandedItemId?: string;
  /** Comment ID to highlight (from URL param) */
  highlightedCommentId?: string;
  /** Callback when highlight should be cleared */
  onClearHighlight?: () => void;
}

export interface UseItemCommentsReturn {
  // Query data
  commentPreviews: Record<string, CommentPreview> | undefined;
  unreadCounts: Record<string, number> | undefined;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  getCommentsForItem: (itemId: string) => any[];

  // Expansion state
  expandedComments: Record<string, boolean>;
  toggleExpandComments: (itemId: string) => void;
  currentExpandedItemId: string;

  // Input state per item
  getInputText: (itemId: string) => string;
  setInputText: (itemId: string, text: string) => void;
  getShareWithOwner: (itemId: string) => boolean;
  setShareWithOwner: (itemId: string, share: boolean) => void;

  // Reply state
  getReplyTarget: (itemId: string) => ReplyTarget | null;
  startReply: (itemId: string, commentId: string, userName: string, isVisible: boolean) => void;
  cancelReply: (itemId: string) => void;

  // Edit state
  editingCommentId: string | null;
  editCommentText: string;
  startEditComment: (commentId: string, text: string) => void;
  saveEditComment: (itemId: string) => Promise<void>;
  cancelEditComment: () => void;
  setEditCommentText: (text: string) => void;

  // Actions
  submitComment: (itemId: string) => Promise<void>;
  deleteComment: (commentId: string, itemId: string) => Promise<void>;

  // Pagination
  getDisplayLimit: (itemId: string) => number;
  loadMoreComments: (itemId: string) => void;

  // UI feedback
  shakeCommentInput: string | null;
  hasDraftComment: boolean;

  // Loading states
  isSubmitting: boolean;
  isDeleting: boolean;
  isUpdating: boolean;

  // Refetch functions
  refetchCommentPreviews: () => void;
  refetchUnreadCounts: () => void;
  refetchInlineComments: () => void;
}

export function useItemComments({
  itemIds,
  groupId,
  wishlistOwnerId,
  enabled = true,
  initialExpandedItemId,
  highlightedCommentId,
  onClearHighlight,
}: UseItemCommentsOptions): UseItemCommentsReturn {
  const utils = trpc.useUtils();

  // Local state
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [inlineCommentInputs, setInlineCommentInputs] = useState<Record<string, string>>({});
  const [inlineShareWithOwner, setInlineShareWithOwner] = useState<Record<string, boolean>>({});
  const [commentsDisplayLimit, setCommentsDisplayLimit] = useState<Record<string, number>>({});
  const [shakeCommentInput, setShakeCommentInput] = useState<string | null>(null);
  const [inlineReplyingTo, setInlineReplyingTo] = useState<Record<string, ReplyTarget | null>>({});
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [inlineCommentsCache, setInlineCommentsCache] = useState<Record<string, any[]>>({});
  // Track if we've handled the initial expansion
  const [hasHandledInitialExpansion, setHasHandledInitialExpansion] = useState(false);

  // Computed: currently expanded item
  const expandedItemIds = Object.entries(expandedComments)
    .filter(([, isExpanded]) => isExpanded)
    .map(([id]) => id);
  const currentExpandedItemId = expandedItemIds[0] || '';

  // Queries
  const { data: commentPreviews, refetch: refetchCommentPreviews } =
    trpc.comment.getPreviewsForItems.useQuery(
      {
        itemIds,
        groupId: groupId || '',
      },
      {
        enabled: enabled && itemIds.length > 0 && !!groupId,
        refetchInterval: 30000,
      }
    );

  const { data: unreadCounts, refetch: refetchUnreadCounts } =
    trpc.comment.getUnreadCounts.useQuery(
      {
        itemIds,
        groupId: groupId || '',
        wishlistOwnerId,
      },
      {
        enabled: enabled && itemIds.length > 0 && !!groupId && wishlistOwnerId !== undefined,
        refetchInterval: 15000,
      }
    );

  const { data: inlineCommentsData, refetch: refetchInlineComments } =
    trpc.comment.listByItem.useQuery(
      {
        itemId: currentExpandedItemId,
        groupId: groupId || '',
      },
      {
        enabled: enabled && !!currentExpandedItemId && !!groupId,
        refetchInterval: 10000,
      }
    );

  // Cache comments when they are fetched
  useEffect(() => {
    if (currentExpandedItemId && inlineCommentsData?.comments) {
      setInlineCommentsCache((prev) => ({
        ...prev,
        [currentExpandedItemId]: inlineCommentsData.comments,
      }));
    }
  }, [currentExpandedItemId, inlineCommentsData?.comments]);

  // Mutations
  const invalidateCommentQueries = useCallback(() => {
    utils.comment.getPreviewsForItems.invalidate();
    utils.comment.getUnreadCounts.invalidate();
    utils.comment.listByItem.invalidate();
  }, [utils]);

  const createCommentMutation = trpc.comment.create.useMutation({
    onSuccess: invalidateCommentQueries,
  });

  const updateCommentMutation = trpc.comment.update.useMutation({
    onSuccess: invalidateCommentQueries,
  });

  const deleteCommentMutation = trpc.comment.delete.useMutation({
    onSuccess: invalidateCommentQueries,
  });

  const markAsReadMutation = trpc.comment.markAsRead.useMutation({
    onSuccess: invalidateCommentQueries,
  });

  // Handle initial expansion from URL params (e.g., from notification click)
  useEffect(() => {
    if (
      !hasHandledInitialExpansion &&
      initialExpandedItemId &&
      itemIds.includes(initialExpandedItemId) &&
      groupId
    ) {
      // Expand the comments section for this item
      setExpandedComments({ [initialExpandedItemId]: true });
      setCommentsDisplayLimit((limits) => ({
        ...limits,
        [initialExpandedItemId]: COMMENTS_PER_PAGE,
      }));
      setHasHandledInitialExpansion(true);

      // Mark as read after short delay
      setTimeout(() => {
        markAsReadMutation.mutate({ itemId: initialExpandedItemId, groupId });
      }, 500);
    }
  }, [hasHandledInitialExpansion, initialExpandedItemId, itemIds, groupId, markAsReadMutation]);

  // Handlers
  const toggleExpandComments = useCallback((itemId: string) => {
    const isCurrentlyExpanded = expandedComments[itemId];

    if (isCurrentlyExpanded) {
      // Collapsing - clear this item
      setExpandedComments((prev) => ({ ...prev, [itemId]: false }));
      setInlineReplyingTo((prev) => ({ ...prev, [itemId]: null }));
    } else {
      // Expanding - collapse others and set display limit
      setExpandedComments({ [itemId]: true });
      setCommentsDisplayLimit((limits) => ({
        ...limits,
        [itemId]: COMMENTS_PER_PAGE,
      }));

      // Mark as read after short delay
      if (groupId) {
        setTimeout(() => {
          markAsReadMutation.mutate({ itemId, groupId });
        }, 500);
      }
    }
  }, [expandedComments, groupId, markAsReadMutation]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const getCommentsForItem = useCallback((itemId: string): any[] => {
    return inlineCommentsCache[itemId] ||
      (currentExpandedItemId === itemId ? inlineCommentsData?.comments : null) || [];
  }, [inlineCommentsCache, currentExpandedItemId, inlineCommentsData?.comments]);

  const getInputText = useCallback((itemId: string) => {
    return inlineCommentInputs[itemId] || '';
  }, [inlineCommentInputs]);

  const setInputText = useCallback((itemId: string, text: string) => {
    setInlineCommentInputs((prev) => ({ ...prev, [itemId]: text }));
  }, []);

  const getShareWithOwner = useCallback((itemId: string) => {
    return inlineShareWithOwner[itemId] || false;
  }, [inlineShareWithOwner]);

  const setShareWithOwner = useCallback((itemId: string, share: boolean) => {
    setInlineShareWithOwner((prev) => ({ ...prev, [itemId]: share }));
  }, []);

  const getReplyTarget = useCallback((itemId: string) => {
    return inlineReplyingTo[itemId] || null;
  }, [inlineReplyingTo]);

  const startReply = useCallback((
    itemId: string,
    commentId: string,
    userName: string,
    isVisible: boolean
  ) => {
    setInlineReplyingTo((prev) => ({
      ...prev,
      [itemId]: { commentId, userName, isVisible },
    }));
    // Auto-force public if replying to visible comment
    if (isVisible) {
      setInlineShareWithOwner((prev) => ({ ...prev, [itemId]: true }));
    }
  }, []);

  const cancelReply = useCallback((itemId: string) => {
    setInlineReplyingTo((prev) => ({ ...prev, [itemId]: null }));
    setInlineShareWithOwner((prev) => ({ ...prev, [itemId]: false }));
  }, []);

  const startEditComment = useCallback((commentId: string, text: string) => {
    setEditingCommentId(commentId);
    setEditCommentText(text);
  }, []);

  const cancelEditComment = useCallback(() => {
    setEditingCommentId(null);
    setEditCommentText('');
  }, []);

  const saveEditComment = useCallback(async (itemId: string) => {
    if (!editingCommentId || !editCommentText.trim()) return;

    try {
      await updateCommentMutation.mutateAsync({
        id: editingCommentId,
        content: editCommentText
      });

      // Update cache
      setInlineCommentsCache((prev) => {
        const updated = { ...prev };
        if (updated[itemId]) {
          updated[itemId] = updated[itemId].map((c) =>
            c.id === editingCommentId
              ? { ...c, content: editCommentText, isEdited: true }
              : c
          );
        }
        return updated;
      });

      setEditingCommentId(null);
      setEditCommentText('');
      notifications.success('Comment updated');
    } catch (error) {
      notifications.error('Failed to update comment', error);
    }
  }, [editingCommentId, editCommentText, updateCommentMutation]);

  const submitComment = useCallback(async (itemId: string) => {
    const text = inlineCommentInputs[itemId]?.trim();
    if (!text || !groupId) {
      // Shake the input if empty
      if (!text) {
        setShakeCommentInput(itemId);
        setTimeout(() => setShakeCommentInput(null), 500);
      }
      return;
    }

    const replyTo = inlineReplyingTo[itemId];
    const shouldBeVisible = replyTo?.isVisible || inlineShareWithOwner[itemId] || false;

    try {
      await createCommentMutation.mutateAsync({
        itemId,
        groupId,
        content: text,
        visibleToOwner: shouldBeVisible,
        parentCommentId: replyTo?.commentId,
      });

      // Clear the input and reply state
      setInlineCommentInputs((prev) => ({ ...prev, [itemId]: '' }));
      setInlineShareWithOwner((prev) => ({ ...prev, [itemId]: false }));
      setInlineReplyingTo((prev) => ({ ...prev, [itemId]: null }));

      // Refetch to get updated comments
      refetchInlineComments();
      refetchCommentPreviews();
    } catch (error) {
      notifications.error('Failed to add comment', error);
    }
  }, [
    inlineCommentInputs,
    groupId,
    inlineReplyingTo,
    inlineShareWithOwner,
    createCommentMutation,
    refetchInlineComments,
    refetchCommentPreviews,
  ]);

  const deleteComment = useCallback(async (commentId: string, itemId: string) => {
    try {
      await deleteCommentMutation.mutateAsync({ id: commentId });

      // Update cache
      setInlineCommentsCache((prev) => {
        const updated = { ...prev };
        if (updated[itemId]) {
          updated[itemId] = updated[itemId].filter((c) => c.id !== commentId);
        }
        return updated;
      });

      refetchInlineComments();
      notifications.success('Comment deleted');
    } catch (error) {
      notifications.error('Failed to delete comment', error);
    }
  }, [deleteCommentMutation, refetchInlineComments]);

  const getDisplayLimit = useCallback((itemId: string) => {
    return commentsDisplayLimit[itemId] || COMMENTS_PER_PAGE;
  }, [commentsDisplayLimit]);

  const loadMoreComments = useCallback((itemId: string) => {
    setCommentsDisplayLimit((limits) => ({
      ...limits,
      [itemId]: (limits[itemId] || COMMENTS_PER_PAGE) + COMMENTS_PER_PAGE,
    }));
  }, []);

  // Check if there's any draft comment (for drag-drop blocking)
  const hasDraftComment = useMemo(() => {
    return Object.values(inlineCommentInputs).some((text) => text.trim().length > 0) ||
      editingCommentId !== null;
  }, [inlineCommentInputs, editingCommentId]);

  return {
    // Query data
    commentPreviews,
    unreadCounts,
    getCommentsForItem,

    // Expansion state
    expandedComments,
    toggleExpandComments,
    currentExpandedItemId,

    // Input state
    getInputText,
    setInputText,
    getShareWithOwner,
    setShareWithOwner,

    // Reply state
    getReplyTarget,
    startReply,
    cancelReply,

    // Edit state
    editingCommentId,
    editCommentText,
    startEditComment,
    saveEditComment,
    cancelEditComment,
    setEditCommentText,

    // Actions
    submitComment,
    deleteComment,

    // Pagination
    getDisplayLimit,
    loadMoreComments,

    // UI feedback
    shakeCommentInput,
    hasDraftComment,

    // Loading states
    isSubmitting: createCommentMutation.isPending,
    isDeleting: deleteCommentMutation.isPending,
    isUpdating: updateCommentMutation.isPending,

    // Refetch functions
    refetchCommentPreviews,
    refetchUnreadCounts,
    refetchInlineComments,
  };
}
