'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { EventNameInput } from '@/shared/components/EventNameInput';
import { SpendingRatioBar } from '@/shared/components/SpendingRatioBar';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import { WishlistGridCard } from '@/shared/components/WishlistGridCard';
import { useWishlistVisits } from '@/lib/hooks/useWishlistVisits';
import { WishlistItemCard, type WishlistItemData } from '@/shared/components/wishlist/WishlistItemCard';
import { MobileItemImage } from '@/shared/components/wishlist/MobileItemImage';
import { GiftInfoSection } from '@/shared/components/GiftInfoSection';
import { ItemListControls, type SortBy } from '@/shared/components/ItemListControls';
import { AutoPanScroll } from '@/shared/components/AutoPanScroll';
import {
  StartGroupDibDialog,
  JoinGroupDibDialog,
  LeaveGroupDibDialog,
  GroupDibSettingsDialog,
} from '@/shared/components/GroupDibDialog';
import { GroupDibOnboardingModal } from '@/shared/components/GroupDibOnboardingModal';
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
  Menu,
  ImageLightbox,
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
  UserCheck,
  MoreVertical,
  Pencil,
  Ruler,
  Paintbrush,
  Package,
  ExternalLink,
  Expand,
  Info,
} from 'lucide-react';
import { useItemReactions } from '@/shared/hooks/useItemReactions';
import { ItemReactionBar } from '@/shared/components/ItemReactionBar';
import { useItemComments } from '@/shared/hooks/useItemComments';
import { InlineCommentsSection } from '@/shared/components/comments';
import { useDibActions, type WishlistItemWithDibs } from '@/shared/hooks/useDibActions';
import { useDragAndDrop } from '@/shared/hooks/useDragAndDrop';
import { useUrlMetadata } from '@/shared/hooks/useUrlMetadata';
import { DndContext, DragOverlay, closestCenter } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { PriorityRegion } from '@/shared/components/PriorityRegion';
import { DraggableItemCard } from '@/shared/components/DraggableItemCard';
import { ItemPriority } from '@/shared/types/item-priority';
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

  // Track wishlist visits for "new items" indicator
  const { hasNewItemsSince, recordVisit } = useWishlistVisits();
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
  const updateShippingAddress = trpc.wishlist.updateShippingAddress.useMutation();
  const updateGiftPreferences = trpc.wishlist.updateGiftPreferences.useMutation();
  const renameWishlist = trpc.wishlist.rename.useMutation({
    onSuccess: () => {
      utils.event.getById.invalidate({ id: eventId });
      notifications.success('List renamed');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });

  // Recipient mutations for single shared lists (users who can't see dibs)
  const addEventRecipient = trpc.wishlistRecipient.addEventRecipient.useMutation({
    onSuccess: () => {
      utils.event.getById.invalidate({ id: eventId });
      notifications.success('Recipient added!');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });
  const removeEventRecipient = trpc.wishlistRecipient.removeEventRecipient.useMutation({
    onSuccess: () => {
      utils.event.getById.invalidate({ id: eventId });
      notifications.success('Recipient removed');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });

  // Check if this is a single shared list event
  const isSingleSharedList = event?.listMode === 'SINGLE_SHARED_LIST';
  const sharedWishlistId = event?.sharedWishlistId;

  // Fetch items for single shared list events
  const { data: sharedListData, isLoading: itemsLoading, refetch: refetchItems } = trpc.item.listByWishlist.useQuery(
    { wishlistId: sharedWishlistId! },
    { enabled: isSingleSharedList && !!sharedWishlistId }
  );
  const sharedListItems = sharedListData?.items;
  const isRecipientOfSharedList = sharedListData?.isRecipient ?? false;

  // Fetch wishlist details for settings (description, settings, etc.)
  const { data: sharedWishlist } = trpc.wishlist.getById.useQuery(
    { id: sharedWishlistId! },
    { enabled: isSingleSharedList && !!sharedWishlistId }
  );

  // Get item IDs for fetching comment previews and reaction summaries
  const sharedListItemIds = useMemo(() => sharedListItems?.map((item: any) => item.id) || [], [sharedListItems]);

  // Get groupId from event
  const groupId = event?.group?.id;

  // Reactions hook for SINGLE_SHARED_LIST mode
  const {
    reactionSummaries,
    toggleReaction: handleToggleReaction,
    isToggling: isTogglingReaction,
  } = useItemReactions({
    itemIds: sharedListItemIds,
    groupId,
    enabled: isSingleSharedList && sharedListItemIds.length > 0 && !!groupId,
  });

  // Comments hook for SINGLE_SHARED_LIST mode
  const {
    commentPreviews,
    unreadCounts,
    getCommentsForItem,
    expandedComments,
    toggleExpandComments,
    currentExpandedItemId,
    getInputText,
    setInputText,
    getShareWithOwner,
    setShareWithOwner,
    getReplyTarget,
    startReply,
    cancelReply,
    editingCommentId,
    editCommentText,
    startEditComment,
    saveEditComment,
    cancelEditComment,
    setEditCommentText,
    submitComment,
    deleteComment: handleDeleteComment,
    getDisplayLimit,
    loadMoreComments,
    shakeCommentInput,
    hasDraftComment,
    isSubmitting: isSubmittingComment,
    isDeleting: isDeletingComment,
    isUpdating: isUpdatingComment,
    refetchCommentPreviews,
    refetchUnreadCounts,
    refetchInlineComments,
  } = useItemComments({
    itemIds: sharedListItemIds,
    groupId,
    wishlistOwnerId: event?.createdById ?? undefined,
    enabled: isSingleSharedList && sharedListItemIds.length > 0 && !!groupId,
  });

  // Dib actions hook for inline items
  const handleDibSuccess = useCallback(() => {
    refetchItems();
    refetchWishlists();
  }, [refetchItems, refetchWishlists]);

  const {
    callDibs: hookCallDibs,
    undoDibs: hookUndoDibs,
    selectedGroupDibItem: hookSelectedGroupDibItem,
    showStartGroupDibDialog: hookShowStartGroupDibDialog,
    showJoinGroupDibDialog: hookShowJoinGroupDibDialog,
    showLeaveGroupDibDialog: hookShowLeaveGroupDibDialog,
    showGroupDibSettingsDialog: hookShowGroupDibSettingsDialog,
    openStartGroupDib,
    openJoinGroupDib,
    openLeaveGroupDib,
    openGroupDibSettings,
    closeGroupDibDialogs,
    handleGroupDibSuccess: hookHandleGroupDibSuccess,
    showQuantitySelector,
    quantitySelectorItem,
    selectedQuantity,
    setSelectedQuantity,
    openQuantitySelector,
    closeQuantitySelector,
    confirmQuantityDib,
    showUndoConfirm,
    pendingUndoItem,
    openUndoConfirm,
    confirmUndoDibs,
    cancelUndoDibs,
    showConfetti,
    confettiKey,
    confettiButtonRect,
    triggerConfetti,
    showGroupDibOnboarding,
    handleOnboardingComplete,
    isDibbing,
    isUndoing,
    helpers: dibHelpers,
  } = useDibActions({
    onSuccess: handleDibSuccess,
    currentUserEmail: session?.user?.email ?? undefined,
  });

  // Aliases for backward compatibility with existing code
  const selectedGroupDibItem = hookSelectedGroupDibItem as WishlistItemData | null;
  const showStartGroupDibDialog = hookShowStartGroupDibDialog;
  const showJoinGroupDibDialog = hookShowJoinGroupDibDialog;
  const showLeaveGroupDibDialog = hookShowLeaveGroupDibDialog;
  const showGroupDibSettingsDialog = hookShowGroupDibSettingsDialog;
  const handleGroupDibSuccess = hookHandleGroupDibSuccess;

  // Group member count for group dib dialogs (use event recipients or group members)
  const groupMemberCount = event?.members?.length || event?.recipients?.length || 2;

  // Fetch group dib details for settings dialog
  const { data: groupDibDetails } = trpc.dib.getGroupDibDetails.useQuery(
    { itemId: selectedGroupDibItem?.id || '' },
    { enabled: !!selectedGroupDibItem && showGroupDibSettingsDialog }
  );

  // Sorting and filtering state for single shared lists
  const [sortBy, setSortBy] = useState<SortBy>('priority');
  const [hideClaimedItems, setHideClaimedItems] = useState(false);

  // Store button rect for confetti when using multi-quantity selector
  const [pendingConfettiButtonRect, setPendingConfettiButtonRect] = useState<DOMRect | undefined>(undefined);

  // Helper to check if item is fully claimed
  const isItemFullyClaimed = useCallback((item: unknown) => {
    return dibHelpers.isItemFullyClaimed(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  // Filter function for hiding claimed items
  const filterItem = useCallback(
    (item: { id: string; [key: string]: unknown }) => {
      if (hideClaimedItems && isItemFullyClaimed(item)) {
        return false;
      }
      return true;
    },
    [hideClaimedItems, isItemFullyClaimed]
  );

  // Sort function based on selected sort option
  const sortItemsFn = useCallback(
    (a: { price?: number | null; sortOrder: number; [key: string]: unknown }, b: { price?: number | null; sortOrder: number; [key: string]: unknown }) => {
      if (sortBy === 'priority') {
        return a.sortOrder - b.sortOrder;
      } else if (sortBy === 'price-low') {
        return (a.price || 0) - (b.price || 0);
      } else if (sortBy === 'price-high') {
        return (b.price || 0) - (a.price || 0);
      }
      return 0;
    },
    [sortBy]
  );

  // Wrapper for calling dibs that also triggers confetti
  const handleCallDibs = useCallback(async (itemId: string, quantity?: number, buttonRect?: DOMRect) => {
    try {
      await hookCallDibs(itemId, quantity);
      // Trigger confetti after successful dib from button position
      triggerConfetti(buttonRect);
    } catch {
      // Error is already handled by hookCallDibs
    }
  }, [hookCallDibs, triggerConfetti]);

  // Handle dib button click - show selector for multi-quantity items
  const handleDibButtonClick = useCallback((item: WishlistItemData, buttonRect?: DOMRect) => {
    const availableQty = dibHelpers.getAvailableQuantity(item as WishlistItemWithDibs);

    // If item is fully claimed, don't allow dib
    if (availableQty === 0) {
      return;
    }

    if (availableQty === 1) {
      // Single item or only 1 remaining - dib immediately
      handleCallDibs(item.id, 1, buttonRect);
    } else {
      // Multi-quantity - show selector (store button rect for later confetti)
      setPendingConfettiButtonRect(buttonRect);
      openQuantitySelector(item as WishlistItemWithDibs);
    }
  }, [dibHelpers, handleCallDibs, openQuantitySelector]);

  // Callback to collapse comments when drag starts
  const handleDragStartCallback = useCallback(() => {
    if (currentExpandedItemId) {
      toggleExpandComments(currentExpandedItemId);
    }
  }, [currentExpandedItemId, toggleExpandComments]);

  // Drag-and-drop hook for single shared list items
  const {
    sensors,
    activeItemId,
    activeItem,
    handleDragStart,
    handleDragEnd,
    handleDragCancel,
    handleDragOver,
    sortedItems,
    itemsByPriority,
    hasMixedPriorities,
  } = useDragAndDrop({
    wishlistId: sharedWishlistId || '',
    items: sharedListItems as Array<{ id: string; priority: ItemPriority; sortOrder: number; [key: string]: unknown }> | undefined,
    enabled: isSingleSharedList && !!sharedWishlistId,
    onReorderSuccess: refetchItems,
    filterItem,
    sortItems: sortItemsFn,
    onDragStart: handleDragStartCallback,
  });

  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editDialogScrollTarget, setEditDialogScrollTarget] = useState<string | null>(null);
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
  // isFetchingMetadata state is now managed by useUrlMetadata hook (isFetchingNewItemMetadata)
  const [isDraggingNewItem, setIsDraggingNewItem] = useState(false);
  const [newItemLightboxOpen, setNewItemLightboxOpen] = useState(false);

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
  // isFetchingEditMetadata state is now managed by useUrlMetadata hook (isFetchingEditItemMetadata)
  const [isDraggingEditItem, setIsDraggingEditItem] = useState(false);
  const [editItemLightboxOpen, setEditItemLightboxOpen] = useState(false);

  // Refs for URL auto-fetch on blur
  const newItemUrlOnFocusRef = useRef<string>('');
  const newItemUrlFocusedRef = useRef(false);
  const editItemUrlOnFocusRef = useRef<string>('');
  const editItemUrlFocusedRef = useRef(false);

  // URL metadata hooks for new item and edit item
  // These handle URL expansion (a.co -> amazon.com) and OpenGraph metadata fetching
  const {
    fetchMetadata: fetchNewItemMetadata,
    cancelFetch: cancelNewItemFetch,
    isFetching: isFetchingNewItemMetadata,
    priceNotFound: newItemPriceNotFound,
    clearPriceNotFound: clearNewItemPriceNotFound,
  } = useUrlMetadata({
    onUrlExpanded: (url) => setNewItem((prev) => ({ ...prev, url })),
    onMetadataFetched: (data) => {
      setNewItem((prev) => ({
        ...prev,
        name: prev.name || data.title || prev.name,
        thumbnailUrl: data.image || prev.thumbnailUrl,
        price: prev.price || (data.price !== undefined ? String(data.price) : prev.price),
      }));
    },
  });

  const {
    fetchMetadata: fetchEditItemMetadata,
    cancelFetch: cancelEditItemFetch,
    isFetching: isFetchingEditItemMetadata,
    priceNotFound: editItemPriceNotFound,
    clearPriceNotFound: clearEditItemPriceNotFound,
  } = useUrlMetadata({
    onUrlExpanded: (url) => setEditItemData((prev) => ({ ...prev, url })),
    onMetadataFetched: (data) => {
      setEditItemData((prev) => ({
        ...prev,
        name: prev.name || data.title || prev.name,
        thumbnailUrl: prev.thumbnailUrl || data.image || prev.thumbnailUrl,
        price: prev.price || (data.price !== undefined ? String(data.price) : prev.price),
      }));
    },
  });

  // Delete Item confirmation state
  const [itemToDelete, setItemToDelete] = useState<any | null>(null);
  const [showDeleteItemDialog, setShowDeleteItemDialog] = useState(false);

  // List management state for single shared lists
  const [showRecipientsDialog, setShowRecipientsDialog] = useState(false);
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
    specialInstructions: '',
  });

  const { ConfirmModalComponent, openConfirmModal } = useConfirmModal();

  // Scroll to target section when edit dialog opens
  useEffect(() => {
    if (showEditDialog && editDialogScrollTarget) {
      // Small delay to let the modal render
      const timeout = setTimeout(() => {
        const element = document.getElementById(editDialogScrollTarget);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
        setEditDialogScrollTarget(null);
      }, 100);
      return () => clearTimeout(timeout);
    }
  }, [showEditDialog, editDialogScrollTarget]);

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

  // Helper to get unread count for an item
  const getUnreadCount = (itemId: string): number => {
    return unreadCounts?.[itemId] || 0;
  };

  // Helper to get relative time string
  const getRelativeTime = (date: Date | string): string => {
    return formatRelativeTime(new Date(date));
  };

  const handleEditEvent = async () => {
    const startDateValue = inputValueToDate(editStartDate);
    const endDateValue = editEndDate ? inputValueToDate(editEndDate) : undefined;

    if (!event || !startDateValue) return;
    try {
      // Update event details
      await updateEvent.mutateAsync({
        id: eventId,
        name: editName,
        description: editDescription || undefined,
        icon: editIcon || undefined,
        startDate: startDateValue,
        endDate: endDateValue,
        confettiStyle: editConfettiStyle,
      });

      // Save shared wishlist settings if this is a single shared list
      if (isSingleSharedList && sharedWishlistId) {
        // Save shipping address
        const hasAnyAddressValue = Object.values(shippingAddressForm).some(v => v.trim());
        await updateShippingAddress.mutateAsync({
          wishlistId: sharedWishlistId,
          shippingAddress: hasAnyAddressValue ? shippingAddressForm : null,
        });

        // Save gift preferences
        await updateGiftPreferences.mutateAsync({
          wishlistId: sharedWishlistId,
          giftPreferences: giftPreferencesForm.trim() || null,
        });
      }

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

  const openEditDialog = (scrollTarget?: string) => {
    if (event) {
      setEditName(event.name);
      setEditDescription(event.description || '');
      setEditIcon(event.icon || '🎁');
      // Parse dates - they're stored as UTC, keep them as-is
      setEditStartDate(dateToInputValue(event.startDate));
      setEditEndDate(event.endDate ? dateToInputValue(event.endDate) : '');
      setEditConfettiStyle((event as any).confettiStyle || ConfettiStyle.CONFETTI_MULTI);
      // Initialize shipping address form with server values
      const addr = sharedWishlist?.shippingAddress;
      setShippingAddressForm({
        name: addr?.name || '',
        street1: addr?.street1 || '',
        street2: addr?.street2 || '',
        city: addr?.city || '',
        state: addr?.state || '',
        postalCode: addr?.postalCode || '',
        country: addr?.country || '',
        specialInstructions: addr?.specialInstructions || '',
      });
      setGiftPreferencesForm(sharedWishlist?.giftPreferences || '');
      setEditDialogScrollTarget(scrollTarget || null);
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
  // Now uses the useUrlMetadata hook which handles URL expansion and metadata fetching
  const handleFetchMetadataForNewItem = async (silent = false) => {
    if (!newItem.url) return;
    const result = await fetchNewItemMetadata(newItem.url, { silent });
    if (result && !silent) {
      notifications.success('Fetched item details from URL!');
    } else if (!result && !silent) {
      notifications.error('Could not fetch details from URL');
    }
  };

  // URL field handlers for new item - auto-fetch on blur
  const handleNewItemUrlFocus = useCallback(() => {
    newItemUrlFocusedRef.current = true;
    newItemUrlOnFocusRef.current = newItem.url;
    // Cancel any in-flight fetch if user clicks back into URL field
    if (isFetchingNewItemMetadata) {
      cancelNewItemFetch();
    }
  }, [newItem.url, isFetchingNewItemMetadata, cancelNewItemFetch]);

  const handleNewItemUrlBlur = useCallback(() => {
    newItemUrlFocusedRef.current = false;
    const urlChanged = newItem.url !== newItemUrlOnFocusRef.current;
    const hasValidUrl = newItem.url && newItem.url.trim().length > 0;

    if (urlChanged && hasValidUrl && !isFetchingNewItemMetadata) {
      // Small delay to allow click on manual fetch button to take precedence
      setTimeout(() => {
        if (!newItemUrlFocusedRef.current) {
          fetchNewItemMetadata(newItem.url, { silent: true });
        }
      }, 100);
    }
  }, [newItem.url, isFetchingNewItemMetadata, fetchNewItemMetadata]);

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
  // Now uses the useUrlMetadata hook which handles URL expansion and metadata fetching
  const handleFetchMetadataForEditItem = async (silent = false) => {
    if (!editItemData.url) return;
    const result = await fetchEditItemMetadata(editItemData.url, { silent });
    if (result && !silent) {
      notifications.success('Fetched item details from URL!');
    } else if (!result && !silent) {
      notifications.error('Could not fetch details from URL');
    }
  };

  // URL field handlers for edit item - auto-fetch on blur
  const handleEditItemUrlFocus = useCallback(() => {
    editItemUrlFocusedRef.current = true;
    editItemUrlOnFocusRef.current = editItemData.url;
    // Cancel any in-flight fetch if user clicks back into URL field
    if (isFetchingEditItemMetadata) {
      cancelEditItemFetch();
    }
  }, [editItemData.url, isFetchingEditItemMetadata, cancelEditItemFetch]);

  const handleEditItemUrlBlur = useCallback(() => {
    editItemUrlFocusedRef.current = false;
    const urlChanged = editItemData.url !== editItemUrlOnFocusRef.current;
    const hasValidUrl = editItemData.url && editItemData.url.trim().length > 0;

    if (urlChanged && hasValidUrl && !isFetchingEditItemMetadata) {
      // Small delay to allow click on manual fetch button to take precedence
      setTimeout(() => {
        if (!editItemUrlFocusedRef.current) {
          fetchEditItemMetadata(editItemData.url, { silent: true });
        }
      }, 100);
    }
  }, [editItemData.url, isFetchingEditItemMetadata, fetchEditItemMetadata]);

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

  // Early return must be after all hooks to maintain consistent hook order
  if (!session?.user) return null;

  // Loading state with new layout
  if (eventLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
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
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {[...Array(4)].map((_, i) => (
              <Card key={i} className="p-4">
                <div className="flex flex-col items-center gap-3">
                  <Skeleton className="h-16 w-16 rounded-full" />
                  <Skeleton className="h-5 w-24" />
                  <div className="w-full grid grid-cols-3 gap-2">
                    <Skeleton className="h-12 rounded-lg" />
                    <Skeleton className="h-12 rounded-lg" />
                    <Skeleton className="h-12 rounded-lg" />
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
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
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
            {/* Recipients Button - Single Shared List Only */}
            {isSingleSharedList && isAdmin && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowRecipientsDialog(true)}
                className="relative"
              >
                <Users className="h-4 w-4" />
                {(event.recipients?.length ?? 0) > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-secondary text-secondary-content text-[10px] font-medium flex items-center justify-center">
                    {event.recipients?.length ?? 0}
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
                          <LinkIcon className="h-4 w-4 text-base-content/50" />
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
            {isAdmin && (
              <Button variant="ghost" size="sm" onClick={() => openEditDialog()}>
                <Settings className="h-4 w-4" />
              </Button>
            )}
            {isAdmin && (
              <Button variant="ghost" size="sm" className="text-error hover:bg-error/10" onClick={() => setShowDeleteDialog(true)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            )}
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
                  <span className="text-lg font-bold text-teal-700 dark:text-accent sm:hidden">
                    {month} {day}{!isCurrentYear && ` '${year}`}
                  </span>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-teal-700 dark:text-accent shrink-0" />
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
                  className="text-sm sm:text-base md:text-lg font-semibold text-teal-700 dark:text-accent hover:opacity-80 transition-colors mb-1 inline-block"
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
                  <CardDescription className="text-base-content/80 dark:text-base-content/70 text-sm sm:text-base max-w-2xl line-clamp-2">
                    {event.description}
                  </CardDescription>
                )}

                {/* Recipients - Single Shared List only */}
                {isSingleSharedList && (() => {
                  // Show who the gifts are for (the recipients who can't see dibs)
                  const giftRecipients = [
                    ...(event.recipients?.map((r: any) => ({
                      id: r.id,
                      displayName: r.displayName,
                      avatarUrl: r.avatarUrl,
                    })) || []),
                  ];

                  return giftRecipients.length >= 1 ? (
                    <div className="flex items-center gap-2 mt-3 pt-3 border-t border-accent/20">
                      <span className="text-xs font-medium text-base-content/70 dark:text-base-content/60 uppercase tracking-wide">For</span>
                      <AvatarStack
                        members={giftRecipients}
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
                    <div className="text-3xl font-black leading-none text-teal-700 dark:text-accent">
                      {day}
                    </div>
                    <div className="text-xs font-semibold text-teal-600 dark:text-accent/60 leading-tight mt-0.5">
                      {month}{!isCurrentYear && ` '${year}`}
                    </div>
                  </div>
                );
              })()}
            </div>
          </CardHeader>

          {/* Single Shared List: Offlist Ideas & Shipping - above spending */}
          {isSingleSharedList && (
            <div className="px-6 pt-3">
              <GiftInfoSection
                giftPreferences={sharedWishlist?.giftPreferences}
                shippingAddress={sharedWishlist?.shippingAddress ? {
                  name: sharedWishlist.shippingAddress.name,
                  street: sharedWishlist.shippingAddress.street1,
                  street2: sharedWishlist.shippingAddress.street2,
                  city: sharedWishlist.shippingAddress.city,
                  state: sharedWishlist.shippingAddress.state,
                  zipCode: sharedWishlist.shippingAddress.postalCode,
                  country: sharedWishlist.shippingAddress.country,
                  specialInstructions: sharedWishlist.shippingAddress.specialInstructions,
                } : null}
                isOwner={isAdmin}
                hasDirectShipItems={true}
                allowOfflistIdeas={true}
                onEditGiftPreferences={isAdmin ? () => openEditDialog('event-gift-preferences') : undefined}
                onEditShippingAddress={isAdmin ? () => openEditDialog('event-shipping-address') : undefined}
              />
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
              <div className="dib-stats-section flex items-center gap-1.5">
                <div className="text-base-content/30">•</div>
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
              {/* Items List Header with Controls */}
              <ItemListControls
                title="Items"
                canManageItems={true}
                onAddItem={() => setShowAddItemDialog(true)}
                sortBy={sortBy}
                onSortChange={setSortBy}
                hideClaimedItems={hideClaimedItems}
                onHideClaimedChange={setHideClaimedItems}
                showHideClaimedToggle={true}
                showSortControls={true}
                hideAddButton={!sortedItems || sortedItems.length === 0}
              />

              {/* Recipient notice - shown to recipients of shared list events */}
              {isRecipientOfSharedList && (
                <div className="alert alert-info mb-4">
                  <Info className="h-5 w-5" />
                  <div>
                    <p className="font-medium">You&apos;re a recipient of this shared list</p>
                    <p className="text-sm opacity-80">
                      As a recipient, you can only see items you&apos;ve added. You cannot see other items or the status of any items to keep your gifts a surprise!
                    </p>
                  </div>
                </div>
              )}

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
              ) : sortedItems && sortedItems.length > 0 ? (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragStart={handleDragStart}
                  onDragOver={handleDragOver}
                  onDragEnd={handleDragEnd}
                  onDragCancel={handleDragCancel}
                >
                  <SortableContext items={sortedItems.map((item) => item.id)} strategy={verticalListSortingStrategy}>
                    {(['HIGH', 'MEDIUM', 'LOW'] as ItemPriority[]).map((priority) => (
                      <PriorityRegion
                        key={priority}
                        priority={priority}
                        items={itemsByPriority[priority]}
                        isDragging={!!activeItemId}
                        showRegionBorders={hasMixedPriorities || !!activeItemId}
                      >
                        {itemsByPriority[priority].map((item: any) => {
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
                              user: dib.user,
                            })) || [],
                            hasDibs: item.dibs?.length > 0,
                            totalClaimed: item.dibs?.reduce((sum: number, dib: any) => sum + (dib.quantity || 1), 0) || 0,
                          };

                          return (
                            <DraggableItemCard
                              key={item.id}
                              item={{ id: item.id, priority: item.priority as ItemPriority }}
                              isOwner={true}
                              isDragDisabled={sortBy !== 'priority'}
                              hasMixedPriorities={hasMixedPriorities}
                              mobileImage={item.thumbnailUrl ? (
                                <MobileItemImage
                                  thumbnailUrl={item.thumbnailUrl}
                                  name={item.name}
                                />
                              ) : undefined}
                            >
                              <div className="flex flex-col">
                                <WishlistItemCard
                                  item={itemData}
                                  renderWithoutCard={true}
                                  canDib={!isRecipientOfSharedList}
                                  onCallDibs={!isRecipientOfSharedList ? (cardItem: WishlistItemData, buttonRect?: DOMRect) => handleDibButtonClick(cardItem, buttonRect) : undefined}
                                  onUndoDibs={!isRecipientOfSharedList ? (cardItem: WishlistItemData) => hookUndoDibs(cardItem.id) : undefined}
                                  onStartGroupDib={!isRecipientOfSharedList ? (cardItem: WishlistItemData, buttonRect?: DOMRect) => openStartGroupDib(cardItem as WishlistItemWithDibs, buttonRect) : undefined}
                                  onJoinGroupDib={!isRecipientOfSharedList ? (cardItem: WishlistItemData, buttonRect?: DOMRect) => openJoinGroupDib(cardItem as WishlistItemWithDibs, buttonRect) : undefined}
                                  onGroupDibSettings={!isRecipientOfSharedList ? (cardItem: WishlistItemData) => openGroupDibSettings(cardItem as WishlistItemWithDibs) : undefined}
                                  onLeaveGroupDib={!isRecipientOfSharedList ? (cardItem: WishlistItemData) => openLeaveGroupDib(cardItem as WishlistItemWithDibs) : undefined}
                                  isDibPending={isDibbing || isUndoing}
                                  canManageItem={true}
                                  onEdit={(cardItem: WishlistItemData) => handleOpenEditDialog(cardItem)}
                                  onDelete={(cardItem: WishlistItemData) => handleOpenDeleteDialog(cardItem)}
                                  groupId={groupId}
                                  reactionSummary={reactionSummaries?.[item.id]}
                                  onToggleReaction={(emoji) => handleToggleReaction(item.id, emoji)}
                                  isTogglingReaction={isTogglingReaction}
                                  commentCount={commentPreviews?.[item.id]?.count || 0}
                                  unreadCount={getUnreadCount(item.id)}
                                  isCommentsExpanded={expandedComments[item.id] || false}
                                  onToggleComments={() => toggleExpandComments(item.id)}
                                />

                                {/* Expandable inline comments section */}
                                {groupId && (
                                  <InlineCommentsSection
                                    itemId={item.id}
                                    isExpanded={expandedComments[item.id] || false}
                                    comments={getCommentsForItem(item.id)}
                                    displayLimit={getDisplayLimit(item.id)}
                                    totalCount={commentPreviews?.[item.id]?.count || 0}
                                    inputText={getInputText(item.id)}
                                    onInputChange={(text) => setInputText(item.id, text)}
                                    shareWithOwner={getShareWithOwner(item.id)}
                                    onShareWithOwnerChange={(share) => setShareWithOwner(item.id, share)}
                                    onSubmit={() => submitComment(item.id)}
                                    isSubmitting={isSubmittingComment}
                                    shakeInput={shakeCommentInput === item.id}
                                    onClose={() => toggleExpandComments(item.id)}
                                    replyTarget={getReplyTarget(item.id)}
                                    onStartReply={(commentId, userName, isVisible) => startReply(item.id, commentId, userName, isVisible)}
                                    onCancelReply={() => cancelReply(item.id)}
                                    editingCommentId={editingCommentId}
                                    editCommentText={editCommentText}
                                    onStartEdit={startEditComment}
                                    onSaveEdit={() => saveEditComment(item.id)}
                                    onCancelEdit={cancelEditComment}
                                    onEditTextChange={setEditCommentText}
                                    isUpdating={isUpdatingComment}
                                    onDeleteComment={(commentId) => handleDeleteComment(commentId, item.id)}
                                    onLoadMore={() => loadMoreComments(item.id)}
                                    currentUserEmail={session?.user?.email || ''}
                                    currentUserName={session?.user?.name || session?.user?.email?.split('@')[0] || 'You'}
                                    currentUserAvatar={session?.user?.image || null}
                                    isWishlistOwner={false}
                                    showShareWithOwnerToggle={true}
                                  />
                                )}
                              </div>
                            </DraggableItemCard>
                          );
                        })}
                      </PriorityRegion>
                    ))}
                  </SortableContext>

                  {/* Drag Overlay - shows a preview of the item being dragged */}
                  <DragOverlay>
                    {activeItem && activeItemId && (
                      <Card className="bg-base-100 shadow-2xl opacity-90 cursor-grabbing">
                        <CardContent className="p-4">
                          <div className="flex gap-4">
                            <div className="flex-1 min-w-0">
                              <h3 className="font-medium truncate">{(activeItem as any).name}</h3>
                              {(activeItem as any).price && (
                                <p className="text-sm text-base-content/70">
                                  ${Number((activeItem as any).price).toFixed(2)}
                                </p>
                              )}
                            </div>
                            {(activeItem as any).thumbnailUrl && (
                              <img
                                src={(activeItem as any).thumbnailUrl}
                                alt=""
                                className="h-16 w-16 rounded object-cover"
                              />
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </DragOverlay>
                </DndContext>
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
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {[...Array(4)].map((_, i) => (
                    <Card key={i} className="p-4">
                      <div className="flex flex-col items-center gap-3">
                        <Skeleton className="h-16 w-16 rounded-full" />
                        <Skeleton className="h-5 w-24" />
                        <div className="w-full grid grid-cols-3 gap-2">
                          <Skeleton className="h-12 rounded-lg" />
                          <Skeleton className="h-12 rounded-lg" />
                          <Skeleton className="h-12 rounded-lg" />
                        </div>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : sortedWishlists && sortedWishlists.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {sortedWishlists.map((wishlist) => {
                    const isOwner = session?.user?.email === wishlist.owner.email;
                    const lastItemDate = wishlist.lastItemDate ? new Date(wishlist.lastItemDate) : null;

                    return (
                      <WishlistGridCard
                        key={wishlist.id}
                        wishlist={{
                          id: wishlist.id,
                          name: wishlist.name,
                          type: wishlist.type as 'BIRTHDAY' | 'EVENT' | 'CUSTOM',
                          updatedAt: wishlist.updatedAt ? new Date(wishlist.updatedAt) : undefined,
                        }}
                        totalItems={wishlist.totalItems}
                        claimedItems={wishlist.claimedItems}
                        remainingItems={wishlist.remainingItems}
                        lastItemDate={lastItemDate}
                        ownerEffectiveAvatarUrl={wishlist.ownerEffectiveAvatarUrl}
                        ownerEffectiveDisplayName={wishlist.ownerEffectiveDisplayName}
                        isCurrentUser={isOwner}
                        hasNewItems={!isOwner && hasNewItemsSince(wishlist.id, lastItemDate)}
                        onNavigate={() => recordVisit(wishlist.id)}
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

                {/* Offlist toggle */}
                <div className="flex items-start justify-between gap-4 py-2">
                  <div className="flex-1">
                    <p className="text-sm font-medium">Accept offlist gifts</p>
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

                {/* Offlist Ideas/Preferences Section */}
                <div id="event-gift-preferences" className="border-t border-base-300 pt-4 mt-4 scroll-mt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <Lightbulb className="h-4 w-4 text-accent" />
                    <p className="text-sm font-medium">Offlist Ideas</p>
                  </div>
                  <p className="text-xs text-base-content/60 mb-3">
                    Share general gift preferences to help gift givers with offlist ideas
                  </p>
                  <Textarea
                    placeholder="e.g., Loves cooking gadgets, prefers experiences over things, enjoys board games..."
                    rows={3}
                    size="sm"
                    value={giftPreferencesForm}
                    onChange={(e) => setGiftPreferencesForm(e.target.value)}
                  />
                </div>

                {/* Shipping Address Section */}
                <div id="event-shipping-address" className="border-t border-base-300 pt-4 mt-4 scroll-mt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <MapPin className="h-4 w-4 text-primary" />
                    <p className="text-sm font-medium">Shipping Address</p>
                  </div>
                  <p className="text-xs text-base-content/60 mb-3">
                    Set an address for direct shipments to the recipients
                  </p>

                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="recipient-name">Recipient Name</Label>
                      <Input
                        id="recipient-name"
                        placeholder="John & Jane Doe"
                        size="sm"
                        className="mt-1"
                        value={shippingAddressForm.name}
                        onChange={(e) => setShippingAddressForm(prev => ({ ...prev, name: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="street1">Street</Label>
                      <Input
                        id="street1"
                        placeholder="123 Main Street"
                        size="sm"
                        className="mt-1"
                        value={shippingAddressForm.street1}
                        onChange={(e) => setShippingAddressForm(prev => ({ ...prev, street1: e.target.value }))}
                      />
                    </div>
                    <div>
                      <Label htmlFor="street2">Apt / Suite (optional)</Label>
                      <Input
                        id="street2"
                        placeholder="Apt 4B"
                        size="sm"
                        className="mt-1"
                        value={shippingAddressForm.street2}
                        onChange={(e) => setShippingAddressForm(prev => ({ ...prev, street2: e.target.value }))}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="city">City</Label>
                        <Input
                          id="city"
                          placeholder="San Francisco"
                          size="sm"
                          className="mt-1"
                          value={shippingAddressForm.city}
                          onChange={(e) => setShippingAddressForm(prev => ({ ...prev, city: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="state">State</Label>
                        <Input
                          id="state"
                          placeholder="CA"
                          size="sm"
                          className="mt-1"
                          value={shippingAddressForm.state}
                          onChange={(e) => setShippingAddressForm(prev => ({ ...prev, state: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="postalCode">ZIP</Label>
                        <Input
                          id="postalCode"
                          placeholder="94105"
                          size="sm"
                          className="mt-1"
                          value={shippingAddressForm.postalCode}
                          onChange={(e) => setShippingAddressForm(prev => ({ ...prev, postalCode: e.target.value }))}
                        />
                      </div>
                      <div>
                        <Label htmlFor="country">Country</Label>
                        <Input
                          id="country"
                          placeholder="United States"
                          size="sm"
                          className="mt-1"
                          value={shippingAddressForm.country}
                          onChange={(e) => setShippingAddressForm(prev => ({ ...prev, country: e.target.value }))}
                        />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="specialInstructions">Special Instructions</Label>
                      <Textarea
                        id="specialInstructions"
                        placeholder="Gate code, building name, leave at door, etc."
                        rows={2}
                        size="sm"
                        className="mt-1"
                        value={shippingAddressForm.specialInstructions}
                        onChange={(e) => setShippingAddressForm(prev => ({ ...prev, specialInstructions: e.target.value }))}
                      />
                      <p className="text-base-content/50 mt-1 text-xs">
                        Optional delivery notes visible to gift givers when they view your wishlist
                      </p>
                    </div>
                  </div>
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
              <div className="max-h-96 space-y-2 overflow-y-auto rounded-lg border border-base-300 p-3 scrollbar-none">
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
                className={`relative flex h-40 w-full items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                  isDraggingNewItem
                    ? 'border-primary bg-primary/10'
                    : newItem.thumbnailUrl
                      ? 'border-transparent'
                      : 'border-base-content/25 hover:border-primary/50 cursor-pointer'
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
                onClick={newItem.thumbnailUrl ? undefined : () => document.getElementById('newItemImageUpload')?.click()}
              >
                {newItem.thumbnailUrl ? (
                  <div className="relative h-full w-full group/thumb">
                    {/* Clickable image area for lightbox */}
                    <button
                      type="button"
                      onClick={() => setNewItemLightboxOpen(true)}
                      className="block h-full w-full cursor-zoom-in"
                      aria-label="View full image"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={newItem.thumbnailUrl}
                        alt="Thumbnail"
                        className="h-full w-full rounded-lg object-cover"
                      />
                      {/* Expand icon - bottom right corner */}
                      <div className="absolute bottom-2 right-2 p-1.5 rounded bg-base-100/80 text-base-content/70 group-hover/thumb:bg-base-100 group-hover/thumb:text-base-content transition-colors">
                        <Expand className="h-4 w-4" />
                      </div>
                    </button>
                    {/* Action buttons - top right */}
                    <div className="absolute top-1 right-1 flex gap-1">
                      <button
                        type="button"
                        className="bg-base-100/80 hover:bg-base-100 text-base-content/70 hover:text-base-content rounded-full p-1.5 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          document.getElementById('newItemImageUpload')?.click();
                        }}
                        title="Change image"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        className="bg-error text-error-content hover:bg-error/90 rounded-full p-1.5 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          setNewItem({ ...newItem, thumbnailUrl: '' });
                        }}
                        title="Remove image"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-base-content/60">
                    <ImageIcon className="h-6 w-6" />
                    <p className="text-sm">Drop or click to add image</p>
                  </div>
                )}
              </div>
              {/* Lightbox for viewing full image */}
              {newItem.thumbnailUrl && (
                <ImageLightbox
                  src={newItem.thumbnailUrl}
                  alt={newItem.name || 'Item image'}
                  opened={newItemLightboxOpen}
                  onClose={() => setNewItemLightboxOpen(false)}
                />
              )}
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
                    onFocus={handleNewItemUrlFocus}
                    onBlur={handleNewItemUrlBlur}
                    placeholder="https://..."
                    className="flex-1"
                    onEnterSubmit={() => newItem.name.trim() && handleAddItem()}
                  />
                  {isFetchingNewItemMetadata ? (
                    <div className="flex items-center justify-center w-9 h-9">
                      <RefreshCw className="h-4 w-4 animate-spin text-primary" />
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleFetchMetadataForNewItem()}
                      disabled={!newItem.url}
                      title="Fetch details from URL"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="itemPrice" className="flex items-center gap-1.5">
                    Price
                    {newItemPriceNotFound && !newItem.price && (
                      <span className="text-xs text-warning font-normal">(not found)</span>
                    )}
                  </Label>
                  <Input
                    id="itemPrice"
                    size="sm"
                    type="number"
                    step="0.01"
                    value={newItem.price}
                    onChange={(e) => {
                      setNewItem({ ...newItem, price: e.target.value });
                      if (e.target.value) clearNewItemPriceNotFound();
                    }}
                    placeholder="0.00"
                    onEnterSubmit={() => newItem.name.trim() && handleAddItem()}
                    className={newItemPriceNotFound && !newItem.price ? 'border-warning focus:border-warning' : ''}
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
                className={`relative flex h-40 w-full items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                  isDraggingEditItem
                    ? 'border-primary bg-primary/10'
                    : editItemData.thumbnailUrl
                      ? 'border-transparent'
                      : 'border-base-content/25 hover:border-primary/50 cursor-pointer'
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
                onClick={editItemData.thumbnailUrl ? undefined : () => document.getElementById('editItemImageUpload')?.click()}
              >
                {editItemData.thumbnailUrl ? (
                  <div className="relative h-full w-full group/thumb">
                    {/* Clickable image area for lightbox */}
                    <button
                      type="button"
                      onClick={() => setEditItemLightboxOpen(true)}
                      className="block h-full w-full cursor-zoom-in"
                      aria-label="View full image"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={editItemData.thumbnailUrl}
                        alt="Thumbnail"
                        className="h-full w-full rounded-lg object-cover"
                      />
                      {/* Expand icon - bottom right corner */}
                      <div className="absolute bottom-2 right-2 p-1.5 rounded bg-base-100/80 text-base-content/70 group-hover/thumb:bg-base-100 group-hover/thumb:text-base-content transition-colors">
                        <Expand className="h-4 w-4" />
                      </div>
                    </button>
                    {/* Action buttons - top right */}
                    <div className="absolute top-1 right-1 flex gap-1">
                      <button
                        type="button"
                        className="bg-base-100/80 hover:bg-base-100 text-base-content/70 hover:text-base-content rounded-full p-1.5 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          document.getElementById('editItemImageUpload')?.click();
                        }}
                        title="Change image"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        className="bg-error text-error-content hover:bg-error/90 rounded-full p-1.5 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditItemData({ ...editItemData, thumbnailUrl: '' });
                        }}
                        title="Remove image"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-base-content/60">
                    <ImageIcon className="h-6 w-6" />
                    <p className="text-sm">Drop or click to add image</p>
                  </div>
                )}
              </div>
              {/* Lightbox for viewing full image */}
              {editItemData.thumbnailUrl && (
                <ImageLightbox
                  src={editItemData.thumbnailUrl}
                  alt={editItemData.name || 'Item image'}
                  opened={editItemLightboxOpen}
                  onClose={() => setEditItemLightboxOpen(false)}
                />
              )}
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
                    onFocus={handleEditItemUrlFocus}
                    onBlur={handleEditItemUrlBlur}
                    placeholder="https://..."
                    className="flex-1"
                    onEnterSubmit={() => editItemData.name.trim() && handleEditItem()}
                  />
                  {isFetchingEditItemMetadata ? (
                    <div className="flex items-center justify-center w-9 h-9">
                      <RefreshCw className="h-4 w-4 animate-spin text-primary" />
                    </div>
                  ) : (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleFetchMetadataForEditItem()}
                      disabled={!editItemData.url}
                      title="Fetch details from URL"
                    >
                      <RefreshCw className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label htmlFor="editItemPrice" className="flex items-center gap-1.5">
                    Price
                    {editItemPriceNotFound && !editItemData.price && (
                      <span className="text-xs text-warning font-normal">(not found)</span>
                    )}
                  </Label>
                  <Input
                    id="editItemPrice"
                    size="sm"
                    type="number"
                    step="0.01"
                    value={editItemData.price}
                    onChange={(e) => {
                      setEditItemData({ ...editItemData, price: e.target.value });
                      if (e.target.value) clearEditItemPriceNotFound();
                    }}
                    placeholder="0.00"
                    onEnterSubmit={() => editItemData.name.trim() && handleEditItem()}
                    className={editItemPriceNotFound && !editItemData.price ? 'border-warning focus:border-warning' : ''}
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

        {/* Recipients Dialog for Single Shared Lists - Group Member Selection */}
        <Modal
          opened={showRecipientsDialog}
          onClose={() => setShowRecipientsDialog(false)}
          title="Manage Recipients"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Select who will be receiving gifts from this list. Recipients won&apos;t be able to see who has dibbed items.
            </Text>

            <div className="py-2">
              {(() => {
                // Get all group members
                const allMembers = event?.members ?? [];
                const recipientIds = new Set(event?.recipients?.map((r: any) => r.id) || []);

                return allMembers.length > 0 ? (
                  <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-base-300 p-3 scrollbar-none">
                    {allMembers.map((member: any) => {
                      const isRecipient = recipientIds.has(member.id);
                      return (
                        <Checkbox
                          key={member.id}
                          checked={isRecipient}
                          onChange={(e) => {
                            if (e.currentTarget.checked) {
                              addEventRecipient.mutate({ eventId, userId: member.id });
                            } else {
                              removeEventRecipient.mutate({ eventId, userId: member.id });
                            }
                          }}
                          disabled={addEventRecipient.isPending || removeEventRecipient.isPending}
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
                    <p className="text-sm text-base-content/60">No group members yet</p>
                    <p className="text-xs text-base-content/40 mt-1">
                      Invite people to this group first, then you can add them as recipients
                    </p>
                  </div>
                );
              })()}
              {(event?.recipients?.length ?? 0) > 0 && (
                <p className="text-xs text-base-content/60 mt-3">
                  {event?.recipients?.length} recipient{(event?.recipients?.length ?? 0) !== 1 ? 's' : ''} selected
                </p>
              )}
            </div>

            <Group justify="end" className="mt-2">
              <Button onClick={() => setShowRecipientsDialog(false)}>Done</Button>
            </Group>
          </Stack>
        </Modal>

        {/* Group Dib Dialogs for inline items */}
        <GroupDibOnboardingModal
          isOpen={showGroupDibOnboarding}
          onComplete={handleOnboardingComplete}
        />

        <StartGroupDibDialog
          isOpen={showStartGroupDibDialog}
          onClose={closeGroupDibDialogs}
          itemId={selectedGroupDibItem?.id || ''}
          itemName={selectedGroupDibItem?.name || ''}
          itemPrice={selectedGroupDibItem?.price ? Number(selectedGroupDibItem.price) : null}
          groupMemberCount={groupMemberCount}
          onSuccess={handleGroupDibSuccess}
        />

        <JoinGroupDibDialog
          isOpen={showJoinGroupDibDialog}
          onClose={closeGroupDibDialogs}
          itemId={selectedGroupDibItem?.id || ''}
          itemName={selectedGroupDibItem?.name || ''}
          shareAmount={selectedGroupDibItem ? dibHelpers.getUserShareAmount(selectedGroupDibItem as WishlistItemWithDibs) : null}
          itemPrice={selectedGroupDibItem?.price != null ? Number(selectedGroupDibItem.price) : null}
          othersTotal={selectedGroupDibItem?.dibs?.reduce((sum, dib) => {
            if (dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT') {
              return sum + (dib.contributionAmount ? Number(dib.contributionAmount) : 0);
            }
            return sum;
          }, 0) || 0}
          currentParticipants={selectedGroupDibItem?.dibs?.filter(
            (dib) => dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT'
          ).length || 0}
          onSuccess={handleGroupDibSuccess}
        />

        <LeaveGroupDibDialog
          isOpen={showLeaveGroupDibDialog}
          onClose={closeGroupDibDialogs}
          itemId={selectedGroupDibItem?.id || ''}
          itemName={selectedGroupDibItem?.name || ''}
          onSuccess={handleGroupDibSuccess}
        />

        <GroupDibSettingsDialog
          isOpen={showGroupDibSettingsDialog}
          onClose={closeGroupDibDialogs}
          itemId={selectedGroupDibItem?.id || ''}
          itemName={selectedGroupDibItem?.name || ''}
          groupDibDetails={
            groupDibDetails
              ? {
                  currentParticipants: groupDibDetails.currentParticipants,
                  deadline: groupDibDetails.deadline ?? null,
                  recipient: groupDibDetails.recipient,
                  participants: groupDibDetails.participants.map((p: any) => ({
                    userId: p.userId,
                    displayName: p.displayName,
                    avatarUrl: p.avatarUrl ?? null,
                    contributionAmount: p.contributionAmount,
                    participantPurchased: p.participantPurchased,
                    participantSettled: p.participantSettled,
                    isCurrentUser: p.isCurrentUser,
                    type: p.type,
                    paymentMethods: p.paymentMethods,
                  })),
                  dynamicEqualShare: groupDibDetails.dynamicEqualShare,
                  yourMinContribution: groupDibDetails.yourMinContribution,
                  totalAllocated: groupDibDetails.totalAllocated,
                  remainingCapacity: groupDibDetails.remainingCapacity,
                  yourContribution: groupDibDetails.yourContribution,
                  othersTotal: groupDibDetails.othersTotal,
                  itemPrice: groupDibDetails.itemPrice,
                }
              : null
          }
          isInitiator={selectedGroupDibItem ? dibHelpers.isUserGroupDibInitiator(selectedGroupDibItem as WishlistItemWithDibs) : false}
          onSuccess={handleGroupDibSuccess}
        />

        {/* Quantity Selector Modal for multi-quantity items */}
        <Modal
          opened={showQuantitySelector}
          onClose={() => closeQuantitySelector()}
          title="How many would you like to dib?"
          size="sm"
        >
          {quantitySelectorItem && (
            <Stack gap="md">
              <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
                {quantitySelectorItem.thumbnailUrl ? (
                  <img
                    src={quantitySelectorItem.thumbnailUrl}
                    alt={quantitySelectorItem.name}
                    className="h-16 w-16 rounded object-cover"
                  />
                ) : (
                  <div className="h-16 w-16 rounded bg-base-300 flex items-center justify-center">
                    <Package className="h-6 w-6 text-base-content/40" />
                  </div>
                )}
                <div>
                  <h4 className="font-medium">{quantitySelectorItem.name}</h4>
                  <p className="text-sm text-base-content/60">
                    {dibHelpers.getAvailableQuantity(quantitySelectorItem)} of {quantitySelectorItem.quantity} available
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={() => setSelectedQuantity(Math.max(1, selectedQuantity - 1))}
                  disabled={selectedQuantity <= 1}
                  className="btn btn-circle btn-outline"
                >
                  −
                </button>
                <span className="text-3xl font-bold min-w-[3rem] text-center">{selectedQuantity}</span>
                <button
                  onClick={() => setSelectedQuantity(Math.min(dibHelpers.getAvailableQuantity(quantitySelectorItem), selectedQuantity + 1))}
                  disabled={selectedQuantity >= dibHelpers.getAvailableQuantity(quantitySelectorItem)}
                  className="btn btn-circle btn-outline"
                >
                  +
                </button>
              </div>

              <Group justify="end" className="mt-2">
                <Button
                  variant="outline"
                  onClick={() => closeQuantitySelector()}
                >
                  Cancel
                </Button>
                <Button
                  onClick={async () => {
                    if (quantitySelectorItem) {
                      await handleCallDibs(quantitySelectorItem.id, selectedQuantity, pendingConfettiButtonRect);
                      closeQuantitySelector();
                    }
                  }}
                  disabled={isDibbing}
                >
                  <Gift className="mr-2 h-4 w-4" />
                  dib {selectedQuantity}
                </Button>
              </Group>
            </Stack>
          )}
        </Modal>
      </div>

      {/* Confetti celebration effect for dibs */}
      {showConfetti && (() => {
        // Use event's confetti style if set, otherwise default to rainbow
        const eventConfettiStyle = event?.confettiStyle;
        const style = (eventConfettiStyle && eventConfettiStyle !== 'none')
          ? eventConfettiStyle as 'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves'
          : 'confetti-multi' as const;  // Default rainbow confetti

        // Only pass buttonRect for explosive confetti types, not for falling effects
        const isExplosiveStyle = style === 'confetti-pink' || style === 'confetti-blue' || style === 'confetti-multi';
        return (
          <DynamicCanvasConfettiEffect
            key={confettiKey}
            variant={style}
            duration={3000}
            buttonRect={isExplosiveStyle ? confettiButtonRect : undefined}
          />
        );
      })()}
    </AppLayout>
  );
}
