'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { EventNameInput } from '@/shared/components/EventNameInput';
import { SpendingRatioBar } from '@/shared/components/SpendingRatioBar';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import { WishlistRow } from '@/shared/components/WishlistRow';
import { WishlistItemCard, type WishlistItemData } from '@/shared/components/wishlist/WishlistItemCard';
import {
  StartGroupDibDialog,
  JoinGroupDibDialog,
  LeaveGroupDibDialog,
  GroupDibSettingsDialog,
} from '@/shared/components/GroupDibDialog';
import { DynamicCanvasConfettiEffect } from '@/shared/components/DynamicConfetti';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Textarea,
  Label,
  Avatar,
  AvatarStack,
  Empty,
  Skeleton,
  Modal,
  Checkbox,
  Badge,
  Select,
  Stack,
  Group,
  Text,
  ColorPicker,
  Switch,
  Tooltip,
} from '@/shared/ui';
import { ConfettiStyle, CONFETTI_OPTIONS, ConfettiStyleType } from '@/shared/types/confetti';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useParams } from 'next/navigation';
import { useState, useMemo, useRef, useCallback, useEffect } from 'react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import { dateToInputValue, inputValueToDate, formatRelativeTime } from '@/shared/lib/date-utils';
import { handleCommentEnter } from '@/lib/utils/formKeyHandler';
import { useConfirmModal } from '@/shared/hooks/useConfirmModal';
import {
  ListChecks,
  UserPlus,
  UserMinus,
  Gift,
  List,
  CheckCircle2,
  Sparkles,
  Settings,
  Trash2,
  ArrowLeft,
  CalendarX2,
  Plus,
  RefreshCw,
  X,
  Image as ImageIcon,
  Share2,
  Copy,
  Check,
  Link as LinkIcon,
  Users,
  MapPin,
  Calendar,
  Lightbulb,
  MessageCircle,
  ThumbsUp,
  Heart,
  PartyPopper,
  MessageCircleQuestion,
  Smile,
  UserCheck,
} from 'lucide-react';
import { NotFound } from '@/shared/components/NotFound';
import { PagePinButton } from '@/shared/components/PagePinButton';
import { getPossessive } from '@/lib/utils/wishlist-name';
import { useTrackPageVisit } from '@/lib/hooks/useRecentPages';

export default function EventDetailPage() {
  const params = useParams();
  const eventId = params.id as string;

  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const { data: event, isLoading: eventLoading } = trpc.event.getById.useQuery({
    id: eventId,
    includeGroupMembers: true,
  });
  const { data: wishlists, isLoading: wishlistsLoading, refetch: refetchWishlists } = trpc.wishlist.listByEvent.useQuery({
    eventId,
  });
  const { data: myMemberships } = trpc.group.list.useQuery();
  const utils = trpc.useUtils();

  // Fetch spending data for the spending ratio bar
  const { data: spendingData } = trpc.spend.getCurrentUserEventSpending.useQuery(
    { eventId },
    { enabled: !!event }
  );

  const updateEvent = trpc.event.update.useMutation();
  const deleteEvent = trpc.event.delete.useMutation();
  const addUserWishlist = trpc.event.addUserWishlist.useMutation();
  const removeUserWishlist = trpc.event.removeUserWishlist.useMutation();

  // Item mutations for single shared lists
  const createItem = trpc.item.create.useMutation({
    onSuccess: () => {
      refetchItems();
      notifications.success('Item added!');
    },
    onError: (error) => {
      notifications.error('Failed to add item', error);
    },
  });
  const updateItem = trpc.item.update.useMutation({
    onSuccess: () => {
      refetchItems();
      notifications.success('Item updated!');
    },
    onError: (error) => {
      notifications.error('Failed to update item', error);
    },
  });
  const deleteItem = trpc.item.delete.useMutation({
    onSuccess: () => {
      refetchItems();
      notifications.success('Item deleted');
    },
    onError: (error) => {
      notifications.error('Failed to delete item', error);
    },
  });
  const uploadItemImage = trpc.item.uploadItemImage.useMutation();

  // Wishlist settings mutations for single shared lists
  const updateWishlistSettings = trpc.wishlist.updateSettings.useMutation();
  const updateShippingAddress = trpc.wishlist.updateShippingAddress.useMutation({
    onSuccess: () => {
      utils.wishlist.getById.invalidate({ id: sharedWishlistId! });
      notifications.success('Shipping address updated');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });
  const updateGiftPreferences = trpc.wishlist.updateGiftPreferences.useMutation({
    onSuccess: () => {
      utils.wishlist.getById.invalidate({ id: sharedWishlistId! });
      notifications.success('Gift preferences updated');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });
  const renameWishlist = trpc.wishlist.rename.useMutation({
    onSuccess: () => {
      utils.event.getById.invalidate({ id: eventId });
      notifications.success('List renamed');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });

  // Collaborator mutations for single shared lists (group member selection)
  const addEventCollaborator = trpc.wishlistCollaborator.addEventCollaborator.useMutation({
    onSuccess: () => {
      utils.event.getById.invalidate({ id: eventId });
      notifications.success('Collaborator added!');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });
  const removeEventCollaborator = trpc.wishlistCollaborator.removeEventCollaborator.useMutation({
    onSuccess: () => {
      utils.event.getById.invalidate({ id: eventId });
      notifications.success('Collaborator removed');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });

  // Comment/Reaction invalidation helpers
  const invalidateCommentQueries = useCallback(() => {
    utils.comment.getPreviewsForItems.invalidate();
    utils.comment.getUnreadCounts.invalidate();
  }, [utils]);

  // Comment mutations
  const createComment = trpc.comment.create.useMutation({
    onSuccess: () => {
      invalidateCommentQueries();
    },
  });
  const updateComment = trpc.comment.update.useMutation({
    onSuccess: invalidateCommentQueries,
  });
  const deleteComment = trpc.comment.delete.useMutation({
    onSuccess: invalidateCommentQueries,
  });
  const markCommentsAsRead = trpc.comment.markAsRead.useMutation({
    onSuccess: invalidateCommentQueries,
  });

  // Reaction mutations
  const toggleReaction = trpc.reaction.toggle.useMutation({
    onSuccess: () => utils.reaction.getSummariesForItems.invalidate(),
  });

  // Check if this is a single shared list event
  const isSingleSharedList = event?.listMode === 'SINGLE_SHARED_LIST';
  const sharedWishlistId = event?.sharedWishlistId;

  // Fetch items for single shared list events
  const { data: sharedListItems, isLoading: itemsLoading, refetch: refetchItems } = trpc.item.listByWishlist.useQuery(
    { wishlistId: sharedWishlistId! },
    { enabled: isSingleSharedList && !!sharedWishlistId }
  );

  // Fetch wishlist details for settings (description, settings, etc.)
  const { data: sharedWishlist } = trpc.wishlist.getById.useQuery(
    { id: sharedWishlistId! },
    { enabled: isSingleSharedList && !!sharedWishlistId }
  );

  // Get item IDs for fetching comment previews and reaction summaries
  const sharedListItemIds = useMemo(() => sharedListItems?.map((item: any) => item.id) || [], [sharedListItems]);

  // Get groupId from event
  const groupId = event?.group?.id;

  // Comment/Reaction state for shared event lists - must be declared before queries that use them
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [inlineCommentInputs, setInlineCommentInputs] = useState<Record<string, string>>({});
  const [inlineShareWithOwner, setInlineShareWithOwner] = useState<Record<string, boolean>>({});
  const [commentsDisplayLimit, setCommentsDisplayLimit] = useState<Record<string, number>>({});
  const [shakeCommentInput, setShakeCommentInput] = useState<string | null>(null);
  const [inlineReplyingTo, setInlineReplyingTo] = useState<Record<string, { commentId: string; userName: string; isVisible: boolean } | null>>({});
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState('');
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [inlineCommentsCache, setInlineCommentsCache] = useState<Record<string, any[]>>({});
  const COMMENTS_PER_PAGE = 3;

  // Query for expanded comments - track which items are expanded
  const expandedItemIds = Object.entries(expandedComments)
    .filter(([, isExpanded]) => isExpanded)
    .map(([id]) => id);
  const currentExpandedItemId = expandedItemIds[0] || '';

  // Query comments for expanded inline view
  const { data: inlineCommentsData, refetch: refetchInlineComments } = trpc.comment.listByItem.useQuery(
    {
      itemId: currentExpandedItemId,
      groupId: groupId || '',
    },
    {
      enabled: isSingleSharedList && !!currentExpandedItemId && !!groupId,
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

  // Query comment previews for all items (in group context)
  const { data: commentPreviews, refetch: refetchCommentPreviews } = trpc.comment.getPreviewsForItems.useQuery(
    {
      itemIds: sharedListItemIds,
      groupId: groupId || '',
    },
    {
      enabled: isSingleSharedList && sharedListItemIds.length > 0 && !!groupId,
      refetchInterval: 30000,
    }
  );

  // Query reaction summaries for all items
  const { data: reactionSummaries, refetch: refetchReactionSummaries } = trpc.reaction.getSummariesForItems.useQuery(
    {
      itemIds: sharedListItemIds,
      groupId: groupId || '',
    },
    {
      enabled: isSingleSharedList && sharedListItemIds.length > 0 && !!groupId,
      refetchInterval: 30000,
    }
  );

  // Query unread comment counts for all items
  const { data: unreadCounts, refetch: refetchUnreadCounts } = trpc.comment.getUnreadCounts.useQuery(
    {
      itemIds: sharedListItemIds,
      groupId: groupId || '',
    },
    {
      enabled: isSingleSharedList && sharedListItemIds.length > 0 && !!groupId,
      refetchInterval: 30000,
    }
  );

  // Dib mutations for inline items
  const callDibs = trpc.dib.callDibs.useMutation({
    onSuccess: () => {
      refetchItems();
      refetchWishlists();
      notifications.success('Got it! This item is now dibbed.');
    },
    onError: (error) => {
      notifications.error('Failed to dib item', error);
    },
  });

  const undoDibs = trpc.dib.undoDibs.useMutation({
    onSuccess: () => {
      refetchItems();
      refetchWishlists();
      notifications.success('Dibs removed.');
    },
    onError: (error) => {
      notifications.error('Failed to remove dibs', error);
    },
  });

  // Group dib dialog state
  const [selectedGroupDibItem, setSelectedGroupDibItem] = useState<WishlistItemData | null>(null);
  const [showStartGroupDibDialog, setShowStartGroupDibDialog] = useState(false);
  const [showJoinGroupDibDialog, setShowJoinGroupDibDialog] = useState(false);
  const [showLeaveGroupDibDialog, setShowLeaveGroupDibDialog] = useState(false);
  const [showGroupDibSettingsDialog, setShowGroupDibSettingsDialog] = useState(false);

  // Group member count for group dib dialogs (use event collaborators or group members)
  const groupMemberCount = event?.members?.length || event?.collaborators?.length || 2;

  // Fetch group dib details for settings dialog
  const { data: groupDibDetails } = trpc.dib.getGroupDibDetails.useQuery(
    { itemId: selectedGroupDibItem?.id || '' },
    { enabled: !!selectedGroupDibItem && showGroupDibSettingsDialog }
  );

  // Helper: Get user's share amount for an item
  const getUserShareAmount = (item: WishlistItemData): number | null => {
    const initiatorDib = item.dibs.find((dib) => dib.type === 'GROUP_INITIATOR');
    if (!initiatorDib?.targetParticipants || !item.price) return null;
    return Number(item.price) / initiatorDib.targetParticipants;
  };

  // Helper: Check if user is initiator of group dib
  const isUserGroupDibInitiator = (item: WishlistItemData): boolean => {
    return item.dibs.some(
      (dib) => dib.type === 'GROUP_INITIATOR' && dib.user?.email === session?.user?.email
    );
  };

  // Group dib success handler
  const handleGroupDibSuccess = () => {
    refetchItems();
    refetchWishlists();
    setSelectedGroupDibItem(null);
  };

  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showManageWishlistsDialog, setShowManageWishlistsDialog] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editIcon, setEditIcon] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [editConfettiStyle, setEditConfettiStyle] = useState<ConfettiStyleType>(ConfettiStyle.CONFETTI_MULTI);
  const [showPreviewConfetti, setShowPreviewConfetti] = useState(false);
  const [previewConfettiKey, setPreviewConfettiKey] = useState(0);
  const [previewVariant, setPreviewVariant] = useState<'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves' | null>(null);
  const [previewButtonRect, setPreviewButtonRect] = useState<DOMRect | null>(null);
  const confettiTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const confettiHoverDelayRef = useRef<NodeJS.Timeout | null>(null);

  // Add Item dialog state for single shared lists
  const [showAddItemDialog, setShowAddItemDialog] = useState(false);
  const [newItem, setNewItem] = useState({
    name: '',
    notes: '',
    url: '',
    price: '',
    priority: 'MEDIUM' as 'LOW' | 'MEDIUM' | 'HIGH',
    quantity: '1',
    thumbnailUrl: '',
    size: '',
    color: '',
    colorHex: '',
  });
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [isDraggingNewItem, setIsDraggingNewItem] = useState(false);

  // Edit Item dialog state for single shared lists
  const [showEditItemDialog, setShowEditItemDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [editItemData, setEditItemData] = useState({
    name: '',
    notes: '',
    url: '',
    price: '',
    priority: 'MEDIUM' as 'LOW' | 'MEDIUM' | 'HIGH',
    quantity: '1',
    thumbnailUrl: '',
    size: '',
    color: '',
    colorHex: '',
  });
  const [isFetchingEditMetadata, setIsFetchingEditMetadata] = useState(false);
  const [isDraggingEditItem, setIsDraggingEditItem] = useState(false);

  // Delete Item confirmation state
  const [itemToDelete, setItemToDelete] = useState<any | null>(null);
  const [showDeleteItemDialog, setShowDeleteItemDialog] = useState(false);

  // List management state for single shared lists
  const [showCollaboratorsDialog, setShowCollaboratorsDialog] = useState(false);
  const [showShareDropdown, setShowShareDropdown] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  // Gift preferences state for shared event lists
  const [giftPreferencesForm, setGiftPreferencesForm] = useState('');

  // Shipping address state for shared event lists
  const [shippingAddressForm, setShippingAddressForm] = useState({
    name: '',
    street1: '',
    street2: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
  });

  const { ConfirmModalComponent, openConfirmModal } = useConfirmModal();

  // Check if current user is admin
  const currentMembership = event ? myMemberships?.find((m: any) => m.group.id === event.group.id) : null;
  const isAdmin = currentMembership?.role === 'ADMIN';

  // Track page visit with event name
  useTrackPageVisit(event?.name);

  // Compute stats
  const stats = useMemo(() => {
    if (!wishlists) return { totalWishlists: 0, totalWishes: 0, totalClaimed: 0 };
    const totalWishlists = wishlists.length;
    const totalWishes = wishlists.reduce((sum, w) => sum + (w.totalItems || 0), 0);
    const totalClaimed = wishlists.reduce((sum, w) => sum + (w.claimedItems || 0), 0);
    return { totalWishlists, totalWishes, totalClaimed };
  }, [wishlists]);

  // Sort wishlists with current user's wishlist first
  const sortedWishlists = useMemo(() => {
    if (!wishlists) return [];
    return [...wishlists].sort((a, b) => {
      const aIsCurrentUser = session?.user?.email === a.owner.email;
      const bIsCurrentUser = session?.user?.email === b.owner.email;
      if (aIsCurrentUser && !bIsCurrentUser) return -1;
      if (!aIsCurrentUser && bIsCurrentUser) return 1;
      // Secondary sort by display name
      const aName = a.ownerEffectiveDisplayName || a.owner.displayName || '';
      const bName = b.ownerEffectiveDisplayName || b.owner.displayName || '';
      return aName.localeCompare(bName);
    });
  }, [wishlists, session?.user?.email]);

  // Available reactions with icons
  const availableReactions = [
    { emoji: 'thumbs-up', icon: ThumbsUp, label: 'Like' },
    { emoji: 'heart', icon: Heart, label: 'Love' },
    { emoji: 'party', icon: PartyPopper, label: 'Celebrate' },
    { emoji: 'question', icon: MessageCircleQuestion, label: 'Question' },
  ];

  // Helper function to get icon component from emoji string
  const getReactionIcon = (emojiStr: string) => {
    const reaction = availableReactions.find((r) => r.emoji === emojiStr);
    return reaction ? reaction.icon : ThumbsUp;
  };

  // Helper to get unread count for an item
  const getUnreadCount = (itemId: string): number => {
    return unreadCounts?.[itemId] || 0;
  };

  // Helper to get relative time string
  const getRelativeTime = (date: Date | string): string => {
    return formatRelativeTime(new Date(date));
  };

  // Toggle inline comments expansion - only one item expanded at a time
  const handleToggleExpandComments = (itemId: string) => {
    const isCurrentlyExpanded = expandedComments[itemId];

    if (isCurrentlyExpanded) {
      // Collapsing - clear this item
      setExpandedComments((prev) => ({ ...prev, [itemId]: false }));
      setInlineReplyingTo((prev) => ({ ...prev, [itemId]: null }));
    } else {
      // Expanding - mark comments as read and collapse others
      setExpandedComments({ [itemId]: true });
      setCommentsDisplayLimit({});

      // Mark as read after short delay
      if (groupId) {
        setTimeout(() => {
          markCommentsAsRead.mutate({ itemId, groupId });
        }, 500);
      }
    }
  };

  // Handle loading more comments
  const handleLoadMoreComments = (itemId: string) => {
    setCommentsDisplayLimit((limits) => ({
      ...limits,
      [itemId]: (limits[itemId] || COMMENTS_PER_PAGE) + COMMENTS_PER_PAGE,
    }));
  };

  // Handle inline comment submission
  const handleInlineExpandedCommentSubmit = async (itemId: string) => {
    const text = inlineCommentInputs[itemId]?.trim();
    if (!text || !groupId) return;

    const replyTo = inlineReplyingTo[itemId];
    const shouldBeVisible = replyTo?.isVisible || inlineShareWithOwner[itemId] || false;

    try {
      await createComment.mutateAsync({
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

      // Refetch to get updated comments with replies
      refetchInlineComments();
      refetchCommentPreviews();
    } catch (error) {
      notifications.error('Failed to add comment', error);
    }
  };

  // Handle saving comment edit
  const handleSaveEditComment = async () => {
    if (!editingCommentId || !editCommentText.trim()) return;

    try {
      await updateComment.mutateAsync({ id: editingCommentId, content: editCommentText });
      setEditingCommentId(null);
      setEditCommentText('');
      refetchInlineComments();
      refetchCommentPreviews();
      notifications.success('Comment updated!');
    } catch (error) {
      notifications.error('Failed to update comment', error);
    }
  };

  // Toggle reaction: adds if no reaction, removes if same emoji, replaces if different emoji
  const handleToggleReaction = async (itemId: string, emoji: string) => {
    if (!groupId) return;

    try {
      await toggleReaction.mutateAsync({
        itemId,
        groupId,
        emoji,
      });
      refetchReactionSummaries();
    } catch (error) {
      notifications.error('Failed to update reaction', error);
    }
  };

  if (!session?.user) return null;

  const handleEditEvent = async () => {
    const startDateValue = inputValueToDate(editStartDate);
    const endDateValue = editEndDate ? inputValueToDate(editEndDate) : undefined;

    if (!event || !startDateValue) return;
    try {
      await updateEvent.mutateAsync({
        id: eventId,
        name: editName,
        description: editDescription || undefined,
        icon: editIcon || undefined,
        startDate: startDateValue,
        endDate: endDateValue,
        confettiStyle: editConfettiStyle,
      });
      setShowEditDialog(false);
      notifications.success('Event updated!');
      window.location.reload();
    } catch (error) {
      notifications.error('Failed to update event', error);
    }
  };

  const handleDeleteEvent = async () => {
    try {
      await deleteEvent.mutateAsync({ id: eventId });
      notifications.success('Event deleted');
      window.location.href = `/groups/${event?.group.id}`;
    } catch (error) {
      notifications.error('Failed to delete event', error);
    }
  };

  const openEditDialog = () => {
    if (event) {
      setEditName(event.name);
      setEditDescription(event.description || '');
      setEditIcon(event.icon || '🎁');
      // Parse dates - they're stored as UTC, keep them as-is
      setEditStartDate(dateToInputValue(event.startDate));
      setEditEndDate(event.endDate ? dateToInputValue(event.endDate) : '');
      setEditConfettiStyle((event as any).confettiStyle || ConfettiStyle.CONFETTI_MULTI);
      setShowEditDialog(true);
    }
  };

  const handleAddUserWishlist = async () => {
    if (!selectedUserId) return;
    try {
      await addUserWishlist.mutateAsync({
        eventId,
        userId: selectedUserId,
      });
      notifications.success('Wishlist added!');
      setSelectedUserId(null);
      refetchWishlists();
    } catch (error) {
      notifications.error('Failed to add wishlist', error);
    }
  };

  const handleRemoveUserWishlist = async (userId: string, userName: string) => {
    openConfirmModal({
      title: 'Remove Wishlist',
      message: `Remove ${getPossessive(userName)} wishlist from this event?`,
      confirmLabel: 'Remove',
      cancelLabel: 'Cancel',
      confirmVariant: 'destructive',
      onConfirm: async () => {
        try {
          await removeUserWishlist.mutateAsync({
            eventId,
            userId,
          });
          notifications.success('Wishlist removed');
          refetchWishlists();
        } catch (error) {
          notifications.error('Failed to remove wishlist', error);
        }
      },
    });
  };

  // Helper: Fetch metadata from URL for Add Item
  const handleFetchMetadataForNewItem = async () => {
    if (!newItem.url) return;
    setIsFetchingMetadata(true);
    try {
      const result = await utils.item.fetchMetadata.fetch({ url: newItem.url });
      if (result.success && result.data) {
        setNewItem((prev) => ({
          ...prev,
          name: result.data?.title || prev.name,
          notes: result.data?.description || prev.notes,
          thumbnailUrl: result.data?.image || prev.thumbnailUrl,
          price: result.data?.price?.toString() || prev.price,
        }));
      }
    } catch {
      notifications.error('Failed to fetch URL metadata');
    } finally {
      setIsFetchingMetadata(false);
    }
  };

  // Helper: Handle image upload for Add Item
  const handleImageUploadForNewItem = async (file: File) => {
    try {
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      const result = await uploadItemImage.mutateAsync({
        imageData: base64,
        filename: file.name,
      });
      setNewItem((prev) => ({ ...prev, thumbnailUrl: result.url }));
      notifications.success('Image uploaded!');
    } catch {
      notifications.error('Failed to upload image');
    }
  };

  // Handler: Add new item to shared list
  const handleAddItem = async () => {
    if (!sharedWishlistId) return;
    try {
      await createItem.mutateAsync({
        wishlistId: sharedWishlistId,
        name: newItem.name,
        notes: newItem.notes || undefined,
        url: newItem.url || undefined,
        price: newItem.price ? parseFloat(newItem.price) : undefined,
        priority: newItem.priority,
        quantity: newItem.quantity ? parseInt(newItem.quantity) : 1,
        thumbnailUrl: newItem.thumbnailUrl || undefined,
        size: newItem.size || undefined,
        color: newItem.color || undefined,
        colorHex: newItem.colorHex || undefined,
      });
      setShowAddItemDialog(false);
      setNewItem({
        name: '',
        notes: '',
        url: '',
        price: '',
        priority: 'MEDIUM',
        quantity: '1',
        thumbnailUrl: '',
        size: '',
        color: '',
        colorHex: '',
      });
    } catch {
      // Error already handled by mutation onError
    }
  };

  // Handler: Open edit dialog for an item
  const handleOpenEditDialog = (item: any) => {
    setEditingItem(item);
    setEditItemData({
      name: item.name || '',
      notes: item.notes || '',
      url: item.url || '',
      price: item.price?.toString() || '',
      priority: item.priority || 'MEDIUM',
      quantity: item.quantity?.toString() || '1',
      thumbnailUrl: item.thumbnailUrl || '',
      size: item.size || '',
      color: item.color || '',
      colorHex: item.colorHex || '',
    });
    setShowEditItemDialog(true);
  };

  // Handler: Edit item
  const handleEditItem = async () => {
    if (!editingItem) return;
    try {
      await updateItem.mutateAsync({
        id: editingItem.id,
        name: editItemData.name,
        notes: editItemData.notes || null,
        url: editItemData.url || null,
        price: editItemData.price ? parseFloat(editItemData.price) : null,
        priority: editItemData.priority,
        quantity: editItemData.quantity ? parseInt(editItemData.quantity) : 1,
        thumbnailUrl: editItemData.thumbnailUrl || null,
        size: editItemData.size || null,
        color: editItemData.color || null,
        colorHex: editItemData.colorHex || null,
      });
      setShowEditItemDialog(false);
      setEditingItem(null);
    } catch {
      // Error already handled by mutation onError
    }
  };

  // Helper: Fetch metadata from URL for Edit Item
  const handleFetchMetadataForEditItem = async () => {
    if (!editItemData.url) return;
    setIsFetchingEditMetadata(true);
    try {
      const result = await utils.item.fetchMetadata.fetch({ url: editItemData.url });
      if (result.data) {
        const updates: Partial<typeof editItemData> = {};
        if (!editItemData.name && result.data.title) updates.name = result.data.title;
        if (!editItemData.thumbnailUrl && result.data.image) updates.thumbnailUrl = result.data.image;
        if (!editItemData.price && result.data.price !== undefined) updates.price = String(result.data.price);
        setEditItemData({ ...editItemData, ...updates });
      }
    } catch {
      notifications.error('Failed to fetch URL metadata');
    } finally {
      setIsFetchingEditMetadata(false);
    }
  };

  // Helper: Handle image upload for Edit Item
  const handleImageUploadForEditItem = async (file: File) => {
    try {
      const base64 = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(file);
      });
      const result = await uploadItemImage.mutateAsync({
        imageData: base64,
        filename: file.name,
      });
      setEditItemData({ ...editItemData, thumbnailUrl: result.url });
      notifications.success('Image uploaded!');
    } catch {
      notifications.error('Failed to upload image');
    }
  };

  // Handler: Open delete dialog for an item
  const handleOpenDeleteDialog = (item: any) => {
    setItemToDelete(item);
    setShowDeleteItemDialog(true);
  };

  // Handler: Delete item
  const handleDeleteItem = async () => {
    if (!itemToDelete) return;
    try {
      await deleteItem.mutateAsync({ id: itemToDelete.id });
      setShowDeleteItemDialog(false);
      setItemToDelete(null);
    } catch {
      // Error already handled by mutation onError
    }
  };

  // Loading state with new layout
  if (eventLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Hero Skeleton */}
          <Card className="overflow-hidden mb-8">
            <CardHeader className="bg-gradient-to-br from-accent/10 via-accent/5 to-base-200 pb-8">
              <div className="flex flex-row items-start gap-4 md:gap-6">
                <Skeleton className="h-20 w-20 sm:h-28 sm:w-28 md:h-32 md:w-32 rounded-full shrink-0" />
                <div className="flex-1 space-y-2 min-w-0 pt-1 sm:pt-2">
                  <Skeleton className="h-3 sm:h-4 w-20 sm:w-[100px]" />
                  <Skeleton className="h-6 sm:h-8 w-[150px] sm:w-[250px]" />
                  <Skeleton className="h-4 w-[120px] hidden sm:block" />
                </div>
                <Skeleton className="h-24 w-24 rounded-xl shrink-0 hidden md:block" />
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="stats stats-horizontal shadow-md w-full bg-base-100">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="stat p-4">
                    <Skeleton className="h-4 w-16 mb-2" />
                    <Skeleton className="h-8 w-12" />
                    <Skeleton className="h-3 w-20 mt-1" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Wishlists Skeleton */}
          <Skeleton className="mb-4 h-8 w-[150px]" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="p-6">
                <div className="flex flex-col items-center space-y-4">
                  <Skeleton className="h-16 w-16 rounded-full" />
                  <Skeleton className="h-5 w-24" />
                  <div className="w-full space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-2 w-full mt-2" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!event) {
    return (
      <AppLayout user={session.user}>
        <NotFound
          icon={CalendarX2}
          title="Event not found"
          description="This event may have been deleted or you don't have access to it."
          backHref="/groups"
          backLabel="Back to Groups"
          userEmail={session.user.email}
        />
      </AppLayout>
    );
  }

  const eventDate = new Date(event.startDate);
  const eventIcon = event.icon || '🎁';

  return (
    <AppLayout user={session.user}>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Back Link with Avatars + Action Buttons */}
        <div className="flex items-center justify-between mb-3">
          <Link
            href={`/groups/${event.group.id}`}
            className="inline-flex items-center gap-3 text-sm text-base-content/60 hover:text-base-content transition-colors group"
          >
            <div className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              <span className="sm:hidden">Back</span>
              <span className="hidden sm:inline">Back to {event.group.name}</span>
            </div>
            {'members' in event && event.members && event.members.length > 0 && (
              <AvatarStack members={event.members} maxVisible={4} size="xxs" />
            )}
          </Link>

          <div className="flex gap-2">
            {isAdmin && !isSingleSharedList && 'membershipMode' in event && event.membershipMode === 'SELECTED_USERS' && (
              <Button variant="ghost" size="sm" onClick={() => setShowManageWishlistsDialog(true)}>
                <UserPlus className="h-4 w-4" />
              </Button>
            )}
            {/* Collaborators Button - Single Shared List Only */}
            {isSingleSharedList && isAdmin && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowCollaboratorsDialog(true)}
                className="relative"
              >
                <Users className="h-4 w-4" />
                {(event.collaborators?.length ?? 0) > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-secondary text-secondary-content text-[10px] font-medium flex items-center justify-center">
                    {event.collaborators?.length ?? 0}
                  </span>
                )}
              </Button>
            )}
            {/* Share Button - Single Shared List Only */}
            {isSingleSharedList && (
              <div className="relative">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    const url = `${window.location.origin}/wishlists/${sharedWishlistId}`;
                    navigator.clipboard.writeText(url);
                    setCopiedShareLink(true);
                    setShowShareDropdown(true);
                    setTimeout(() => setCopiedShareLink(false), 2000);
                  }}
                >
                  <Share2 className="h-4 w-4" />
                </Button>
                {showShareDropdown && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setShowShareDropdown(false)}
                    />
                    <div className="absolute right-0 top-full mt-2 z-50 w-72 rounded-lg border border-base-300 bg-base-100 p-3 shadow-lg">
                      <div className="flex items-center gap-2 mb-2">
                        {copiedShareLink ? (
                          <Check className="h-4 w-4 text-success" />
                        ) : (
                          <LinkIcon className="h-4 w-4 text-base-content opacity-50" />
                        )}
                        <span className="text-sm font-medium">
                          {copiedShareLink ? 'Link copied!' : 'Share this list'}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mb-3">
                        <input
                          type="text"
                          readOnly
                          value={`${typeof window !== 'undefined' ? window.location.origin : ''}/wishlists/${sharedWishlistId}`}
                          className="input input-sm input-bordered flex-1 text-xs bg-base-200/50"
                          onClick={(e) => (e.target as HTMLInputElement).select()}
                        />
                        <button
                          onClick={() => {
                            const url = `${window.location.origin}/wishlists/${sharedWishlistId}`;
                            navigator.clipboard.writeText(url);
                            setCopiedShareLink(true);
                            setTimeout(() => setCopiedShareLink(false), 2000);
                          }}
                          className="btn btn-sm btn-ghost"
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-base-content/50 flex items-center gap-1.5">
                        <Users className="h-3 w-3" />
                        Only members of {event.group.name} can view this list
                      </p>
                    </div>
                  </>
                )}
              </div>
            )}
            <Button variant="ghost" size="sm" onClick={openEditDialog}>
              <Settings className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="text-error hover:bg-error/10" onClick={() => setShowDeleteDialog(true)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Hero Card */}
        <Card className="mb-8 bg-linear-to-br from-accent/10 via-accent/5 to-base-200 border-2 border-accent/20">
          <CardHeader className="relative bg-gradient-to-r from-accent/15 to-accent/5 border-b border-accent/20 pb-6">
            {/* Banner backdrop with vignetting */}
            {event.group.bannerUrl && (
              <>
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-[0.07]"
                  style={{ backgroundImage: `url(${event.group.bannerUrl})` }}
                />
                {/* Subtle vignette */}
                <div className="absolute inset-0 bg-gradient-to-r from-base-100/20 via-transparent to-base-100/20" />
                <div className="absolute inset-0 bg-gradient-to-b from-base-100/10 via-transparent to-base-100/30" />
              </>
            )}

            {/* Countdown Bar - with date on mobile */}
            {(() => {
              const month = eventDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
              const day = eventDate.getUTCDate();
              const fullYear = eventDate.getUTCFullYear();
              const year = fullYear.toString().slice(-2);
              const isCurrentYear = fullYear === new Date().getFullYear();

              return (
                <div className="relative mb-4 pb-4 border-b border-accent/20 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2">
                  {/* Mobile: Date text */}
                  <span className="text-lg font-bold text-accent sm:hidden">
                    {month} {day}{!isCurrentYear && ` '${year}`}
                  </span>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-accent shrink-0" />
                    <span className="text-sm font-semibold text-base-content">
                      <AnimatedCountdown targetDate={eventDate} />
                    </span>
                  </div>
                </div>
              );
            })()}

            <div className="relative flex flex-row items-center gap-4 md:gap-6">
              {/* Emoji Avatar */}
              <div className="shrink-0">
                <div className="flex items-center justify-center h-24 w-24 sm:h-32 sm:w-32 md:h-40 md:w-40 rounded-full bg-base-100 ring-4 ring-accent/30 shadow-lg">
                  <span className="text-5xl sm:text-7xl md:text-8xl">{eventIcon}</span>
                </div>
              </div>

              {/* Event Info */}
              <div className="flex-1 min-w-0">
                <Link
                  href={`/groups/${event.group.id}`}
                  className="text-sm sm:text-base md:text-lg font-semibold text-accent hover:text-accent/80 transition-colors mb-1 inline-block"
                >
                  {event.group.name}
                </Link>
                <h2 className="text-3xl sm:text-5xl md:text-6xl font-bold font-heading text-base-content wrap-anywhere">
                  {event.name}{' '}
                  <PagePinButton
                    path={`/events/${eventId}`}
                    title={event.name}
                    className="inline align-middle"
                  />
                </h2>
                {event.description && (
                  <CardDescription className="text-base-content/70 text-sm sm:text-base max-w-2xl line-clamp-2">
                    {event.description}
                  </CardDescription>
                )}

                {/* Recipients - Single Shared List only */}
                {isSingleSharedList && (() => {
                  const owner = event.createdById && event.members?.find((m: any) => m.id === event.createdById);
                  const recipients = [
                    ...(owner ? [{
                      id: owner.id,
                      displayName: owner.perGroupDisplayName || owner.displayName || event.createdByDisplayName,
                      avatarUrl: owner.perGroupAvatarUrl || owner.avatarUrl,
                    }] : event.createdById ? [{
                      id: event.createdById,
                      displayName: event.createdByDisplayName,
                      avatarUrl: null,
                    }] : []),
                    ...(event.collaborators?.filter((c: any) => c.id !== event.createdById).map((c: any) => ({
                      id: c.id,
                      displayName: c.displayName,
                      avatarUrl: c.avatarUrl,
                    })) || []),
                  ];

                  return recipients.length >= 1 ? (
                    <div className="flex items-center gap-2 mt-3 pt-3 border-t border-accent/20">
                      <span className="text-xs font-medium text-base-content/60 uppercase tracking-wide">For</span>
                      <AvatarStack
                        members={recipients}
                        maxVisible={6}
                        size="sm"
                      />
                    </div>
                  ) : null;
                })()}
              </div>

              {/* Calendar Widget - Desktop only */}
              {(() => {
                const month = eventDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
                const day = eventDate.getUTCDate();
                const fullYear = eventDate.getUTCFullYear();
                const year = fullYear.toString().slice(-2);
                const isCurrentYear = fullYear === new Date().getFullYear();

                return (
                  <div className="hidden sm:block shrink-0 rounded-xl bg-accent/5 border border-accent/15 px-4 py-3 text-center min-w-16">
                    <div className="text-3xl font-black leading-none text-accent">
                      {day}
                    </div>
                    <div className="text-xs font-semibold text-accent/60 leading-tight mt-0.5">
                      {month}{!isCurrentYear && ` '${year}`}
                    </div>
                  </div>
                );
              })()}
            </div>
          </CardHeader>

          {/* Single Shared List: Gift Ideas & Shipping - above spending */}
          {isSingleSharedList && (sharedWishlist?.giftPreferences || sharedWishlist?.shippingAddress?.street1) && (
            <div className="px-6 pt-6">
              {/* Gift Ideas & Shipping Address - Side by Side */}
              <div className="flex flex-col sm:flex-row gap-3">
                {/* Gift Preferences */}
                {sharedWishlist?.giftPreferences && (
                  <div className="flex-1 sm:flex-2 rounded-lg border border-accent/20 bg-accent/5 px-3 py-2.5">
                    <div className="flex items-center gap-2 mb-1.5">
                      <Lightbulb className="h-4 w-4 text-accent shrink-0" />
                      <span className="text-xs font-semibold text-accent uppercase tracking-wide">Gift Ideas</span>
                    </div>
                    <div className="pl-6">
                      <p className="text-sm text-base-content leading-relaxed line-clamp-3">
                        {sharedWishlist.giftPreferences}
                      </p>
                    </div>
                  </div>
                )}

                {/* Shipping Address */}
                {sharedWishlist?.shippingAddress?.street1 && (
                  <div className="flex-1 rounded-lg border border-base-300 bg-base-200/50 px-3 py-2.5">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-base-content/80 shrink-0" />
                        <span className="text-xs font-semibold text-base-content/80 uppercase tracking-wide">Shipping</span>
                      </div>
                      <Tooltip label="Copy full address">
                        <button
                          type="button"
                          onClick={async () => {
                            const addr = sharedWishlist.shippingAddress;
                            if (!addr) return;
                            const lines = [
                              addr.name,
                              addr.street1,
                              addr.street2,
                              [addr.city, addr.state, addr.postalCode].filter(Boolean).join(', '),
                              addr.country,
                            ].filter(Boolean);
                            await navigator.clipboard.writeText(lines.join('\n'));
                            notifications.success('Address copied to clipboard');
                          }}
                          className="btn btn-ghost btn-xs gap-1"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                      </Tooltip>
                    </div>
                    <div className="pl-6 space-y-0.5">
                      {sharedWishlist.shippingAddress.name && (
                        <p className="text-sm text-base-content font-medium">{sharedWishlist.shippingAddress.name}</p>
                      )}
                      <p className="text-sm text-base-content">{sharedWishlist.shippingAddress.street1}</p>
                      {sharedWishlist.shippingAddress.street2 && (
                        <p className="text-sm text-base-content">{sharedWishlist.shippingAddress.street2}</p>
                      )}
                      {(sharedWishlist.shippingAddress.city || sharedWishlist.shippingAddress.state || sharedWishlist.shippingAddress.postalCode) && (
                        <p className="text-sm text-base-content">
                          {[
                            sharedWishlist.shippingAddress.city,
                            sharedWishlist.shippingAddress.state,
                            sharedWishlist.shippingAddress.postalCode
                          ].filter(Boolean).join(', ')}
                        </p>
                      )}
                      {sharedWishlist.shippingAddress.country && (
                        <p className="text-sm text-base-content">{sharedWishlist.shippingAddress.country}</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Spending Ratio Bar - always visible */}
          <div className="px-6 pt-6">
            <SpendingRatioBar
              totalEventSpending={spendingData?.totalEventSpending ?? 0}
              spendingByRecipient={spendingData?.spendingByRecipient ?? []}
              eventId={eventId}
            />
          </div>

          {/* Compact Stats */}
          <CardContent className="pt-4 pb-4">
            <div className="flex flex-wrap items-center gap-4 text-sm">
              {/* Hide wishlist count for single shared lists */}
              {!isSingleSharedList && (
                <>
                  <div className="flex items-center gap-1.5">
                    <List className="h-4 w-4 text-accent" />
                    <span className="font-semibold text-accent">{stats.totalWishlists}</span>
                    <span className="text-base-content/60">{stats.totalWishlists === 1 ? 'wishlist' : 'wishlists'}</span>
                  </div>
                  <div className="text-base-content/30">•</div>
                </>
              )}
              <div className="flex items-center gap-1.5">
                <Gift className="h-4 w-4 text-secondary" />
                <span className="font-semibold text-secondary">{stats.totalWishes}</span>
                <span className="text-base-content/60">{stats.totalWishes === 1 ? 'item' : 'items'}</span>
              </div>
              <div className="text-base-content/30">•</div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span className="font-semibold text-success">{stats.totalClaimed}</span>
                <span className="text-base-content/60">dibbed</span>
                {stats.totalWishes > 0 && (
                  <span className="text-base-content/40">
                    ({Math.round((stats.totalClaimed / stats.totalWishes) * 100)}%)
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Wishlists Section - or Items Section for single shared lists */}
        <div className="mb-8">
          {isSingleSharedList ? (
            /* Single Shared List: Show items inline */
            <>
              {/* Add Item Button */}
              <div className="flex justify-end mb-4">
                <Button onClick={() => setShowAddItemDialog(true)} size="sm" className="gap-1.5">
                  <Plus className="h-4 w-4" />
                  Add Item
                </Button>
              </div>

              {itemsLoading || wishlistsLoading ? (
                <div className="flex flex-col gap-3">
                  {[...Array(3)].map((_, i) => (
                    <Card key={i} className="p-4">
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-16 w-16 rounded" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-5 w-[200px]" />
                          <Skeleton className="h-4 w-[120px]" />
                        </div>
                        <Skeleton className="h-20 w-20 rounded" />
                      </div>
                    </Card>
                  ))}
                </div>
              ) : sharedListItems && sharedListItems.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {sharedListItems.map((item: any) => {
                    const itemData: WishlistItemData = {
                      id: item.id,
                      name: item.name,
                      notes: item.notes,
                      url: item.url,
                      price: item.price,
                      quantity: item.quantity,
                      priority: item.priority,
                      sortOrder: item.sortOrder,
                      thumbnailUrl: item.thumbnailUrl,
                      size: item.size,
                      color: item.color,
                      colorHex: item.colorHex,
                      createdAt: item.createdAt,
                      dibs: item.dibs?.map((dib: any) => ({
                        id: dib.id,
                        type: dib.type,
                        quantity: dib.quantity,
                        purchased: dib.purchased,
                        userId: dib.userId,
                        groupId: dib.groupId,
                        targetParticipants: dib.targetParticipants,
                        user: dib.user,
                      })) || [],
                      hasDibs: item.dibs?.length > 0,
                      totalClaimed: item.dibs?.reduce((sum: number, dib: any) => sum + (dib.quantity || 1), 0) || 0,
                    };

                    return (
                      <div key={item.id} className="flex flex-col">
                        <WishlistItemCard
                          item={itemData}
                          canDib={true}
                          onCallDibs={(item) => callDibs.mutate({ itemId: item.id })}
                          onUndoDibs={(item) => {
                            undoDibs.mutate({ itemId: item.id });
                          }}
                          onStartGroupDib={(item) => {
                            setSelectedGroupDibItem(item);
                            setShowStartGroupDibDialog(true);
                          }}
                          onJoinGroupDib={(item) => {
                            setSelectedGroupDibItem(item);
                            setShowJoinGroupDibDialog(true);
                          }}
                          onGroupDibSettings={(item) => {
                            setSelectedGroupDibItem(item);
                            setShowGroupDibSettingsDialog(true);
                          }}
                          onLeaveGroupDib={(item) => {
                            setSelectedGroupDibItem(item);
                            setShowLeaveGroupDibDialog(true);
                          }}
                          isDibPending={callDibs.isPending || undoDibs.isPending}
                          canManageItem={true}
                          onEdit={(item) => handleOpenEditDialog(item)}
                          onDelete={(item) => handleOpenDeleteDialog(item)}
                        />

                        {/* Reactions + Comments Row */}
                        {groupId && (
                          <div className="flex items-center gap-3 mt-2 px-1 flex-wrap">
                            {/* Reaction badges */}
                            <div className="flex items-center gap-1">
                              {reactionSummaries?.[item.id] && reactionSummaries[item.id].total > 0 ? (
                                /* When there are reactions, show badges that expand to picker on hover */
                                <div className="group/react relative inline-flex items-center gap-1">
                                  {Object.entries(reactionSummaries[item.id].summary).map(([emoji, count]) => {
                                    const ReactionIcon = getReactionIcon(emoji);
                                    const isUserReaction = reactionSummaries[item.id].userReaction?.emoji === emoji;
                                    return (
                                      <button
                                        key={emoji}
                                        onClick={() => handleToggleReaction(item.id, emoji)}
                                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full text-xs transition-colors ${
                                          isUserReaction
                                            ? 'bg-primary/20 text-primary border border-primary/30'
                                            : 'bg-base-200 text-base-content/70 hover:bg-base-300'
                                        }`}
                                      >
                                        <ReactionIcon className="h-3 w-3" />
                                        <span>{count}</span>
                                      </button>
                                    );
                                  })}
                                  {/* Expanded reaction picker - appears on hover */}
                                  <div className="absolute left-0 -top-1 flex items-center gap-0.5 rounded-full bg-base-200 p-0.5 opacity-0 scale-75 pointer-events-none transition-all duration-200 group-hover/react:opacity-100 group-hover/react:scale-100 group-hover/react:pointer-events-auto shadow-lg border border-base-300 z-10">
                                    {availableReactions.map(({ emoji, icon: Icon, label }) => {
                                      const isSelected = reactionSummaries?.[item.id]?.userReaction?.emoji === emoji;
                                      return (
                                        <button
                                          key={emoji}
                                          onClick={() => handleToggleReaction(item.id, emoji)}
                                          className={`p-1.5 rounded-full transition-colors ${
                                            isSelected ? 'bg-primary/20 text-primary' : 'hover:bg-base-300'
                                          }`}
                                          title={label}
                                        >
                                          <Icon className="h-4 w-4" />
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              ) : (
                                /* When there are no reactions, show smile icon that expands to picker */
                                <div className="group/react relative inline-flex w-fit">
                                  <button
                                    onClick={(e) => e.stopPropagation()}
                                    className="p-1 rounded-full text-base-content/40 hover:text-base-content/60 hover:bg-base-200 transition-colors"
                                  >
                                    <Smile className="h-4 w-4" />
                                  </button>
                                  <div className="absolute left-0 -top-1 flex items-center gap-0.5 rounded-full bg-base-200 p-0.5 opacity-0 scale-75 pointer-events-none transition-all duration-200 group-hover/react:opacity-100 group-hover/react:scale-100 group-hover/react:pointer-events-auto shadow-lg border border-base-300 z-10">
                                    {availableReactions.map(({ emoji, icon: Icon, label }) => {
                                      const isSelected = reactionSummaries?.[item.id]?.userReaction?.emoji === emoji;
                                      return (
                                        <button
                                          key={emoji}
                                          onClick={() => handleToggleReaction(item.id, emoji)}
                                          className={`p-1.5 rounded-full transition-colors ${
                                            isSelected ? 'bg-primary/20 text-primary' : 'hover:bg-base-300'
                                          }`}
                                          title={label}
                                        >
                                          <Icon className="h-4 w-4" />
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>

                            {/* See comments link */}
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleToggleExpandComments(item.id);
                              }}
                              className="inline-flex items-center gap-1 text-xs text-base-content/60 hover:text-base-content transition-colors"
                            >
                              <MessageCircle className="h-3 w-3" />
                              <span>
                                {expandedComments[item.id]
                                  ? 'Hide comments'
                                  : commentPreviews?.[item.id]?.count
                                    ? 'See comments'
                                    : 'Add a comment'
                                }
                              </span>
                              {/* Unread badge with glow effect */}
                              {!expandedComments[item.id] && getUnreadCount(item.id) > 0 && (
                                <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-content animate-pulse shadow-[0_0_8px_rgba(var(--p)/0.6)]">
                                  {getUnreadCount(item.id)}
                                </span>
                              )}
                            </button>
                          </div>
                        )}

                        {/* Expandable inline comments section */}
                        {groupId && expandedComments[item.id] && (
                          <div className="mt-3 rounded-lg bg-base-100 p-3 border border-base-300">
                            {/* Comments list */}
                            <div className="space-y-2 mb-3">
                              {(() => {
                                const itemComments = inlineCommentsCache[item.id] ||
                                  (currentExpandedItemId === item.id ? inlineCommentsData?.comments : null) || [];

                                if (itemComments.length > 0) {
                                  const displayLimit = commentsDisplayLimit[item.id] || COMMENTS_PER_PAGE;
                                  const visibleComments = itemComments.slice(0, displayLimit);
                                  const remainingCount = itemComments.length - displayLimit;

                                  return (
                                    <>
                                      {visibleComments.map((comment: any) => (
                                        <div key={comment.id} className="flex gap-2 group/comment">
                                          <Avatar
                                            src={comment.userEffectiveAvatarUrl}
                                            alt={comment.userEffectiveDisplayName}
                                            fallback={comment.userEffectiveDisplayName?.charAt(0).toUpperCase() || '?'}
                                            size="sm"
                                            className="shrink-0 w-6! h-6!"
                                          />
                                          <div className="flex-1 min-w-0">
                                            {editingCommentId === comment.id ? (
                                              /* Edit mode */
                                              <div className="flex flex-col gap-1">
                                                <textarea
                                                  value={editCommentText}
                                                  onChange={(e) => setEditCommentText(e.target.value)}
                                                  onKeyDown={handleCommentEnter(handleSaveEditComment, () => {
                                                    setEditingCommentId(null);
                                                    setEditCommentText('');
                                                  })}
                                                  className="textarea textarea-bordered textarea-sm w-full min-h-[60px]"
                                                  autoFocus
                                                />
                                                <div className="flex gap-1 justify-end">
                                                  <button
                                                    onClick={() => {
                                                      setEditingCommentId(null);
                                                      setEditCommentText('');
                                                    }}
                                                    className="btn btn-ghost btn-xs"
                                                  >
                                                    Cancel
                                                  </button>
                                                  <button
                                                    onClick={async () => {
                                                      try {
                                                        await updateComment.mutateAsync({ id: comment.id, content: editCommentText });
                                                        setEditingCommentId(null);
                                                        setEditCommentText('');
                                                        refetchInlineComments();
                                                        setInlineCommentsCache((prev) => {
                                                          const updated = { ...prev };
                                                          if (updated[item.id]) {
                                                            updated[item.id] = updated[item.id].map((c: typeof comment) =>
                                                              c.id === comment.id ? { ...c, content: editCommentText, isEdited: true } : c
                                                            );
                                                          }
                                                          return updated;
                                                        });
                                                        notifications.success('Comment updated');
                                                      } catch (error) {
                                                        notifications.error('Failed to update comment', error);
                                                      }
                                                    }}
                                                    disabled={!editCommentText.trim() || updateComment.isPending}
                                                    className="btn btn-primary btn-xs"
                                                  >
                                                    Save
                                                  </button>
                                                </div>
                                              </div>
                                            ) : (
                                              /* View mode */
                                              <>
                                                <p className="text-sm">
                                                  <span className="font-semibold">{comment.userEffectiveDisplayName}</span>
                                                  {comment.visibleToOwner && !comment.isFromOwner && (
                                                    <span title="Visible to list owner">
                                                      <UserCheck className="inline h-3 w-3 ml-1 text-success" />
                                                    </span>
                                                  )}
                                                  <span className="text-base-content/80 ml-1">{comment.content}</span>
                                                </p>
                                                <div className="flex items-center gap-1">
                                                  <span className="text-xs text-base-content/50">{getRelativeTime(comment.createdAt)}</span>
                                                  {comment.isEdited && (
                                                    <span className="text-xs text-base-content/40">· edited</span>
                                                  )}
                                                  {/* Reply/Edit/Delete actions */}
                                                  <div className="opacity-0 group-hover/comment:opacity-100 transition-opacity flex gap-1">
                                                    <button
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        const isVisibleComment = comment.visibleToOwner || comment.isFromOwner;
                                                        setInlineReplyingTo((prev) => ({
                                                          ...prev,
                                                          [item.id]: {
                                                            commentId: comment.id,
                                                            userName: comment.userEffectiveDisplayName,
                                                            isVisible: isVisibleComment,
                                                          },
                                                        }));
                                                        if (isVisibleComment) {
                                                          setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: true }));
                                                        }
                                                      }}
                                                      className="text-xs text-primary hover:underline"
                                                    >
                                                      Reply
                                                    </button>
                                                    {comment.isOwnComment && (
                                                      <>
                                                        <span className="text-base-content/30">·</span>
                                                        <button
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            setEditingCommentId(comment.id);
                                                            setEditCommentText(comment.content);
                                                          }}
                                                          className="text-xs text-primary hover:underline"
                                                        >
                                                          Edit
                                                        </button>
                                                        <span className="text-base-content/30">·</span>
                                                        <button
                                                          onClick={async (e) => {
                                                            e.stopPropagation();
                                                            if (confirm('Delete this comment?')) {
                                                              try {
                                                                await deleteComment.mutateAsync({ id: comment.id });
                                                                refetchInlineComments();
                                                                setInlineCommentsCache((prev) => {
                                                                  const updated = { ...prev };
                                                                  if (updated[item.id]) {
                                                                    updated[item.id] = updated[item.id].filter((c: typeof comment) => c.id !== comment.id);
                                                                  }
                                                                  return updated;
                                                                });
                                                                notifications.success('Comment deleted');
                                                              } catch (error) {
                                                                notifications.error('Failed to delete comment', error);
                                                              }
                                                            }
                                                          }}
                                                          className="text-xs text-error hover:underline"
                                                        >
                                                          Delete
                                                        </button>
                                                      </>
                                                    )}
                                                  </div>
                                                </div>
                                                {/* Nested replies */}
                                                {comment.replies && comment.replies.length > 0 && (
                                                  <div className="mt-2 ml-4 pl-2 border-l-2 border-base-300 space-y-2">
                                                    {comment.replies.map((reply: any) => (
                                                      <div key={reply.id} className="flex gap-2 group/reply">
                                                        <Avatar
                                                          src={reply.userEffectiveAvatarUrl}
                                                          alt={reply.userEffectiveDisplayName}
                                                          fallback={reply.userEffectiveDisplayName?.charAt(0).toUpperCase() || '?'}
                                                          size="sm"
                                                          className="shrink-0 w-5! h-5!"
                                                        />
                                                        <div className="flex-1 min-w-0">
                                                          <p className="text-sm">
                                                            <span className="font-semibold text-xs">{reply.userEffectiveDisplayName}</span>
                                                            {reply.visibleToOwner && (
                                                              <span title="Visible to list owner">
                                                                <UserCheck className="inline h-2.5 w-2.5 ml-0.5 text-success" />
                                                              </span>
                                                            )}
                                                            {reply.replyToDisplayName && (
                                                              <span className="text-primary/70 ml-1 text-xs">@{reply.replyToDisplayName}</span>
                                                            )}
                                                            <span className="text-base-content/80 ml-1 text-xs">{reply.content}</span>
                                                          </p>
                                                          <div className="flex items-center gap-1">
                                                            <span className="text-[10px] text-base-content/50">{getRelativeTime(reply.createdAt)}</span>
                                                            {reply.isEdited && (
                                                              <span className="text-[10px] text-base-content/40">· edited</span>
                                                            )}
                                                            <div className="opacity-0 group-hover/reply:opacity-100 transition-opacity flex gap-1">
                                                              <button
                                                                onClick={(e) => {
                                                                  e.stopPropagation();
                                                                  const isVisibleComment = reply.visibleToOwner;
                                                                  setInlineReplyingTo((prev) => ({
                                                                    ...prev,
                                                                    [item.id]: {
                                                                      commentId: reply.id,
                                                                      userName: reply.userEffectiveDisplayName,
                                                                      isVisible: isVisibleComment,
                                                                    },
                                                                  }));
                                                                  if (isVisibleComment) {
                                                                    setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: true }));
                                                                  }
                                                                }}
                                                                className="text-[10px] text-primary hover:underline"
                                                              >
                                                                Reply
                                                              </button>
                                                              {reply.isOwnComment && (
                                                                <>
                                                                  <span className="text-base-content/30">·</span>
                                                                  <button
                                                                    onClick={async (e) => {
                                                                      e.stopPropagation();
                                                                      if (confirm('Delete this reply?')) {
                                                                        try {
                                                                          await deleteComment.mutateAsync({ id: reply.id });
                                                                          refetchInlineComments();
                                                                          notifications.success('Reply deleted');
                                                                        } catch (error) {
                                                                          notifications.error('Failed to delete reply', error);
                                                                        }
                                                                      }
                                                                    }}
                                                                    className="text-[10px] text-error hover:underline"
                                                                  >
                                                                    Delete
                                                                  </button>
                                                                </>
                                                              )}
                                                            </div>
                                                          </div>
                                                        </div>
                                                      </div>
                                                    ))}
                                                  </div>
                                                )}
                                              </>
                                            )}
                                          </div>
                                        </div>
                                      ))}
                                      {remainingCount > 0 && (
                                        <button
                                          onClick={() => handleLoadMoreComments(item.id)}
                                          className="text-xs text-primary hover:underline"
                                        >
                                          Show {remainingCount} more {remainingCount === 1 ? 'comment' : 'comments'}
                                        </button>
                                      )}
                                    </>
                                  );
                                } else {
                                  return (
                                    <p className="text-sm text-base-content/50 italic">No comments yet. Start the conversation!</p>
                                  );
                                }
                              })()}
                            </div>

                            {/* Comment input */}
                            <div className="flex flex-col gap-2">
                              {/* Reply indicator */}
                              {inlineReplyingTo[item.id] && (
                                <div className="flex items-center gap-2 text-xs text-base-content/60">
                                  <span>Replying to <span className="font-semibold">{inlineReplyingTo[item.id]?.userName}</span></span>
                                  <button
                                    onClick={() => {
                                      setInlineReplyingTo((prev) => ({ ...prev, [item.id]: null }));
                                      if (!inlineShareWithOwner[item.id]) {
                                        setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: false }));
                                      }
                                    }}
                                    className="text-error hover:underline"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              )}
                              <div className="flex gap-2">
                                <input
                                  id={`comment-input-${item.id}`}
                                  type="text"
                                  value={inlineCommentInputs[item.id] || ''}
                                  onChange={(e) => setInlineCommentInputs((prev) => ({ ...prev, [item.id]: e.target.value }))}
                                  onKeyDown={handleCommentEnter(() => handleInlineExpandedCommentSubmit(item.id))}
                                  placeholder={inlineReplyingTo[item.id] ? 'Write a reply...' : 'Add a comment...'}
                                  className={`input input-sm input-bordered flex-1 ${shakeCommentInput === item.id ? 'animate-shake' : ''}`}
                                />
                                <button
                                  onClick={() => handleInlineExpandedCommentSubmit(item.id)}
                                  disabled={!inlineCommentInputs[item.id]?.trim() || createComment.isPending}
                                  className="btn btn-sm btn-primary"
                                >
                                  {createComment.isPending ? 'Sending...' : 'Send'}
                                </button>
                              </div>
                              {/* Share with owner toggle - only show when NOT replying to a visible comment */}
                              {!inlineReplyingTo[item.id]?.isVisible && (
                                <label className="flex items-center gap-2 cursor-pointer">
                                  <input
                                    type="checkbox"
                                    checked={inlineShareWithOwner[item.id] || false}
                                    onChange={(e) => setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: e.target.checked }))}
                                    className="checkbox checkbox-xs checkbox-primary"
                                  />
                                  <span className="text-xs text-base-content/60">
                                    Share with list collaborators
                                    <UserCheck className="inline h-3 w-3 ml-1 text-success" />
                                  </span>
                                </label>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <Card className="border-2 border-dashed border-base-300">
                  <CardContent className="py-16">
                    <Empty
                      icon={Gift}
                      title="No items yet"
                      description="Add items to this shared wishlist to get started."
                    />
                    <div className="flex justify-center mt-4">
                      <Button onClick={() => setShowAddItemDialog(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Item
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}
            </>
          ) : (
            /* Regular events: Show wishlist rows */
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold font-heading flex items-center gap-2">
                  <ListChecks className="h-6 w-6 text-accent" />
                  Wishlists
                  {wishlists && wishlists.length > 0 && (
                    <span className="badge badge-accent">{wishlists.length}</span>
                  )}
                </h2>
              </div>

              {wishlistsLoading ? (
                <div className="flex flex-col gap-2">
                  {[...Array(3)].map((_, i) => (
                    <Card key={i} className="p-4">
                      <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-[140px]" />
                          <Skeleton className="h-3 w-[80px]" />
                        </div>
                        <Skeleton className="h-4 w-[60px]" />
                      </div>
                    </Card>
                  ))}
                </div>
              ) : sortedWishlists && sortedWishlists.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {sortedWishlists.map((wishlist) => {
                    const isOwner = session?.user?.email === wishlist.owner.email;

                    return (
                      <WishlistRow
                        key={wishlist.id}
                        wishlist={{
                          id: wishlist.id,
                          name: wishlist.name,
                          type: wishlist.type as 'BIRTHDAY' | 'EVENT' | 'CUSTOM',
                          event: wishlist.event ? {
                            id: wishlist.event.id,
                            name: wishlist.event.name,
                            startDate: wishlist.event.startDate,
                          } : undefined,
                          owner: {
                            id: wishlist.owner.id,
                            email: wishlist.owner.email,
                            displayName: wishlist.owner.displayName,
                          },
                        }}
                        totalItems={wishlist.totalItems}
                        claimedItems={wishlist.claimedItems}
                        remainingItems={wishlist.remainingItems}
                        ownerEffectiveAvatarUrl={wishlist.ownerEffectiveAvatarUrl}
                        ownerEffectiveDisplayName={wishlist.ownerEffectiveDisplayName}
                        isCurrentUser={isOwner}
                        showEventInfo={false}
                        showClaimProgress={true}
                        variant="compact"
                      />
                    );
                  })}
                </div>
              ) : (
                <Card className="border-2 border-dashed border-base-300">
                  <CardContent className="py-16">
                    <Empty
                      icon={ListChecks}
                      title="No wishlists yet"
                      description="Group members haven't created wishlists for this event yet."
                    />
                  </CardContent>
                </Card>
              )}
            </>
          )}
        </div>

        {/* Edit Event Modal */}
        <Modal opened={showEditDialog} onClose={() => setShowEditDialog(false)} title="Edit Event" size="lg">
          <div className="space-y-4">
            {/* Event Name with Icon */}
            <div className="space-y-2">
              <Label className="font-medium text-base-content">Event Name</Label>
              <EventNameInput
                eventName={editName}
                onEventNameChange={setEditName}
                eventIcon={editIcon}
                onEventIconChange={setEditIcon}
                placeholder="e.g., Christmas 2025"
                id="editEventName"
              />
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="editEventDescription">Description</Label>
              <Textarea
                id="editEventDescription"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Add details about the event..."
                rows={3}
              />
              <p className="text-base-content/60 mt-2 text-sm">
                Optional
              </p>
            </div>

            {/* Event Date */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="editEventStartDate">Start Date</Label>
                <input
                  type="date"
                  id="editEventStartDate"
                  value={editStartDate}
                  onChange={(e) => setEditStartDate(e.target.value)}
                  className="input w-full"
                />
              </div>
              <div>
                <Label htmlFor="editEventEndDate">End Date (optional)</Label>
                <input
                  type="date"
                  id="editEventEndDate"
                  value={editEndDate}
                  onChange={(e) => setEditEndDate(e.target.value)}
                  min={editStartDate || undefined}
                  className="input w-full"
                />
              </div>
            </div>

            {/* Confetti Style */}
            <div>
              <Label>Dibs Effect</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {CONFETTI_OPTIONS.map((option) => {
                  const isEffectVariant = option.value !== 'none';
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setEditConfettiStyle(option.value as ConfettiStyleType)}
                      onMouseEnter={(e) => {
                        if (isEffectVariant) {
                          // Cancel any existing hover delay
                          if (confettiHoverDelayRef.current) {
                            clearTimeout(confettiHoverDelayRef.current);
                          }
                          // Get button position for confetti origin
                          const rect = e.currentTarget.getBoundingClientRect();
                          // Wait 1 second before triggering the preview
                          confettiHoverDelayRef.current = setTimeout(() => {
                            // Cancel any existing animation timeout
                            if (confettiTimeoutRef.current) {
                              clearTimeout(confettiTimeoutRef.current);
                            }
                            setPreviewButtonRect(rect);
                            // Trigger preview
                            setPreviewVariant(option.value as 'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves');
                            setPreviewConfettiKey(prev => prev + 1);
                            setShowPreviewConfetti(true);
                            // Auto-hide after duration
                            confettiTimeoutRef.current = setTimeout(() => {
                              setShowPreviewConfetti(false);
                              setPreviewVariant(null);
                              setPreviewButtonRect(null);
                            }, 3000);
                          }, 500);
                        }
                      }}
                      onMouseLeave={() => {
                        // Cancel pending hover delay if user moves away before 1 second
                        if (confettiHoverDelayRef.current) {
                          clearTimeout(confettiHoverDelayRef.current);
                          confettiHoverDelayRef.current = null;
                        }
                      }}
                      className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 text-sm font-medium transition-all ${
                        editConfettiStyle === option.value
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-base-300 hover:border-base-content/30 hover:bg-base-200/50'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-base-content/60 mt-2 text-sm">
                Plays when someone dibs an item
              </p>
              {/* Preview Confetti Effect */}
              {showPreviewConfetti && previewVariant && (
                <DynamicCanvasConfettiEffect
                  key={previewConfettiKey}
                  variant={previewVariant}
                  buttonRect={previewButtonRect || undefined}
                  duration={2500}
                />
              )}
            </div>

            {/* Shared List Settings - Only for Single Shared List events */}
            {isSingleSharedList && (
              <div className="border-t border-base-300 pt-4 mt-4">
                <Label className="font-medium text-base-content mb-3 block">Shared List Settings</Label>

                {/* Off-list toggle */}
                <div className="flex items-start justify-between gap-4 py-2">
                  <div className="flex-1">
                    <p className="text-sm font-medium">Accept off-list gifts</p>
                    <p className="text-xs text-base-content/60">
                      Allow others to get gifts not on the list
                    </p>
                  </div>
                  <Switch
                    checked={sharedWishlist?.settings?.allowOfflistIdeas ?? true}
                    onCheckedChange={(checked) => {
                      if (sharedWishlistId) {
                        updateWishlistSettings.mutate({
                          wishlistId: sharedWishlistId,
                          settings: { allowOfflistIdeas: checked },
                        }, {
                          onSuccess: () => {
                            utils.wishlist.getById.invalidate({ id: sharedWishlistId });
                            notifications.success('Settings updated');
                          },
                        });
                      }
                    }}
                  />
                </div>

                {/* Gift Ideas/Preferences Section */}
                <div className="border-t border-base-300 pt-4 mt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Lightbulb className="h-4 w-4 text-accent" />
                    <p className="text-sm font-medium">Gift Ideas</p>
                  </div>
                  <p className="text-xs text-base-content/60 mb-3">
                    Share general gift preferences to help gift givers with off-list ideas
                  </p>
                  <Textarea
                    placeholder="e.g., Loves cooking gadgets, prefers experiences over things, enjoys board games..."
                    rows={3}
                    value={giftPreferencesForm || sharedWishlist?.giftPreferences || ''}
                    onChange={(e) => setGiftPreferencesForm(e.target.value)}
                    onBlur={(e) => {
                      if (sharedWishlistId) {
                        const newValue = e.target.value.trim();
                        const currentValue = sharedWishlist?.giftPreferences || '';
                        // Only save if value actually changed
                        if (newValue !== currentValue) {
                          updateGiftPreferences.mutate({
                            wishlistId: sharedWishlistId,
                            giftPreferences: newValue || null,
                          });
                        }
                      }
                    }}
                  />
                </div>

                {/* Shipping Address Section */}
                <div className="border-t border-base-300 pt-4 mt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin className="h-4 w-4 text-primary" />
                    <p className="text-sm font-medium">Shipping Address</p>
                  </div>
                  <p className="text-xs text-base-content/60 mb-3">
                    Set an address for direct shipments to the recipients
                  </p>

                  {/* Auto-save address form */}
                  {(() => {
                    const addr = sharedWishlist?.shippingAddress;

                    const saveAddress = () => {
                      if (!sharedWishlistId) return;
                      const formData = {
                        name: shippingAddressForm.name || addr?.name || '',
                        street1: shippingAddressForm.street1 || addr?.street1 || '',
                        street2: shippingAddressForm.street2 || addr?.street2 || '',
                        city: shippingAddressForm.city || addr?.city || '',
                        state: shippingAddressForm.state || addr?.state || '',
                        postalCode: shippingAddressForm.postalCode || addr?.postalCode || '',
                        country: shippingAddressForm.country || addr?.country || '',
                      };
                      const hasAnyValue = Object.values(formData).some(v => v.trim());
                      updateShippingAddress.mutate({
                        wishlistId: sharedWishlistId,
                        shippingAddress: hasAnyValue ? formData : null,
                      });
                    };

                    return (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="col-span-2">
                          <Input
                            placeholder="Recipient name"
                            size="sm"
                            value={shippingAddressForm.name || addr?.name || ''}
                            onChange={(e) => setShippingAddressForm(prev => ({ ...prev, name: e.target.value }))}
                            onBlur={saveAddress}
                          />
                        </div>
                        <div className="col-span-2">
                          <Input
                            placeholder="Street address"
                            size="sm"
                            value={shippingAddressForm.street1 || addr?.street1 || ''}
                            onChange={(e) => setShippingAddressForm(prev => ({ ...prev, street1: e.target.value }))}
                            onBlur={saveAddress}
                          />
                        </div>
                        <div className="col-span-2">
                          <Input
                            placeholder="Apt, suite, etc. (optional)"
                            size="sm"
                            value={shippingAddressForm.street2 || addr?.street2 || ''}
                            onChange={(e) => setShippingAddressForm(prev => ({ ...prev, street2: e.target.value }))}
                            onBlur={saveAddress}
                          />
                        </div>
                        <Input
                          placeholder="City"
                          size="sm"
                          value={shippingAddressForm.city || addr?.city || ''}
                          onChange={(e) => setShippingAddressForm(prev => ({ ...prev, city: e.target.value }))}
                          onBlur={saveAddress}
                        />
                        <Input
                          placeholder="State"
                          size="sm"
                          value={shippingAddressForm.state || addr?.state || ''}
                          onChange={(e) => setShippingAddressForm(prev => ({ ...prev, state: e.target.value }))}
                          onBlur={saveAddress}
                        />
                        <Input
                          placeholder="ZIP / Postal code"
                          size="sm"
                          value={shippingAddressForm.postalCode || addr?.postalCode || ''}
                          onChange={(e) => setShippingAddressForm(prev => ({ ...prev, postalCode: e.target.value }))}
                          onBlur={saveAddress}
                        />
                        <Input
                          placeholder="Country"
                          size="sm"
                          value={shippingAddressForm.country || addr?.country || ''}
                          onChange={(e) => setShippingAddressForm(prev => ({ ...prev, country: e.target.value }))}
                          onBlur={saveAddress}
                        />
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}

          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditEvent} disabled={!editName.trim() || !editStartDate}>
              Save Changes
            </Button>
          </div>
        </Modal>

        {/* Delete Event Modal */}
        <Modal
          opened={showDeleteDialog}
          onClose={() => setShowDeleteDialog(false)}
          title="Delete Event?"
        >
          <p className="text-base-content/60 mb-4 text-sm">
            This will delete the event. Associated wishlists will be archived for 3 days before
            permanent deletion.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteEvent}>
              Delete
            </Button>
          </div>
        </Modal>

        {/* Manage Wishlists Modal (Selected Users Mode Only) */}
        <Modal
          opened={showManageWishlistsDialog}
          onClose={() => {
            setShowManageWishlistsDialog(false);
            setSelectedUserId(null);
          }}
          title="Manage Event Wishlists"
          size="lg"
        >
          <div className="space-y-6">
            {/* Add User Section */}
            <div className="space-y-3">
              <Label>Add Member Wishlist</Label>
              <p className="text-sm text-base-content/60">
                Select a group member to create a wishlist for this event
              </p>
              <div className="flex gap-2">
                <select
                  className="select flex-1"
                  value={selectedUserId || ''}
                  onChange={(e) => setSelectedUserId(e.target.value || null)}
                >
                  <option value="">Select a member</option>
                  {event && 'members' in event && event.members
                    ? event.members
                        .filter((member: any) => {
                          return !wishlists?.some((w: any) => w.owner.id === member.id);
                        })
                        .map((member: any) => (
                          <option key={member.id} value={member.id}>
                            {member.perGroupDisplayName || member.displayName}
                          </option>
                        ))
                    : null}
                </select>
                <Button
                  onClick={handleAddUserWishlist}
                  disabled={!selectedUserId || addUserWishlist.isPending}
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  Add
                </Button>
              </div>
            </div>

            {/* Current Wishlists Section */}
            <div className="space-y-3 border-t border-base-300 pt-4">
              <Label>Current Wishlists ({wishlists?.length || 0})</Label>
              <div className="max-h-96 space-y-2 overflow-y-auto rounded-lg border border-base-300 p-3">
                {wishlists && wishlists.length > 0 ? (
                  wishlists.map((wishlist: any) => (
                    <div
                      key={wishlist.id}
                      className="flex items-center justify-between rounded-lg border border-base-300 bg-base-200/30 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={wishlist.ownerEffectiveAvatarUrl}
                          alt={wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName}
                          fallback={(wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName || '?').charAt(0).toUpperCase()}
                          className="h-8 w-8"
                        />
                        <div>
                          <p className="text-sm font-medium text-base-content">
                            {wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName}
                          </p>
                          <p className="text-xs text-base-content/60">
                            {wishlist.totalItems || 0} items
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          handleRemoveUserWishlist(
                            wishlist.owner.id,
                            wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName
                          )
                        }
                        disabled={removeUserWishlist.isPending}
                      >
                        <UserMinus className="h-4 w-4 text-error" />
                      </Button>
                    </div>
                  ))
                ) : (
                  <p className="py-8 text-center text-sm text-base-content/60">
                    No wishlists yet
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowManageWishlistsDialog(false);
                  setSelectedUserId(null);
                }}
              >
                Done
              </Button>
            </div>
          </div>
        </Modal>

        {/* Add Item Dialog for Single Shared Lists */}
        <Modal
          opened={showAddItemDialog}
          onClose={() => setShowAddItemDialog(false)}
          title="Add New Item"
          size="xl"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Add an item to this shared wishlist
            </Text>

            <div className="space-y-3">
              {/* Thumbnail - horizontal rectangle */}
              <div
                className={`relative flex h-40 w-full cursor-pointer items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                  isDraggingNewItem
                    ? 'border-primary bg-primary/10'
                    : 'border-base-content/25 hover:border-primary/50'
                }`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingNewItem(true);
                }}
                onDragLeave={() => setIsDraggingNewItem(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingNewItem(false);
                  const file = e.dataTransfer.files[0];
                  if (file && file.type.startsWith('image/')) {
                    handleImageUploadForNewItem(file);
                  }
                }}
                onClick={() => document.getElementById('newItemImageUpload')?.click()}
              >
                {newItem.thumbnailUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={newItem.thumbnailUrl}
                      alt="Thumbnail"
                      className="h-full w-full rounded-lg object-cover"
                    />
                    <button
                      className="bg-error text-error-content hover:bg-error/90 absolute top-1 right-1 rounded-full p-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        setNewItem({ ...newItem, thumbnailUrl: '' });
                      }}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-base-content/60">
                    <ImageIcon className="h-6 w-6" />
                    <p className="text-sm">Drop or click to add image</p>
                  </div>
                )}
              </div>
              <input
                id="newItemImageUpload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageUploadForNewItem(file);
                }}
              />

              {/* Form Fields */}
              <div>
                <Label htmlFor="itemName">Item Name *</Label>
                <Input
                  id="itemName"
                  size="sm"
                  value={newItem.name}
                  onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                  placeholder="e.g., Wireless Headphones"
                  onEnterSubmit={() => newItem.name.trim() && handleAddItem()}
                />
              </div>
              <div>
                <Label htmlFor="itemUrl">URL</Label>
                <div className="flex gap-2">
                  <Input
                    id="itemUrl"
                    size="sm"
                    value={newItem.url}
                    onChange={(e) => setNewItem({ ...newItem, url: e.target.value })}
                    placeholder="https://..."
                    className="flex-1"
                    onEnterSubmit={() => newItem.name.trim() && handleAddItem()}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleFetchMetadataForNewItem}
                    disabled={!newItem.url || isFetchingMetadata}
                    title="Fetch details from URL"
                  >
                    {isFetchingMetadata ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="itemPrice">Price</Label>
                  <Input
                    id="itemPrice"
                    size="sm"
                    type="number"
                    step="0.01"
                    value={newItem.price}
                    onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                    placeholder="0.00"
                    onEnterSubmit={() => newItem.name.trim() && handleAddItem()}
                  />
                </div>
                <div>
                  <Label htmlFor="itemQuantity">Quantity</Label>
                  <Input
                    id="itemQuantity"
                    size="sm"
                    type="number"
                    min="1"
                    value={newItem.quantity}
                    onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                    placeholder="1"
                    onEnterSubmit={() => newItem.name.trim() && handleAddItem()}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label htmlFor="itemPriority">Priority</Label>
                  <Select
                    id="itemPriority"
                    size="sm"
                    value={newItem.priority}
                    onChange={(e) =>
                      setNewItem({ ...newItem, priority: e.target.value as 'LOW' | 'MEDIUM' | 'HIGH' })
                    }
                    data={[
                      { value: 'LOW', label: 'Low' },
                      { value: 'MEDIUM', label: 'Medium' },
                      { value: 'HIGH', label: 'High' },
                    ]}
                  />
                </div>
                <div>
                  <Label htmlFor="itemSize">Size</Label>
                  <Input
                    id="itemSize"
                    size="sm"
                    value={newItem.size}
                    onChange={(e) => setNewItem({ ...newItem, size: e.target.value })}
                    placeholder="e.g., XL"
                    onEnterSubmit={() => newItem.name.trim() && handleAddItem()}
                  />
                </div>
                <div>
                  <Label htmlFor="itemColor">Color</Label>
                  <ColorPicker
                    id="itemColor"
                    size="sm"
                    value={newItem.color}
                    onChange={(value) => setNewItem({ ...newItem, color: value })}
                    hexValue={newItem.colorHex}
                    onHexChange={(hex) => setNewItem({ ...newItem, colorHex: hex })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="itemNotes">Notes</Label>
                <Textarea
                  id="itemNotes"
                  size="sm"
                  value={newItem.notes}
                  onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })}
                  placeholder="Any additional details..."
                  rows={2}
                />
              </div>
            </div>

            <div className="mt-4 flex items-center justify-end gap-4">
              <Group justify="end" className="shrink-0">
                <Button variant="outline" onClick={() => setShowAddItemDialog(false)}>
                  Cancel
                </Button>
                <Button onClick={handleAddItem} disabled={!newItem.name.trim() || createItem.isPending}>
                  {createItem.isPending ? 'Adding...' : 'Add Item'}
                </Button>
              </Group>
            </div>
          </Stack>
        </Modal>

        {/* Edit Item Dialog for Single Shared Lists */}
        <Modal
          opened={showEditItemDialog}
          onClose={() => setShowEditItemDialog(false)}
          title="Edit Item"
          size="xl"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Update the details of this item
            </Text>

            <div className="space-y-3">
              {/* Thumbnail - horizontal rectangle */}
              <div
                className={`relative flex h-40 w-full cursor-pointer items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                  isDraggingEditItem
                    ? 'border-primary bg-primary/10'
                    : 'border-base-content/25 hover:border-primary/50'
                }`}
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingEditItem(true);
                }}
                onDragLeave={() => setIsDraggingEditItem(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingEditItem(false);
                  const file = e.dataTransfer.files[0];
                  if (file && file.type.startsWith('image/')) {
                    handleImageUploadForEditItem(file);
                  }
                }}
                onClick={() => document.getElementById('editItemImageUpload')?.click()}
              >
                {editItemData.thumbnailUrl ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={editItemData.thumbnailUrl}
                      alt="Thumbnail"
                      className="h-full w-full rounded-lg object-cover"
                    />
                    <button
                      className="bg-error text-error-content hover:bg-error/90 absolute top-1 right-1 rounded-full p-1"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditItemData({ ...editItemData, thumbnailUrl: '' });
                      }}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </>
                ) : (
                  <div className="flex items-center gap-2 text-base-content/60">
                    <ImageIcon className="h-6 w-6" />
                    <p className="text-sm">Drop or click to add image</p>
                  </div>
                )}
              </div>
              <input
                id="editItemImageUpload"
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleImageUploadForEditItem(file);
                }}
              />

              {/* Form Fields */}
              <div>
                <Label htmlFor="editItemName">Item Name *</Label>
                <Input
                  id="editItemName"
                  size="sm"
                  value={editItemData.name}
                  onChange={(e) => setEditItemData({ ...editItemData, name: e.target.value })}
                  placeholder="e.g., Wireless Headphones"
                  onEnterSubmit={() => editItemData.name.trim() && handleEditItem()}
                />
              </div>
              <div>
                <Label htmlFor="editItemUrl">URL</Label>
                <div className="flex gap-2">
                  <Input
                    id="editItemUrl"
                    size="sm"
                    value={editItemData.url}
                    onChange={(e) => setEditItemData({ ...editItemData, url: e.target.value })}
                    placeholder="https://..."
                    className="flex-1"
                    onEnterSubmit={() => editItemData.name.trim() && handleEditItem()}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleFetchMetadataForEditItem}
                    disabled={!editItemData.url || isFetchingEditMetadata}
                    title="Fetch details from URL"
                  >
                    {isFetchingEditMetadata ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <RefreshCw className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="editItemPrice">Price</Label>
                  <Input
                    id="editItemPrice"
                    size="sm"
                    type="number"
                    step="0.01"
                    value={editItemData.price}
                    onChange={(e) => setEditItemData({ ...editItemData, price: e.target.value })}
                    placeholder="0.00"
                    onEnterSubmit={() => editItemData.name.trim() && handleEditItem()}
                  />
                </div>
                <div>
                  <Label htmlFor="editItemQuantity">Quantity</Label>
                  <Input
                    id="editItemQuantity"
                    size="sm"
                    type="number"
                    min="1"
                    value={editItemData.quantity}
                    onChange={(e) => setEditItemData({ ...editItemData, quantity: e.target.value })}
                    placeholder="1"
                    onEnterSubmit={() => editItemData.name.trim() && handleEditItem()}
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <Label htmlFor="editItemPriority">Priority</Label>
                  <Select
                    id="editItemPriority"
                    size="sm"
                    value={editItemData.priority}
                    onChange={(e) =>
                      setEditItemData({ ...editItemData, priority: e.target.value as 'LOW' | 'MEDIUM' | 'HIGH' })
                    }
                    data={[
                      { value: 'LOW', label: 'Low' },
                      { value: 'MEDIUM', label: 'Medium' },
                      { value: 'HIGH', label: 'High' },
                    ]}
                  />
                </div>
                <div>
                  <Label htmlFor="editItemSize">Size</Label>
                  <Input
                    id="editItemSize"
                    size="sm"
                    value={editItemData.size}
                    onChange={(e) => setEditItemData({ ...editItemData, size: e.target.value })}
                    placeholder="e.g., XL"
                    onEnterSubmit={() => editItemData.name.trim() && handleEditItem()}
                  />
                </div>
                <div>
                  <Label htmlFor="editItemColor">Color</Label>
                  <ColorPicker
                    id="editItemColor"
                    size="sm"
                    value={editItemData.color}
                    onChange={(value) => setEditItemData({ ...editItemData, color: value })}
                    hexValue={editItemData.colorHex}
                    onHexChange={(hex) => setEditItemData({ ...editItemData, colorHex: hex })}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="editItemNotes">Notes</Label>
                <Textarea
                  id="editItemNotes"
                  size="sm"
                  value={editItemData.notes}
                  onChange={(e) => setEditItemData({ ...editItemData, notes: e.target.value })}
                  placeholder="Any additional details..."
                  rows={2}
                />
              </div>
            </div>

            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowEditItemDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleEditItem} disabled={!editItemData.name.trim() || updateItem.isPending}>
                {updateItem.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </Group>
          </Stack>
        </Modal>

        {/* Delete Item Confirmation Dialog */}
        <Modal
          opened={showDeleteItemDialog}
          onClose={() => setShowDeleteItemDialog(false)}
          title="Delete Item"
          size="sm"
        >
          <Stack gap="md">
            <Text size="sm">
              Are you sure you want to delete <strong>{itemToDelete?.name}</strong>? This action cannot be undone.
            </Text>
            <Group justify="end">
              <Button variant="outline" onClick={() => setShowDeleteItemDialog(false)}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDeleteItem} disabled={deleteItem.isPending}>
                {deleteItem.isPending ? 'Deleting...' : 'Delete'}
              </Button>
            </Group>
          </Stack>
        </Modal>

        {/* Confirm Modal */}
        {ConfirmModalComponent}

        {/* Collaborators Dialog for Single Shared Lists - Group Member Selection */}
        <Modal
          opened={showCollaboratorsDialog}
          onClose={() => setShowCollaboratorsDialog(false)}
          title="Manage Collaborators"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Select group members who can add, edit, and organize items on this shared list.
            </Text>

            <div className="py-2">
              {(() => {
                // Get group members excluding current user (owner)
                const otherMembers = event?.members?.filter((member: any) => member.id !== session?.user?.id) ?? [];
                const collaboratorIds = new Set(event?.collaborators?.map((c: any) => c.id) || []);

                return otherMembers.length > 0 ? (
                  <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-base-300 p-3">
                    {otherMembers.map((member: any) => {
                      const isCollaborator = collaboratorIds.has(member.id);
                      return (
                        <Checkbox
                          key={member.id}
                          checked={isCollaborator}
                          onChange={(e) => {
                            if (e.currentTarget.checked) {
                              addEventCollaborator.mutate({ eventId, userId: member.id });
                            } else {
                              removeEventCollaborator.mutate({ eventId, userId: member.id });
                            }
                          }}
                          disabled={addEventCollaborator.isPending || removeEventCollaborator.isPending}
                          label={
                            <div className="flex items-center gap-2">
                              <Avatar
                                src={member.perGroupAvatarUrl || member.avatarUrl}
                                alt={member.perGroupDisplayName || member.displayName}
                                size="sm"
                                className="h-6 w-6"
                              />
                              <span className="text-sm text-base-content">
                                {member.perGroupDisplayName || member.displayName}
                              </span>
                            </div>
                          }
                        />
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-lg border border-base-300 p-4 text-center">
                    <p className="text-sm text-base-content/60">No other group members yet</p>
                    <p className="text-xs text-base-content/40 mt-1">
                      Invite people to this group first, then you can add them as collaborators
                    </p>
                  </div>
                );
              })()}
              {(event?.collaborators?.length ?? 0) > 0 && (
                <p className="text-xs text-base-content/60 mt-3">
                  {event?.collaborators?.length} collaborator{(event?.collaborators?.length ?? 0) !== 1 ? 's' : ''} selected
                </p>
              )}
            </div>

            <Group justify="end" className="mt-2">
              <Button onClick={() => setShowCollaboratorsDialog(false)}>Done</Button>
            </Group>
          </Stack>
        </Modal>

        {/* Group Dib Dialogs for inline items */}
        <StartGroupDibDialog
          isOpen={showStartGroupDibDialog}
          onClose={() => {
            setShowStartGroupDibDialog(false);
            setSelectedGroupDibItem(null);
          }}
          itemId={selectedGroupDibItem?.id || ''}
          itemName={selectedGroupDibItem?.name || ''}
          itemPrice={selectedGroupDibItem?.price ? Number(selectedGroupDibItem.price) : null}
          groupMemberCount={groupMemberCount}
          onSuccess={handleGroupDibSuccess}
        />

        <JoinGroupDibDialog
          isOpen={showJoinGroupDibDialog}
          onClose={() => {
            setShowJoinGroupDibDialog(false);
            setSelectedGroupDibItem(null);
          }}
          itemId={selectedGroupDibItem?.id || ''}
          itemName={selectedGroupDibItem?.name || ''}
          shareAmount={selectedGroupDibItem ? getUserShareAmount(selectedGroupDibItem) : null}
          onSuccess={handleGroupDibSuccess}
        />

        <LeaveGroupDibDialog
          isOpen={showLeaveGroupDibDialog}
          onClose={() => {
            setShowLeaveGroupDibDialog(false);
            setSelectedGroupDibItem(null);
          }}
          itemId={selectedGroupDibItem?.id || ''}
          itemName={selectedGroupDibItem?.name || ''}
          onSuccess={handleGroupDibSuccess}
        />

        <GroupDibSettingsDialog
          isOpen={showGroupDibSettingsDialog}
          onClose={() => {
            setShowGroupDibSettingsDialog(false);
            setSelectedGroupDibItem(null);
          }}
          itemId={selectedGroupDibItem?.id || ''}
          itemName={selectedGroupDibItem?.name || ''}
          groupDibDetails={
            groupDibDetails
              ? {
                  targetParticipants: groupDibDetails.targetParticipants,
                  currentParticipants: groupDibDetails.currentParticipants,
                  allowFlexibleContributions: groupDibDetails.allowFlexibleContributions,
                  deadline: groupDibDetails.deadline ?? null,
                  participants: groupDibDetails.participants.map((p: any) => ({
                    userId: p.userId,
                    displayName: p.displayName,
                    avatarUrl: p.avatarUrl,
                    contributionAmount: p.contributionAmount,
                    participantSettled: p.participantSettled,
                    isCurrentUser: p.isCurrentUser,
                    type: p.type,
                  })),
                  baseShare: groupDibDetails.baseShare,
                  unallocated: groupDibDetails.unallocated,
                  itemPrice: groupDibDetails.itemPrice,
                }
              : null
          }
          isInitiator={selectedGroupDibItem ? isUserGroupDibInitiator(selectedGroupDibItem) : false}
          onSuccess={handleGroupDibSuccess}
        />
      </div>
    </AppLayout>
  );
}
