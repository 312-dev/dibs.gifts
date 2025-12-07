'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { GuestLayout } from '@/shared/components/GuestLayout';
import { SpendOMeter } from '@/shared/components/SpendOMeter';
import { PriorityRegion } from '@/shared/components/PriorityRegion';
import { DraggableItemCard } from '@/shared/components/DraggableItemCard';
import { BookmarkletTip } from '@/shared/components/BookmarkletTip';
import { DynamicCanvasConfettiEffect } from '@/shared/components/DynamicConfetti';
import { ConfettiStyleSelector } from '@/shared/components/ConfettiStyleSelector';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import { NotFound } from '@/shared/components/NotFound';
import { PagePinButton } from '@/shared/components/PagePinButton';
import { FollowButton } from '@/shared/components/FollowButton';
import { AutoPanScroll } from '@/shared/components/AutoPanScroll';
import { LinkedListSection } from '@/shared/components/wishlist/LinkedListSection';
import { GiftInfoSection } from '@/shared/components/GiftInfoSection';
import { ItemListControls, type SortBy } from '@/shared/components/ItemListControls';
import { WishlistItemCard, type WishlistItemData } from '@/shared/components/wishlist/WishlistItemCard';
import { MobileItemImage } from '@/shared/components/wishlist/MobileItemImage';
import { LinkWishlistModal } from '@/shared/components/wishlist/LinkWishlistModal';
import { LinkToEventModal } from '@/shared/components/wishlist/LinkToEventModal';
import { LinkListPrompt } from '@/shared/components/wishlist/LinkListPrompt';
import {
  StartGroupDibDialog,
  JoinGroupDibDialog,
  LeaveGroupDibDialog,
  GroupDibSettingsDialog,
} from '@/shared/components/GroupDibDialog';
import { GroupDibOnboardingModal } from '@/shared/components/GroupDibOnboardingModal';
import {
  Card,
  CardContent,
  Button,
  Input,
  Textarea,
  Label,
  Badge,
  Checkbox,
  ColorPicker,
  Empty,
  Skeleton,
  Modal,
  Stack,
  Group,
  Text,
  Select,
  Menu,
  Avatar,
  Switch,
  Tabs,
  Tooltip,
  ImageLightbox,
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { handleCommentEnter } from '@/lib/utils/formKeyHandler';
import { useSession } from 'next-auth/react';
import { redirect, useParams, useSearchParams } from 'next/navigation';
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import { formatRelativeTime } from '@/shared/lib/date-utils';
import { getContrastColor } from '@/lib/utils/colors';
import { getPossessive, getWishlistDisplayName } from '@/lib/utils/wishlist-name';
import { ShippingAddressTooltip, type ShippingAddress } from '@/shared/components/ShippingAddressTooltip';
import { useTrackPageVisit } from '@/lib/hooks/useRecentPages';
import { useWishlistVisits } from '@/lib/hooks/useWishlistVisits';
import {
  MoreVertical,
  MoreHorizontal,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Image as ImageIcon,
  MessageCircle,
  ArrowUpDown,
  ArrowLeft,
  Eye,
  EyeOff,
  Send,
  Check,
  Reply,
  UserCheck,
  Gift,
  Users,
  User,
  UserPlus,
  Settings,
  Calendar,
  Share2,
  Copy,
  Link as LinkIcon,
  Mail,
  Clock,
  Globe,
  Lock,
  AlertTriangle,
  Info,
  Package,
  Bookmark,
  ListX,
  Ruler,
  Paintbrush,
  ExternalLink,
  Lightbulb,
  Plus,
  Expand,
  Heart,
} from 'lucide-react';
import { useItemReactions } from '@/shared/hooks/useItemReactions';
import { ItemReactionBar } from '@/shared/components/ItemReactionBar';
import { useItemComments } from '@/shared/hooks/useItemComments';
import { InlineCommentsSection } from '@/shared/components/comments';
import { useDibActions, type WishlistItemWithDibs } from '@/shared/hooks/useDibActions';
import { DeleteItemDialog } from '@/shared/components/DeleteItemDialog';
import { AuthDibModal } from '@/shared/components/AuthDibModal';
import { ItemForm, type ItemFormData, EMPTY_IDEA_FORM_DATA } from '@/shared/components/wishlist/ItemForm';
import { useDragAndDrop } from '@/shared/hooks/useDragAndDrop';
import { useUrlMetadata } from '@/shared/hooks/useUrlMetadata';
import { useRelativeTime } from '@/shared/hooks/useRelativeTime';
import { DndContext, DragOverlay, closestCenter } from '@dnd-kit/core';
import { ItemPriority } from '@/shared/types/item-priority';
import { ConfettiStyle, ConfettiStyleType } from '@/shared/types/confetti';

// Type for items returned from trpc queries with populated relations
// Note: dibs is typed as unknown because it comes from MikroORM as a Collection
// which has array-like properties but isn't a plain array
type WishlistItem = {
  id: string;
  name: string;
  notes?: string | null;
  url?: string | null;
  price?: number | null;
  priority: ItemPriority;
  quantity: number;
  sortOrder: number;
  thumbnailUrl?: string | null;
  size?: string | null;
  color?: string | null;
  colorHex?: string | null;
  dibs?: unknown;
  shipDirectlyToOwner?: boolean;
  type?: 'ITEM' | 'GIFT_IDEA';
  visibleToGroup?: boolean;
};

// Type for reaction data returned from API (used in View Reactions dialog)
type ReactionData = {
  id: string;
  emoji: string;
  createdAt: Date | string;
  user: {
    displayName: string | null;
    email: string;
  };
};

// Isolated component to prevent parent re-renders from relative time updates
function AutoSaveIndicator({
  isAutoSaving,
  lastAutoSaveTime,
}: {
  isAutoSaving: boolean;
  lastAutoSaveTime: Date | null;
}) {
  const relativeTime = useRelativeTime(lastAutoSaveTime);

  if (!isAutoSaving && !lastAutoSaveTime) return null;

  return (
    <div className="flex items-center gap-1.5 text-xs text-base-content/50">
      {isAutoSaving ? (
        <>
          <RefreshCw className="h-3 w-3 animate-spin" />
          <span>Saving draft...</span>
        </>
      ) : relativeTime ? (
        <>
          <Check className="h-3 w-3 text-success" />
          <span>Saved as draft {relativeTime}</span>
        </>
      ) : null}
    </div>
  );
}

// Isolated component to prevent parent re-renders from countdown timer updates
function EventDateCountdown({ targetDate }: { targetDate: Date }) {
  const month = targetDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
  const day = targetDate.getUTCDate();
  const fullYear = targetDate.getUTCFullYear();
  const year = fullYear.toString().slice(-2);
  const isCurrentYear = fullYear === new Date().getFullYear();

  return (
    <div className="relative mb-4 pb-4 border-b border-base-300 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2">
      {/* Mobile: Date text */}
      <span className="text-lg font-bold text-primary sm:hidden">
        {month} {day}{!isCurrentYear && ` '${year}`}
      </span>
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-primary shrink-0" />
        <span className="text-sm font-semibold text-base-content">
          <AnimatedCountdown targetDate={targetDate} />
        </span>
      </div>
    </div>
  );
}

export default function WishlistDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const wishlistId = params.id as string;
  const shareToken = searchParams.get('token') || undefined;

  // URL params for comment expansion from notifications
  const expandCommentsItemId = searchParams.get('expandComments') || undefined;
  const highlightCommentId = searchParams.get('highlightComment') || undefined;
  // URL param for auto-opening edit dialog (e.g., from drafts page)
  const editItemId = searchParams.get('edit') || undefined;

  const { data: session, status: sessionStatus } = useSession();
  const isAuthenticated = sessionStatus === 'authenticated';
  const isGuest = sessionStatus === 'unauthenticated';

  // State for auth modal when guest tries to dib
  const [showAuthDibModal, setShowAuthDibModal] = useState(false);
  const [pendingDibItemId, setPendingDibItemId] = useState<string | null>(null);

  // State for auth modal when guest tries to follow
  const [showAuthFollowModal, setShowAuthFollowModal] = useState(false);

  // State for auth modal when guest tries to add offlist idea
  const [showAuthOfflistModal, setShowAuthOfflistModal] = useState(false);

  // Check for auth completion from magic link return
  const authComplete = searchParams.get('authComplete');
  const pendingItemIdFromUrl = searchParams.get('pendingItemId');

  const utils = trpc.useUtils();

  // Record visit for "new items" indicator on event pages
  const { recordVisit } = useWishlistVisits();
  useEffect(() => {
    if (wishlistId) {
      recordVisit(wishlistId);
    }
  }, [wishlistId, recordVisit]);

  // Handle auth completion from magic link return
  // When user returns from clicking magic link, re-open the modal to continue
  useEffect(() => {
    if (authComplete && pendingItemIdFromUrl && isAuthenticated) {
      setPendingDibItemId(pendingItemIdFromUrl);
      setShowAuthDibModal(true);
      // Clean up URL params
      const url = new URL(window.location.href);
      url.searchParams.delete('authComplete');
      url.searchParams.delete('pendingItemId');
      url.searchParams.delete('authSessionId');
      window.history.replaceState({}, '', url.toString());
    }
  }, [authComplete, pendingItemIdFromUrl, isAuthenticated]);

  const { data: wishlist, isLoading: wishlistLoading } = trpc.wishlist.getById.useQuery({
    id: wishlistId,
    shareToken,
  });
  const {
    data: itemsData,
    isLoading: itemsLoading,
    refetch: refetchItems,
  } = trpc.item.listByWishlist.useQuery({ wishlistId, shareToken });
  const items = itemsData?.items;
  const isRecipient = itemsData?.isRecipient ?? false;
  const { data: spendingData } = trpc.spend.getSpendingByWishlistOwner.useQuery(
    { wishlistId },
    { enabled: !!wishlistId }
  );

  // Gift ideas are now unified with items - they're returned by listByWishlist
  // with type = 'GIFT_IDEA' and filtered based on visibility rules
  const isOwnerCheck = wishlist?.owner?.email === session?.user?.email;

  // Extract group info for group dib dialogs
  const eventGroup = wishlist?.event as { group?: { id: string; name: string } } | undefined;
  const eventGroupId = eventGroup?.group?.id;

  // Get group member count
  const { data: groupMembers } = trpc.group.listMembers.useQuery(
    { groupId: eventGroupId || '' },
    { enabled: !!eventGroupId }
  );
  const groupMemberCount = groupMembers?.length ?? 0;

  // Mutations with automatic query invalidation for cache consistency
  const invalidateWishlistQueries = useCallback(() => {
    utils.item.listByWishlist.invalidate({ wishlistId });
    utils.wishlist.getById.invalidate({ id: wishlistId });
    utils.wishlistLink.getLinkedList.invalidate({ wishlistId });
  }, [utils, wishlistId]);

  const invalidateCommentQueries = useCallback(() => {
    utils.comment.getPreviewsForItems.invalidate();
    utils.comment.getUnreadCounts.invalidate();
  }, [utils]);

  const createItem = trpc.item.create.useMutation({
    onSuccess: invalidateWishlistQueries,
  });
  const updateItem = trpc.item.update.useMutation({
    onSuccess: invalidateWishlistQueries,
  });
  const publishItem = trpc.item.publish.useMutation({
    onSuccess: invalidateWishlistQueries,
  });
  const uploadItemImage = trpc.item.uploadItemImage.useMutation();
  const deleteItem = trpc.item.delete.useMutation({
    onSuccess: invalidateWishlistQueries,
  });
  const callDibs = trpc.dib.callDibs.useMutation({
    onSuccess: invalidateWishlistQueries,
  });
  const undoDibs = trpc.dib.undoDibs.useMutation({
    onSuccess: invalidateWishlistQueries,
  });
  const startGroupDib = trpc.dib.startGroupDib.useMutation();
  const revealDibbers = trpc.dib.revealDibbers.useMutation({
    onSuccess: invalidateWishlistQueries,
  });
  const createComment = trpc.comment.create.useMutation({
    onSuccess: () => {
      invalidateWishlistQueries();
      invalidateCommentQueries();
    },
  });
  const updateComment = trpc.comment.update.useMutation({
    onSuccess: invalidateCommentQueries,
  });
  const deleteComment = trpc.comment.delete.useMutation({
    onSuccess: () => {
      invalidateWishlistQueries();
      invalidateCommentQueries();
    },
  });
  const markCommentsAsRead = trpc.comment.markAsRead.useMutation({
    onSuccess: invalidateCommentQueries,
  });
  const updateWishlistSettings = trpc.wishlist.updateSettings.useMutation({
    onSuccess: () => utils.wishlist.getById.invalidate({ id: wishlistId }),
  });
  const updateVisibility = trpc.wishlist.updateVisibility.useMutation({
    onSuccess: () => utils.wishlist.getById.invalidate({ id: wishlistId }),
  });
  const regenerateShareLink = trpc.wishlist.regenerateShareLink.useMutation({
    onSuccess: () => utils.wishlist.getById.invalidate({ id: wishlistId }),
  });

  // Gift ideas are now unified with items - use item mutations with type: 'GIFT_IDEA'
  // Creating/updating gift ideas now uses createItem/updateItem with type='GIFT_IDEA'
  // Dib mutations for gift ideas now use the same dib mutations as regular items

  // Collaborator queries and mutations
  // Note: using inline check for owner since isOwnWishlist is defined later
  const pendingInvitesQuery = trpc.wishlistCollaborator.listInvites.useQuery(
    { wishlistId },
    { enabled: wishlist?.owner?.email === session?.user?.email && wishlist?.type === 'CUSTOM' && !wishlist?.event }
  );
  const sendCollaboratorInvite = trpc.wishlistCollaborator.sendInvite.useMutation({
    onSuccess: () => {
      utils.wishlist.getById.invalidate({ id: wishlistId });
      pendingInvitesQuery.refetch();
      notifications.success('Invitation sent!');
      setInviteEmail('');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });
  const removeCollaborator = trpc.wishlistCollaborator.removeCollaborator.useMutation({
    onSuccess: () => {
      utils.wishlist.getById.invalidate({ id: wishlistId });
      notifications.success('Collaborator removed');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });
  const revokeInvite = trpc.wishlistCollaborator.revokeInvite.useMutation({
    onSuccess: () => {
      pendingInvitesQuery.refetch();
      notifications.success('Invitation cancelled');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });
  const renameWishlist = trpc.wishlist.rename.useMutation({
    onSuccess: () => {
      utils.wishlist.getById.invalidate({ id: wishlistId });
      notifications.success('List renamed');
    },
    onError: (error) => {
      notifications.error(error.message);
    },
  });

  const [showAddItemDialog, setShowAddItemDialog] = useState(false);
  const [showSettingsDialog, setShowSettingsDialog] = useState(false);
  const [showCollaboratorsDialog, setShowCollaboratorsDialog] = useState(false);
  const [showShareDropdown, setShowShareDropdown] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');

  // Gift idea state
  const [showAddIdeaDialog, setShowAddIdeaDialog] = useState(false);
  const [newIdea, setNewIdea] = useState<ItemFormData>({ ...EMPTY_IDEA_FORM_DATA });
  const [isFetchingIdeaMetadata, setIsFetchingIdeaMetadata] = useState(false);

  // Edit idea state
  const [showEditIdeaDialog, setShowEditIdeaDialog] = useState(false);
  const [editingIdeaId, setEditingIdeaId] = useState<string | null>(null);
  const [editIdea, setEditIdea] = useState<ItemFormData>({ ...EMPTY_IDEA_FORM_DATA });
  const [isFetchingEditIdeaMetadata, setIsFetchingEditIdeaMetadata] = useState(false);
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
    shipDirectlyToOwner: false,
  });
  // Auto-save draft tracking
  const [autoSaveDraftId, setAutoSaveDraftId] = useState<string | null>(null);
  const [isAutoSaving, setIsAutoSaving] = useState(false);
  const [lastAutoSaveTime, setLastAutoSaveTime] = useState<Date | null>(null);
  // isFetchingMetadata state is now managed by useUrlMetadata hook (isFetchingNewItemMetadata)
  const [isDraggingNewItem, setIsDraggingNewItem] = useState(false);
  const [newItemLightboxOpen, setNewItemLightboxOpen] = useState(false);

  const [showEditItemDialog, setShowEditItemDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<WishlistItem | null>(null);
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
    shipDirectlyToOwner: false,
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
        name: data.title || prev.name,
        thumbnailUrl: data.image || prev.thumbnailUrl,
        price: prev.price || (data.price !== undefined ? String(data.price) : prev.price),
      }));
    },
  });

  // Note: Confetti state (showConfetti, confettiKey, confettiButtonRect) is now managed by useDibActions hook

  // Edit warning acknowledgment state for items listed for 30+ minutes
  const [editWarningAcknowledged, setEditWarningAcknowledged] = useState(false);

  // Check if sensitive fields have been modified (fields that would affect a dibber's purchase)
  // Safe changes: quantity increase, priority, thumbnail
  // Sensitive changes: name, price, URL, notes, size, color, quantity decrease below original
  const hasSensitiveChanges = useMemo(() => {
    if (!editingItem) return false;

    const originalQuantity = editingItem.quantity || 1;
    const newQuantity = parseInt(editItemData.quantity) || 1;

    // Quantity decrease below original is sensitive
    const isQuantityDecrease = newQuantity < originalQuantity;

    // Check sensitive field changes
    const nameChanged = editItemData.name !== editingItem.name;
    const priceChanged = editItemData.price !== (editingItem.price?.toString() || '');
    const urlChanged = editItemData.url !== (editingItem.url || '');
    const notesChanged = editItemData.notes !== (editingItem.notes || '');
    const sizeChanged = editItemData.size !== (editingItem.size || '');
    const colorChanged = editItemData.color !== (editingItem.color || '');

    return nameChanged || priceChanged || urlChanged || notesChanged || sizeChanged || colorChanged || isQuantityDecrease;
  }, [editingItem, editItemData]);

  // Query to check if item should show edit warning (uses server-side logic with privacy-aware thresholds)
  const { data: editWarningData } = trpc.item.checkEditWarning.useQuery(
    { id: editingItem?.id || '' },
    { enabled: !!editingItem && !((editingItem as { isDraft?: boolean }).isDraft) }
  );

  // Use server response for warning (the server uses different time thresholds based on dib status,
  // but only returns a boolean to avoid revealing whether items have been dibbed)
  const shouldShowEditWarning = editWarningData?.showWarning ?? false;

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<WishlistItem | null>(null);

  // Delete dialog dib acknowledgment state (similar to edit dialog pattern)
  const [deleteAcknowledged, setDeleteAcknowledged] = useState(false);
  const [deleteDibbersRevealed, setDeleteDibbersRevealed] = useState(false);
  const [showDeleteRevealConfirmModal, setShowDeleteRevealConfirmModal] = useState(false);
  const [revealedDeleteDibbers, setRevealedDeleteDibbers] = useState<Array<{
    id: string;
    displayName: string;
    avatarUrl?: string | null;
    quantity: number;
    type: string;
  }>>([]);

  const [showCommentDialog, setShowCommentDialog] = useState(false);
  const [selectedItemForComment, setSelectedItemForComment] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [selectedItemForViewComments, setSelectedItemForViewComments] = useState<string | null>(
    null
  );
  // Inline comment input in View Comments dialog
  const [inlineCommentText, setInlineCommentText] = useState('');
  // Share with owner toggle
  const [shareWithOwner, setShareWithOwner] = useState(false);
  // Reply state
  const [replyingToCommentId, setReplyingToCommentId] = useState<string | null>(null);
  const [replyingToUserName, setReplyingToUserName] = useState<string | null>(null);
  // Edit comment state
  const [editingCommentId, setEditingCommentId] = useState<string | null>(null);
  const [editCommentText, setEditCommentText] = useState('');

  const [selectedItemForViewReactions, setSelectedItemForViewReactions] = useState<string | null>(
    null
  );

  // Note: Inline expandable comments state is now managed by useItemComments hook

  const [sortBy, setSortBy] = useState<SortBy>('priority');
  const [hideClaimedItems, setHideClaimedItems] = useState(false);

  // Store button rect for confetti when using multi-quantity selector
  const [pendingConfettiButtonRect, setPendingConfettiButtonRect] = useState<DOMRect | undefined>(undefined);

  // Highlighted item state (for anchor link navigation from notifications)
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);

  // Highlighted comment state (for comment notification clicks)
  const [activeHighlightedCommentId, setActiveHighlightedCommentId] = useState<string | null>(
    highlightCommentId || null
  );

  // Active item for mobile touch interactions (only one at a time)
  const [activeMobileItemId, setActiveMobileItemId] = useState<string | null>(null);

  // Clear active item on outside click
  useEffect(() => {
    const handleClickOutside = () => {
      setActiveMobileItemId(null);
    };

    if (activeMobileItemId) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [activeMobileItemId]);

  // Clear highlighted comment callback
  const handleClearCommentHighlight = useCallback(() => {
    setActiveHighlightedCommentId(null);
    // Clear the URL params without triggering navigation
    if (typeof window !== 'undefined' && (expandCommentsItemId || highlightCommentId)) {
      const url = new URL(window.location.href);
      url.searchParams.delete('expandComments');
      url.searchParams.delete('highlightComment');
      window.history.replaceState(null, '', url.pathname + url.search);
    }
  }, [expandCommentsItemId, highlightCommentId]);

  // Handle anchor link navigation to specific items (e.g., from notification links)
  useEffect(() => {
    if (typeof window === 'undefined' || itemsLoading || !items?.length) return;

    const hash = window.location.hash;
    if (!hash?.startsWith('#item-')) return;

    const itemId = hash.replace('#item-', '');
    const element = document.getElementById(`item-${itemId}`);

    if (element) {
      // Small delay to ensure DOM is ready
      setTimeout(() => {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setHighlightedItemId(itemId);

        // Clear highlight after animation
        setTimeout(() => {
          setHighlightedItemId(null);
          // Clear the hash from the URL without triggering a navigation
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }, 2000);
      }, 100);
    }
  }, [itemsLoading, items?.length]);

  // Handle scrolling to item when expanding comments from notification
  useEffect(() => {
    if (typeof window === 'undefined' || itemsLoading || !items?.length || !expandCommentsItemId) return;

    const element = document.getElementById(`item-${expandCommentsItemId}`);
    if (element) {
      // Delay to let the comments section expand first
      setTimeout(() => {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 200);
    }
  }, [itemsLoading, items?.length, expandCommentsItemId]);

  // State for tracking if edit URL param has been handled
  const [editUrlHandled, setEditUrlHandled] = useState(false);

  // Gift preferences ref and shake state
  const giftPreferencesRef = useRef<HTMLDivElement>(null);
  const [shakeGiftPreferences, setShakeGiftPreferences] = useState(false);

  const scrollToGiftPreferences = () => {
    if (giftPreferencesRef.current) {
      giftPreferencesRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
      // Trigger shake after scroll completes
      setTimeout(() => {
        setShakeGiftPreferences(true);
        setTimeout(() => setShakeGiftPreferences(false), 600);
      }, 400);
    }
  };

  // Dib actions hook - must be initialized before the group dib details query that uses selectedGroupDibItem
  const {
    callDibs: hookCallDibs,
    undoDibs: hookUndoDibs,
    selectedGroupDibItem: hookSelectedGroupDibItem,
    showStartGroupDibDialog: hookShowStartGroupDibDialog,
    showJoinGroupDibDialog: hookShowJoinGroupDibDialog,
    showLeaveGroupDibDialog: hookShowLeaveGroupDibDialog,
    showGroupDibSettingsDialog: hookShowGroupDibSettingsDialog,
    openStartGroupDib: hookOpenStartGroupDib,
    openJoinGroupDib: hookOpenJoinGroupDib,
    openLeaveGroupDib: hookOpenLeaveGroupDib,
    openGroupDibSettings: hookOpenGroupDibSettings,
    closeGroupDibDialogs: hookCloseGroupDibDialogs,
    handleGroupDibSuccess: hookHandleGroupDibSuccess,
    showQuantitySelector: hookShowQuantitySelector,
    quantitySelectorItem: hookQuantitySelectorItem,
    selectedQuantity: hookSelectedQuantity,
    setSelectedQuantity: hookSetSelectedQuantity,
    openQuantitySelector: hookOpenQuantitySelector,
    closeQuantitySelector: hookCloseQuantitySelector,
    confirmQuantityDib: hookConfirmQuantityDib,
    showUndoConfirm: hookShowUndoConfirm,
    pendingUndoItem: hookPendingUndoItem,
    openUndoConfirm: hookOpenUndoConfirm,
    confirmUndoDibs: hookConfirmUndoDibs,
    cancelUndoDibs: hookCancelUndoDibs,
    showConfetti: hookShowConfetti,
    confettiKey: hookConfettiKey,
    confettiButtonRect: hookConfettiButtonRect,
    triggerConfetti: hookTriggerConfetti,
    showGroupDibOnboarding: hookShowGroupDibOnboarding,
    handleOnboardingComplete: hookHandleOnboardingComplete,
    isDibbing: hookIsDibbing,
    isUndoing: hookIsUndoing,
    helpers: dibHelpers,
  } = useDibActions({
    onSuccess: refetchItems,
    currentUserEmail: session?.user?.email ?? undefined,
  });

  // Basic aliases needed for the group dib details query below
  const selectedGroupDibItem = hookSelectedGroupDibItem;
  const showGroupDibSettingsDialog = hookShowGroupDibSettingsDialog;

  // Linked list state
  const [showLinkWishlistModal, setShowLinkWishlistModal] = useState(false);
  const [showLinkToEventModal, setShowLinkToEventModal] = useState(false);

  // Linked list queries
  // getLinkedList is enabled for all viewers - anyone who can see the wishlist can see its linked items
  // getAvailableToLink is only for owners since only they can link wishlists
  const isOwnerForLinkedLists = wishlist?.owner?.email === session?.user?.email;
  const { data: linkedListData } = trpc.wishlistLink.getLinkedList.useQuery(
    { wishlistId },
    { enabled: !!wishlistId, refetchOnWindowFocus: true, staleTime: 30000 }
  );

  const { data: availableToLink } = trpc.wishlistLink.getAvailableToLink.useQuery(
    { wishlistId },
    { enabled: !!wishlistId && isOwnerForLinkedLists }
  );

  // Query for group dib details (for settings dialog)
  const { data: groupDibDetails, refetch: refetchGroupDibDetails } =
    trpc.dib.getGroupDibDetails.useQuery(
      { itemId: selectedGroupDibItem?.id || '' },
      {
        enabled: !!selectedGroupDibItem && showGroupDibSettingsDialog,
      }
    );

  // Check if we're in a group context (event wishlist)
  // Extract groupId early for conditional queries
  const eventWithGroup = wishlist?.event as { group?: { id: string; name: string } } | undefined;
  const groupId = eventWithGroup?.group?.id;

  // Query comments for the selected item (only if viewing and in group context)
  // IMPORTANT: These queries must be called before any early returns to satisfy React's Rules of Hooks
  const { data: commentsData, refetch: refetchComments } = trpc.comment.listByItem.useQuery(
    {
      itemId: selectedItemForViewComments || '',
      groupId: groupId || '',
    },
    {
      enabled: !!selectedItemForViewComments && !!groupId,
      refetchInterval: 10000, // Poll every 10 seconds for real-time updates
    }
  );
  // Extract comments and isWishlistOwner from the response
  const comments = commentsData?.comments;
  const isViewingOwnWishlistComments = commentsData?.isWishlistOwner ?? false;

  // Query reactions for the selected item (only if viewing and in group context)
  const { data: reactions } = trpc.reaction.listByItem.useQuery(
    {
      itemId: selectedItemForViewReactions || '',
      groupId: groupId || '',
    },
    {
      enabled: !!selectedItemForViewReactions && !!groupId,
    }
  );

  // Get item IDs for fetching comment previews and reaction summaries
  const itemIds = useMemo(() => items?.map((item) => item.id) || [], [items]);

  // Note: Inline comment queries are now handled by useItemComments hook

  // Check ownership for comment previews
  const isOwnWishlistCheck = wishlist?.owner?.email === session?.user?.email;
  const wishlistOwnerId = wishlist?.owner?.id;

  // Track page visit with appropriate wishlist display name
  const pageTitle = useMemo(() => {
    if (!wishlist) return null;
    return getWishlistDisplayName(
      {
        name: wishlist.name,
        type: wishlist.type,
        ownerDisplayName: wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName,
        ownerEmail: wishlist.owner?.email,
        event: wishlist.event,
      },
      { isOwnWishlist: isOwnWishlistCheck }
    );
  }, [wishlist, isOwnWishlistCheck]);
  useTrackPageVisit(pageTitle);

  // Title for pinning - includes event context for better identification
  const pinTitle = useMemo(() => {
    if (!wishlist) return null;
    // For EVENT wishlists, use the event icon and name
    if (wishlist.event) {
      const icon = wishlist.event.icon ? `${wishlist.event.icon} ` : '';
      return `${icon}${wishlist.event.name}`;
    }
    // For other types, use the standard display name
    return getWishlistDisplayName(
      {
        name: wishlist.name,
        type: wishlist.type,
        ownerDisplayName: wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName,
        ownerEmail: wishlist.owner?.email,
      },
      { isOwnWishlist: isOwnWishlistCheck }
    );
  }, [wishlist, isOwnWishlistCheck]);

  // Reactions hook (only in group context and not own wishlist)
  const {
    reactionSummaries,
    toggleReaction: handleToggleReaction,
    removeReaction: handleRemoveReaction,
    isToggling: isTogglingReaction,
    isRemoving: isRemovingReaction,
    availableReactions,
    getReactionIcon,
    refetchReactions: refetchReactionSummaries,
  } = useItemReactions({
    itemIds,
    groupId,
    enabled: itemIds.length > 0 && !!groupId && !isOwnWishlistCheck,
  });

  // Use the item comments hook for inline expandable comments
  const {
    commentPreviews: hookCommentPreviews,
    unreadCounts,
    getCommentsForItem,
    expandedComments,
    toggleExpandComments: hookToggleExpandComments,
    currentExpandedItemId,
    getInputText,
    setInputText,
    getShareWithOwner,
    setShareWithOwner: setInlineShareWithOwner,
    getReplyTarget,
    startReply,
    cancelReply,
    editingCommentId: hookEditingCommentId,
    editCommentText: hookEditCommentText,
    startEditComment: hookStartEditComment,
    saveEditComment: hookSaveEditComment,
    cancelEditComment: hookCancelEditComment,
    setEditCommentText: hookSetEditCommentText,
    submitComment,
    deleteComment: hookDeleteComment,
    getDisplayLimit,
    loadMoreComments,
    shakeCommentInput,
    hasDraftComment: hookHasDraftComment,
    isSubmitting: isSubmittingComment,
    isDeleting: isDeletingComment,
    isUpdating: isUpdatingComment,
    refetchCommentPreviews: hookRefetchCommentPreviews,
    refetchUnreadCounts,
    refetchInlineComments: hookRefetchInlineComments,
  } = useItemComments({
    itemIds,
    groupId,
    wishlistOwnerId,
    enabled: itemIds.length > 0 && !!groupId,
    initialExpandedItemId: expandCommentsItemId,
    highlightedCommentId: activeHighlightedCommentId || undefined,
    onClearHighlight: handleClearCommentHighlight,
  });

  // Alias hook values for backward compatibility
  const commentPreviews = hookCommentPreviews;
  const refetchCommentPreviews = hookRefetchCommentPreviews;
  const refetchInlineComments = hookRefetchInlineComments;

  // Alias dib helpers for backward compatibility with WishlistItem type
  // Note: useDibActions hook was initialized earlier (before the group dib details query)
  // Note: WishlistItem is compatible with WishlistItemWithDibs interface
  const getItemDib = useCallback((item: WishlistItem) => {
    return dibHelpers.getItemDib(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  const isItemDibbed = useCallback((item: WishlistItem) => {
    return dibHelpers.isItemDibbed(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  const isItemFullyClaimed = useCallback((item: WishlistItem) => {
    return dibHelpers.isItemFullyClaimed(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  const isItemDibbedByCurrentUser = useCallback((item: WishlistItem) => {
    return dibHelpers.isItemDibbedByCurrentUser(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  // More dib helper wrappers using the hook's helpers
  const isItemOnlyDibbedByCurrentUser = useCallback((item: WishlistItem) => {
    return dibHelpers.isItemOnlyDibbedByCurrentUser(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  const isGroupDibEligible = useCallback((item: WishlistItem) => {
    return dibHelpers.isGroupDibEligible(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  const hasGroupDib = useCallback((item: WishlistItem) => {
    return dibHelpers.hasGroupDib(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  const getGroupDibInitiator = useCallback((item: WishlistItem) => {
    return dibHelpers.getGroupDibInitiator(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  const isUserInGroupDib = useCallback((item: WishlistItem) => {
    return dibHelpers.isUserInGroupDib(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  const isUserGroupDibInitiator = useCallback((item: WishlistItem) => {
    return dibHelpers.isUserGroupDibInitiator(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  const getGroupDibParticipantCount = useCallback((item: WishlistItem) => {
    return dibHelpers.getGroupDibParticipantCount(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  const getUserShareAmount = useCallback((item: WishlistItem) => {
    return dibHelpers.getUserShareAmount(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  const getAvailableQuantity = useCallback((item: WishlistItem) => {
    return dibHelpers.getAvailableQuantity(item as WishlistItemWithDibs);
  }, [dibHelpers]);

  // Alias dib state for backward compatibility
  // Note: selectedGroupDibItem and showGroupDibSettingsDialog are aliased earlier (before group dib details query)
  const showQuantitySelector = hookShowQuantitySelector;
  const quantitySelectorItem = hookQuantitySelectorItem;
  const selectedDibQuantity = hookSelectedQuantity;
  const setSelectedDibQuantity = hookSetSelectedQuantity;
  const showStartGroupDibDialog = hookShowStartGroupDibDialog;
  const showJoinGroupDibDialog = hookShowJoinGroupDibDialog;
  const showLeaveGroupDibDialog = hookShowLeaveGroupDibDialog;
  // showGroupDibSettingsDialog - already declared above
  // selectedGroupDibItem - already declared above
  const showUndoDibConfirm = hookShowUndoConfirm;
  const pendingUndoDibItem = hookPendingUndoItem;
  const showConfetti = hookShowConfetti;
  const confettiKey = hookConfettiKey;
  const confettiButtonRect = hookConfettiButtonRect;

  // Alias dib actions for backward compatibility (with WishlistItem type wrappers)
  const setShowQuantitySelector = useCallback((show: boolean) => {
    if (show) {
      // Can't open without an item - this should go through openQuantitySelector
      console.warn('Use openQuantitySelector(item) instead of setShowQuantitySelector(true)');
    } else {
      hookCloseQuantitySelector();
    }
  }, [hookCloseQuantitySelector]);

  const setQuantitySelectorItem = useCallback((item: WishlistItem | null) => {
    if (item) {
      hookOpenQuantitySelector(item as WishlistItemWithDibs);
    } else {
      hookCloseQuantitySelector();
    }
  }, [hookOpenQuantitySelector, hookCloseQuantitySelector]);

  const setSelectedGroupDibItem = useCallback((item: WishlistItem | null) => {
    if (!item) {
      hookCloseGroupDibDialogs();
    }
    // Note: Can't set item directly - use openStartGroupDib/openJoinGroupDib/etc.
  }, [hookCloseGroupDibDialogs]);

  const setShowStartGroupDibDialog = useCallback((show: boolean) => {
    if (!show) {
      hookCloseGroupDibDialogs();
    }
    // Note: Can't open directly - use openStartGroupDib(item)
  }, [hookCloseGroupDibDialogs]);

  const setShowJoinGroupDibDialog = useCallback((show: boolean) => {
    if (!show) {
      hookCloseGroupDibDialogs();
    }
  }, [hookCloseGroupDibDialogs]);

  const setShowLeaveGroupDibDialog = useCallback((show: boolean) => {
    if (!show) {
      hookCloseGroupDibDialogs();
    }
  }, [hookCloseGroupDibDialogs]);

  const setShowGroupDibSettingsDialog = useCallback((show: boolean) => {
    if (!show) {
      hookCloseGroupDibDialogs();
    }
  }, [hookCloseGroupDibDialogs]);

  const setShowUndoDibConfirm = useCallback((show: boolean) => {
    if (!show) {
      hookCancelUndoDibs();
    }
  }, [hookCancelUndoDibs]);

  const setPendingUndoDibItem = useCallback((item: WishlistItem | null) => {
    if (item) {
      hookOpenUndoConfirm(item as WishlistItemWithDibs);
    } else {
      hookCancelUndoDibs();
    }
  }, [hookOpenUndoConfirm, hookCancelUndoDibs]);


  // Filter function for hiding claimed items and excluding gift ideas from main list
  const filterItem = useCallback(
    (item: WishlistItem) => {
      // Gift ideas should only appear in the Offlist Ideas section, not in the main items list
      if (item.type === 'GIFT_IDEA') {
        return false;
      }
      if (hideClaimedItems && isItemFullyClaimed(item)) {
        return false;
      }
      return true;
    },
    [hideClaimedItems, isItemFullyClaimed]
  );

  // Sort function based on selected sort option
  const sortItemsFn = useCallback(
    (a: WishlistItem, b: WishlistItem) => {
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

  // Callback to collapse comments when drag starts
  const handleDragStartCallback = useCallback(() => {
    if (currentExpandedItemId) {
      hookToggleExpandComments(currentExpandedItemId);
    }
  }, [currentExpandedItemId, hookToggleExpandComments]);

  // Drag-and-drop hook
  // IMPORTANT: This hook must be called before any early returns to satisfy React's Rules of Hooks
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
    wishlistId,
    items: items as WishlistItem[] | undefined,
    enabled: true,
    onReorderSuccess: refetchItems,
    filterItem,
    sortItems: sortItemsFn,
    onDragStart: handleDragStartCallback,
  });

  // Check if there's a draft comment or editing in progress (blocks dragging)
  // Note: hasDraftComment is now provided by useItemComments hook as hookHasDraftComment
  const hasDraftComment = hookHasDraftComment;

  // Scroll to show the user where the draft comment is when they try to drag
  const handleDraftDragAttempt = useCallback(() => {
    // Use the currently expanded item which has the draft
    if (currentExpandedItemId) {
      const element = document.getElementById(`comment-input-${currentExpandedItemId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [currentExpandedItemId]);

  // Check if item to delete has any purchased dibs
  // IMPORTANT: This useMemo must be called before any early returns to satisfy React's Rules of Hooks
  const itemToDeleteHasPurchasedDib = useMemo(() => {
    if (!itemToDelete) return false;
    const dibsArray = Array.isArray(itemToDelete.dibs) ? itemToDelete.dibs : [];
    return dibsArray.some((dib: { purchased?: boolean; participantPurchased?: boolean }) =>
      dib.purchased || dib.participantPurchased
    );
  }, [itemToDelete]);

  // Sort gift ideas - by date added (most recent first) for priority sort, or by price when price sorting
  // Gift ideas are now unified with items (type='GIFT_IDEA'), filtered from the items list
  const sortedGiftIdeas = useMemo(() => {
    if (!items) return [];

    // Filter items to only gift ideas (type='GIFT_IDEA')
    const giftIdeas = items.filter((item) => item.type === 'GIFT_IDEA');
    if (giftIdeas.length === 0) return [];

    return [...giftIdeas].sort((a, b) => {
      if (sortBy === 'price-low') {
        return (Number(a.price) || 0) - (Number(b.price) || 0);
      } else if (sortBy === 'price-high') {
        return (Number(b.price) || 0) - (Number(a.price) || 0);
      }
      // Default: sort by date added (most recent first)
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [items, sortBy]);

  // Populate edit idea form when editingIdeaId changes
  useEffect(() => {
    if (editingIdeaId && sortedGiftIdeas) {
      const idea = sortedGiftIdeas.find((i) => i.id === editingIdeaId);
      if (idea) {
        setEditIdea({
          name: idea.name || '',
          notes: idea.notes || '',
          url: idea.url || '',
          price: idea.price ? String(idea.price) : '',
          quantity: idea.quantity ? String(idea.quantity) : '1',
          thumbnailUrl: idea.thumbnailUrl || '',
          priority: 'MEDIUM',
          size: idea.size || '',
          color: idea.color || '',
          colorHex: idea.colorHex || '',
          shipDirectlyToOwner: false,
          visibility: 'visible',
        });
      }
    }
  }, [editingIdeaId, sortedGiftIdeas]);

  // Auto-save draft effect - saves after 5 seconds of inactivity when user has started entering data
  useEffect(() => {
    // Only auto-save when the add dialog is open and there's meaningful content
    if (!showAddItemDialog) return;
    if (!newItem.name.trim()) return; // Need at least a name to save

    // If we already have an auto-saved draft for this item, update it instead of creating new
    const timeoutId = setTimeout(async () => {
      try {
        setIsAutoSaving(true);

        if (autoSaveDraftId) {
          // Update existing draft
          await updateItem.mutateAsync({
            id: autoSaveDraftId,
            name: newItem.name,
            notes: newItem.notes || null,
            url: newItem.url || null,
            price: newItem.price ? parseFloat(newItem.price) : null,
            priority: newItem.priority,
            quantity: newItem.quantity ? parseInt(newItem.quantity) : 1,
            thumbnailUrl: newItem.thumbnailUrl || null,
            size: newItem.size || null,
            color: newItem.color || null,
            colorHex: newItem.colorHex || null,
            shipDirectlyToOwner: newItem.shipDirectlyToOwner,
          });
        } else {
          // Create new draft
          const result = await createItem.mutateAsync({
            wishlistId,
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
            shipDirectlyToOwner: newItem.shipDirectlyToOwner,
            isDraft: true,
          });
          if (result?.id) {
            setAutoSaveDraftId(result.id);
          }
        }

        setLastAutoSaveTime(new Date());
        refetchItems();
      } catch {
        // Silent fail for auto-save - user can still manually save
      } finally {
        setIsAutoSaving(false);
      }
    }, 5000); // 5 seconds of inactivity

    return () => clearTimeout(timeoutId);
  }, [
    showAddItemDialog,
    newItem.name,
    newItem.notes,
    newItem.url,
    newItem.price,
    newItem.priority,
    newItem.quantity,
    newItem.thumbnailUrl,
    newItem.size,
    newItem.color,
    newItem.colorHex,
    newItem.shipDirectlyToOwner,
    autoSaveDraftId,
    wishlistId,
    createItem,
    updateItem,
    refetchItems,
  ]);

  // Reset auto-save state when dialog closes
  useEffect(() => {
    if (!showAddItemDialog) {
      setAutoSaveDraftId(null);
      setLastAutoSaveTime(null);
    }
  }, [showAddItemDialog]);

  // URL field handlers for new item - auto-fetch on blur
  // IMPORTANT: These useCallback hooks must be called before any early returns to satisfy React's Rules of Hooks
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

  // Helper: Convert file to base64 data URL
  const fileToDataUrl = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  // Helper: Fetch metadata from URL for Add Item
  // Now uses the useUrlMetadata hook which handles URL expansion and metadata fetching
  const handleFetchMetadataForNewItem = async (silent = false) => {
    if (!newItem.url) {
      if (!silent) notifications.error('Please enter a URL first');
      return;
    }
    const result = await fetchNewItemMetadata(newItem.url, { silent });
    if (result && !silent) {
      notifications.success('Fetched item details from URL!');
    } else if (!result && !silent) {
      notifications.error('Could not fetch details from URL');
    }
  };

  // Helper: Fetch metadata from URL for Edit Item
  // Now uses the useUrlMetadata hook which handles URL expansion and metadata fetching
  const handleFetchMetadataForEditItem = async (silent = false) => {
    if (!editItemData.url) {
      if (!silent) notifications.error('Please enter a URL first');
      return;
    }
    const result = await fetchEditItemMetadata(editItemData.url, { silent });
    if (result && !silent) {
      notifications.success('Fetched item details from URL!');
    } else if (!result && !silent) {
      notifications.error('Could not fetch details from URL');
    }
  };

  // Helper: Handle image upload for Add Item
  const handleImageUploadForNewItem = async (file: File) => {
    try {
      const dataUrl = await fileToDataUrl(file);
      // Upload the image to get a URL (don't send base64 in create mutation)
      const result = await uploadItemImage.mutateAsync({
        imageData: dataUrl,
        filename: file.name,
      });
      setNewItem({ ...newItem, thumbnailUrl: result.url });
      notifications.success('Image uploaded!');
    } catch {
      notifications.error('Failed to upload image');
    }
  };

  // Helper: Handle image upload for Edit Item
  const handleImageUploadForEditItem = async (file: File) => {
    try {
      const dataUrl = await fileToDataUrl(file);
      // Upload the image to get a URL (don't send base64 in update mutation)
      const result = await uploadItemImage.mutateAsync({
        imageData: dataUrl,
        filename: file.name,
      });
      setEditItemData({ ...editItemData, thumbnailUrl: result.url });
      notifications.success('Image uploaded!');
    } catch {
      notifications.error('Failed to upload image');
    }
  };

  const handleAddItem = async (isDraft = false) => {
    try {
      // If we have an auto-saved draft, update it and optionally publish
      if (autoSaveDraftId) {
        // Update the draft with latest changes
        await updateItem.mutateAsync({
          id: autoSaveDraftId,
          name: newItem.name,
          notes: newItem.notes || null,
          url: newItem.url || null,
          price: newItem.price ? parseFloat(newItem.price) : null,
          priority: newItem.priority,
          quantity: newItem.quantity ? parseInt(newItem.quantity) : 1,
          thumbnailUrl: newItem.thumbnailUrl || null,
          size: newItem.size || null,
          color: newItem.color || null,
          colorHex: newItem.colorHex || null,
          shipDirectlyToOwner: newItem.shipDirectlyToOwner,
        });

        // If not saving as draft, publish it
        if (!isDraft) {
          await publishItem.mutateAsync({ id: autoSaveDraftId });
        }
      } else {
        // No auto-saved draft, create a new item
        await createItem.mutateAsync({
          wishlistId,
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
          shipDirectlyToOwner: newItem.shipDirectlyToOwner,
          isDraft,
        });
      }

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
        shipDirectlyToOwner: false,
      });
      setAutoSaveDraftId(null);
      setLastAutoSaveTime(null);
      refetchItems();
      notifications.success(isDraft ? 'Item saved as draft!' : 'Item added!');
    } catch (error) {
      notifications.error('Failed to add item', error);
    }
  };

  // Gift Idea Handlers
  const handleImageUploadForIdea = async (file: File) => {
    try {
      const dataUrl = await fileToDataUrl(file);
      const result = await uploadItemImage.mutateAsync({
        imageData: dataUrl,
        filename: file.name,
      });
      setNewIdea({ ...newIdea, thumbnailUrl: result.url });
      notifications.success('Image uploaded!');
    } catch {
      notifications.error('Failed to upload image');
    }
  };

  const handleFetchMetadataForIdea = async () => {
    if (!newIdea.url) {
      notifications.error('Please enter a URL first');
      return;
    }

    setIsFetchingIdeaMetadata(true);
    try {
      const result = await utils.item.fetchMetadata.fetch({ url: newIdea.url });

      if (result.success && result.data) {
        const updates: Partial<typeof newIdea> = {};
        if (!newIdea.name && result.data.title) updates.name = result.data.title;
        if (result.data.image) updates.thumbnailUrl = result.data.image;
        if (!newIdea.price && result.data.price !== undefined) updates.price = String(result.data.price);
        if (result.data.expandedUrl) updates.url = result.data.expandedUrl;

        setNewIdea((prev) => ({ ...prev, ...updates }));
        notifications.success('Fetched item details from URL!');
      } else {
        notifications.error('Could not fetch details from URL');
      }
    } catch {
      notifications.error('Failed to fetch URL metadata');
    } finally {
      setIsFetchingIdeaMetadata(false);
    }
  };

  const handleAddIdea = async () => {
    try {
      // Gift ideas are now created as items with type: 'GIFT_IDEA'
      await createItem.mutateAsync({
        wishlistId,
        name: newIdea.name.trim(),
        notes: newIdea.notes || undefined,
        url: newIdea.url || undefined,
        price: newIdea.price ? parseFloat(newIdea.price) : undefined,
        quantity: parseInt(newIdea.quantity) || 1,
        thumbnailUrl: newIdea.thumbnailUrl || undefined,
        size: newIdea.size || undefined,
        color: newIdea.color || undefined,
        colorHex: newIdea.colorHex || undefined,
        type: 'GIFT_IDEA',
        visibleToGroup: newIdea.visibility !== 'hidden',
        allowGroupDibs: newIdea.visibility === 'chip-in',
      });
      setShowAddIdeaDialog(false);
      setNewIdea({ ...EMPTY_IDEA_FORM_DATA });
      refetchItems();
      notifications.success('Gift idea added!');
    } catch (error) {
      notifications.error('Failed to add gift idea', error);
    }
  };

  // Handler: Edit offlist idea
  const handleEditIdea = async () => {
    if (!editingIdeaId) return;

    try {
      await updateItem.mutateAsync({
        id: editingIdeaId,
        name: editIdea.name.trim(),
        notes: editIdea.notes || null,
        url: editIdea.url || null,
        price: editIdea.price ? parseFloat(editIdea.price) : null,
        quantity: editIdea.quantity ? parseInt(editIdea.quantity) : 1,
        thumbnailUrl: editIdea.thumbnailUrl || null,
        size: editIdea.size || null,
        color: editIdea.color || null,
        colorHex: editIdea.colorHex || null,
      });
      setShowEditIdeaDialog(false);
      setEditingIdeaId(null);
      setEditIdea({ ...EMPTY_IDEA_FORM_DATA });
      refetchItems();
      notifications.success('Offlist idea updated!');
    } catch (error) {
      notifications.error('Failed to update offlist idea', error);
    }
  };

  // Helper: Fetch metadata from URL for Edit Idea
  const handleFetchMetadataForEditIdea = async () => {
    if (!editIdea.url) {
      notifications.error('Please enter a URL first');
      return;
    }

    setIsFetchingEditIdeaMetadata(true);
    try {
      const result = await utils.item.fetchMetadata.fetch({ url: editIdea.url });

      if (result.success && result.data) {
        const updates: Partial<typeof editIdea> = {};
        if (!editIdea.name && result.data.title) updates.name = result.data.title;
        if (result.data.image) updates.thumbnailUrl = result.data.image;
        if (!editIdea.price && result.data.price !== undefined) updates.price = String(result.data.price);
        if (result.data.expandedUrl) updates.url = result.data.expandedUrl;

        setEditIdea((prev) => ({ ...prev, ...updates }));
        notifications.success('Fetched item details from URL!');
      } else {
        notifications.error('Could not fetch details from URL');
      }
    } catch {
      notifications.error('Failed to fetch URL metadata');
    } finally {
      setIsFetchingEditIdeaMetadata(false);
    }
  };

  // Helper: Image upload for Edit Idea
  const handleImageUploadForEditIdea = async (file: File) => {
    try {
      const dataUrl = await fileToDataUrl(file);
      const result = await uploadItemImage.mutateAsync({
        imageData: dataUrl,
        filename: file.name,
      });
      setEditIdea({ ...editIdea, thumbnailUrl: result.url });
      notifications.success('Image uploaded!');
    } catch {
      notifications.error('Failed to upload image');
    }
  };

  const handleOpenEditDialog = useCallback((item: WishlistItem & { shipDirectlyToOwner?: boolean }) => {
    setEditingItem(item);
    setEditItemData({
      name: item.name,
      notes: item.notes || '',
      url: item.url || '',
      price: item.price ? item.price.toString() : '',
      priority: item.priority,
      quantity: item.quantity ? item.quantity.toString() : '1',
      thumbnailUrl: item.thumbnailUrl || '',
      size: item.size || '',
      color: item.color || '',
      colorHex: (item as { colorHex?: string }).colorHex || '',
      shipDirectlyToOwner: item.shipDirectlyToOwner || false,
    });
    // Reset edit warning acknowledgment state
    setEditWarningAcknowledged(false);
    setShowEditItemDialog(true);
  }, []);

  // Handle auto-opening edit dialog from URL param (e.g., from drafts page)
  useEffect(() => {
    if (typeof window === 'undefined' || itemsLoading || !items?.length || !editItemId || editUrlHandled) return;

    const itemToEdit = items.find(item => item.id === editItemId);
    if (itemToEdit) {
      // Open the edit dialog for this item
      handleOpenEditDialog(itemToEdit as WishlistItem & { shipDirectlyToOwner?: boolean });
      setEditUrlHandled(true);

      // Clear the URL param without triggering navigation
      const url = new URL(window.location.href);
      url.searchParams.delete('edit');
      window.history.replaceState(null, '', url.pathname + url.search);

      // Scroll to the item
      setTimeout(() => {
        const element = document.getElementById(`item-${editItemId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    }
  }, [itemsLoading, items, editItemId, editUrlHandled, handleOpenEditDialog]);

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
        shipDirectlyToOwner: editItemData.shipDirectlyToOwner,
      });
      setShowEditItemDialog(false);
      setEditingItem(null);
      refetchItems();
      notifications.success('Item updated!');
    } catch (error) {
      notifications.error('Failed to update item', error);
    }
  };

  const handlePublishItem = async () => {
    if (!editingItem) return;

    try {
      // First save any changes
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
        shipDirectlyToOwner: editItemData.shipDirectlyToOwner,
      });
      // Then publish
      await publishItem.mutateAsync({ id: editingItem.id });
      setShowEditItemDialog(false);
      setEditingItem(null);
      refetchItems();
      notifications.success('Item published!');
    } catch (error) {
      notifications.error('Failed to publish item', error);
    }
  };

  const handleOpenDeleteDialog = (item: WishlistItem) => {
    setItemToDelete(item);
    // Reset delete acknowledgment state
    setDeleteAcknowledged(false);
    setDeleteDibbersRevealed(false);
    setRevealedDeleteDibbers([]);
    setShowDeleteDialog(true);
  };

  const handleRevealDeleteDibbers = async () => {
    if (!itemToDelete) return;

    try {
      const result = await revealDibbers.mutateAsync({ itemId: itemToDelete.id });
      setRevealedDeleteDibbers(result.dibbers);
      setDeleteDibbersRevealed(true);
      setShowDeleteRevealConfirmModal(false);
    } catch (error) {
      notifications.error('Failed to reveal dibbers', error);
    }
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete) return;

    // Check if item has dibs that are not purchased - require acknowledgment
    const dibsArray = Array.isArray(itemToDelete.dibs) ? itemToDelete.dibs : [];
    const hasDibs = dibsArray.length > 0;
    const hasPurchasedDib = dibsArray.some((dib: { purchased?: boolean; participantPurchased?: boolean }) =>
      dib.purchased || dib.participantPurchased
    );

    // If purchased, don't allow deletion at all (handled by UI)
    if (hasPurchasedDib) {
      notifications.error('Cannot delete item', 'This item has been marked as purchased.');
      return;
    }

    try {
      // Pass confirmedContact if item has dibs and user acknowledged
      await deleteItem.mutateAsync({
        id: itemToDelete.id,
        confirmedContact: hasDibs ? deleteAcknowledged : undefined
      });
      setShowDeleteDialog(false);
      setItemToDelete(null);
      // Reset acknowledgment state
      setDeleteAcknowledged(false);
      setDeleteDibbersRevealed(false);
      setRevealedDeleteDibbers([]);
      refetchItems();
      notifications.success('Item deleted!');
    } catch (error) {
      notifications.error('Failed to delete item', error);
    }
  };

  // Helper to calculate available quantity for an item
  // Note: getAvailableQuantity is now defined earlier using dibHelpers

  // Helper to convert number to written word (for 1-100)
  const numberToWord = (n: number): string => {
    if (n > 100) return n.toString();
    const ones = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
      'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
    const tens = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    if (n < 20) return ones[n];
    if (n < 100) {
      const ten = Math.floor(n / 10);
      const one = n % 10;
      return one === 0 ? tens[ten] : `${tens[ten]}-${ones[one]}`;
    }
    return 'one hundred';
  };

  // Helper to render item content with WishlistItemCard and InlineCommentsSection
  // Used by both regular items and offlist ideas for feature parity
  const renderItemContent = (
    item: WishlistItem & {
      colorHex?: string;
      createdAt?: Date;
      isOwnIdea?: boolean;
      addedByUserEffectiveDisplayName?: string | null;
      addedByUserEffectiveAvatarUrl?: string | null;
      addedByUser?: { displayName?: string | null } | null;
      visibleToGroup?: boolean;
    },
    options?: {
      subtitle?: React.ReactNode;
      canManageItem?: boolean;
      onEdit?: () => void;
      onDelete?: () => void;
    }
  ) => {
    // Transform item to WishlistItemData format
    const itemData: WishlistItemData = {
      id: item.id,
      name: item.name,
      notes: item.notes ?? null,
      url: item.url ?? null,
      price: item.price?.toString() ?? null,
      quantity: item.quantity,
      priority: item.priority as 'HIGH' | 'MEDIUM' | 'LOW',
      sortOrder: item.sortOrder,
      thumbnailUrl: item.thumbnailUrl ?? null,
      size: item.size ?? null,
      color: item.color ?? null,
      colorHex: item.colorHex ?? null,
      createdAt: item.createdAt ?? new Date(),
      dibs: Array.isArray(item.dibs)
        ? item.dibs.map((dib: {
            id: string;
            type: string;
            quantity?: number;
            purchased: boolean;
            userId?: string;
            groupDibId?: string | null;
            user?: { id?: string; email: string; displayName?: string | null };
            userEffectiveDisplayName?: string | null;
          }) => ({
            id: dib.id,
            type: dib.type as 'INDIVIDUAL' | 'GROUP_INITIATOR' | 'GROUP_PARTICIPANT',
            quantity: dib.quantity || 1,
            purchased: dib.purchased,
            userId: dib.userId || dib.user?.id || '',
            groupId: dib.groupDibId ?? null,
            user: dib.user ? { email: dib.user.email, displayName: dib.user.displayName } : undefined,
            effectiveDisplayName: dib.userEffectiveDisplayName ?? null,
          }))
        : [],
      hasDibs: Array.isArray(item.dibs) && item.dibs.length > 0,
      totalClaimed: Array.isArray(item.dibs) ? item.dibs.reduce((sum: number, dib: { quantity?: number }) => sum + (dib.quantity || 1), 0) : 0,
    };

    // Determine if dibs should be shown (not for owners, collaborators, or recipients)
    const showDibs = !isOwnWishlist && !isCollaborator && !isRecipient;

    return (
      <Card className="border border-base-300">
        <CardContent className="p-4 sm:p-6">
          <WishlistItemCard
            item={itemData}
            renderWithoutCard={true}
            canDib={showDibs}
            onCallDibs={showDibs ? (_cardItem: WishlistItemData, buttonRect?: DOMRect) => {
              handleDibButtonClick(item, buttonRect);
            } : undefined}
            onUndoDibs={showDibs ? () => handleUndoDibsClick(item) : undefined}
            onStartGroupDib={showDibs && isGroupContext ? (_cardItem: WishlistItemData, buttonRect?: DOMRect) => handleStartGroupDib(item, buttonRect) : undefined}
            onJoinGroupDib={showDibs && isGroupContext ? (_cardItem: WishlistItemData, buttonRect?: DOMRect) => handleJoinGroupDib(item, buttonRect) : undefined}
            onGroupDibSettings={showDibs ? () => {
              hookOpenGroupDibSettings(item as WishlistItemWithDibs);
            } : undefined}
            onLeaveGroupDib={showDibs ? () => hookOpenLeaveGroupDib(item as WishlistItemWithDibs) : undefined}
            isDibPending={callDibs.isPending || undoDibs.isPending}
            shippingAddress={wishlist?.ownerShippingAddress}
            shipDirectlyToOwner={item.shipDirectlyToOwner}
            canManageItem={options?.canManageItem ?? canManageItems}
            onEdit={options?.onEdit ? () => options.onEdit?.() : (cardItem: WishlistItemData) => handleOpenEditDialog(item)}
            onDelete={options?.onDelete ? () => options.onDelete?.() : (cardItem: WishlistItemData) => handleOpenDeleteDialog(item)}
            groupId={isGroupContext ? groupId : undefined}
            reactionSummary={isGroupContext && !isOwnWishlist ? reactionSummaries?.[item.id] : undefined}
            onToggleReaction={isGroupContext && !isOwnWishlist ? (emoji) => handleToggleReaction(item.id, emoji) : undefined}
            isTogglingReaction={isTogglingReaction}
            commentCount={isGroupContext && wishlist?.visibility !== 'PUBLIC' ? (commentPreviews?.[item.id]?.count || 0) : undefined}
            unreadCount={isGroupContext && wishlist?.visibility !== 'PUBLIC' ? getUnreadCount(item.id) : undefined}
            isCommentsExpanded={isGroupContext && wishlist?.visibility !== 'PUBLIC' ? (expandedComments[item.id] || false) : undefined}
            onToggleComments={isGroupContext && wishlist?.visibility !== 'PUBLIC' ? () => handleToggleExpandComments(item.id) : undefined}
            subtitle={options?.subtitle}
            isActive={activeMobileItemId === item.id}
            onSetActive={setActiveMobileItemId}
          />

          {/* Expandable inline comments section - hidden for public wishlists */}
          {isGroupContext && wishlist?.visibility !== 'PUBLIC' && (
            <InlineCommentsSection
              itemId={item.id}
              isExpanded={expandedComments[item.id] || false}
              comments={getCommentsForItem(item.id)}
              displayLimit={getDisplayLimit(item.id)}
              totalCount={commentPreviews?.[item.id]?.count || 0}
              inputText={getInputText(item.id)}
              onInputChange={(text) => setInputText(item.id, text)}
              shareWithOwner={getShareWithOwner(item.id)}
              onShareWithOwnerChange={(share) => setInlineShareWithOwner(item.id, share)}
              onSubmit={() => handleInlineExpandedCommentSubmit(item.id)}
              isSubmitting={isSubmittingComment}
              shakeInput={shakeCommentInput === item.id}
              onClose={() => handleToggleExpandComments(item.id)}
              replyTarget={getReplyTarget(item.id)}
              onStartReply={(commentId, userName, isVisible) => startReply(item.id, commentId, userName, isVisible)}
              onCancelReply={() => cancelReply(item.id)}
              editingCommentId={hookEditingCommentId}
              editCommentText={hookEditCommentText}
              onStartEdit={hookStartEditComment}
              onSaveEdit={() => hookSaveEditComment(item.id)}
              onCancelEdit={hookCancelEditComment}
              onEditTextChange={hookSetEditCommentText}
              isUpdating={isUpdatingComment}
              onDeleteComment={(commentId) => hookDeleteComment(commentId, item.id)}
              onLoadMore={() => handleLoadMoreComments(item.id)}
              currentUserEmail={session?.user?.email || ''}
              currentUserName={session?.user?.name || 'You'}
              currentUserAvatar={session?.user?.image || null}
              isWishlistOwner={isOwnWishlistCheck}
              showShareWithOwnerToggle={!isOwnWishlistCheck}
              highlightedCommentId={expandCommentsItemId === item.id ? activeHighlightedCommentId : null}
              onClearHighlight={handleClearCommentHighlight}
            />
          )}
        </CardContent>
      </Card>
    );
  };

  const handleCallDibs = async (itemId: string, quantity?: number, buttonRect?: DOMRect) => {
    try {
      await callDibs.mutateAsync({ itemId, quantity });
      refetchItems();
      const message = quantity && quantity > 1 ? `Dibbed ${quantity} items!` : 'Dibbed!';
      notifications.successWithUndo(message, async () => {
        try {
          await undoDibs.mutateAsync({ itemId });
          refetchItems();
        } catch {
          notifications.error('Failed to undo dibs');
        }
      });
      setShowQuantitySelector(false);
      setQuantitySelectorItem(null);
      setSelectedDibQuantity(1);

      // Trigger confetti celebration
      // Use event's confetti style if linked to event, otherwise use wishlist's confetti style
      const eventConfettiStyle = (wishlist?.event as any)?.confettiStyle;
      const wishlistConfettiStyle = wishlist?.confettiStyle;
      const isOwnerBasedList = wishlist?.type === 'BIRTHDAY';
      const shouldShowConfetti =
        (eventConfettiStyle && eventConfettiStyle !== 'none') ||
        (wishlistConfettiStyle && wishlistConfettiStyle !== 'none') ||
        isOwnerBasedList;

      if (shouldShowConfetti) {
        // Trigger confetti with button position for explosive types
        hookTriggerConfetti(buttonRect);
      }
    } catch (error) {
      notifications.error('Failed to call dibs', error);
    }
  };

  // Handle dib button click - show selector for multi-quantity items
  const handleDibButtonClick = (item: WishlistItem, buttonRect?: DOMRect) => {
    // If user is not authenticated, show auth modal
    if (isGuest) {
      setPendingDibItemId(item.id);
      setShowAuthDibModal(true);
      return;
    }

    const availableQty = getAvailableQuantity(item);
    if (availableQty === 1) {
      // Single item or only 1 remaining - dib immediately
      handleCallDibs(item.id, 1, buttonRect);
    } else {
      // Multi-quantity - show selector (store button rect for later confetti)
      setPendingConfettiButtonRect(buttonRect);
      setQuantitySelectorItem(item);
      setSelectedDibQuantity(1);
      setShowQuantitySelector(true);
    }
  };

  // Show confirmation dialog before undoing dibs
  const handleUndoDibsClick = (item: WishlistItem) => {
    setPendingUndoDibItem(item);
    setShowUndoDibConfirm(true);
  };

  const handleConfirmUndoDibs = async () => {
    if (!pendingUndoDibItem) return;
    try {
      await undoDibs.mutateAsync({ itemId: pendingUndoDibItem.id });
      refetchItems();
      notifications.success('Dibs removed!');
    } catch (error) {
      notifications.error('Failed to undo dibs', error);
    } finally {
      setShowUndoDibConfirm(false);
      setPendingUndoDibItem(null);
    }
  };

  const handleCancelUndoDibs = () => {
    setShowUndoDibConfirm(false);
    setPendingUndoDibItem(null);
  };

  // Handlers for linked list items - use same mutations as main items
  const handleLinkedItemDib = async (item: WishlistItemData) => {
    try {
      await callDibs.mutateAsync({ itemId: item.id, quantity: 1 });
      notifications.successWithUndo('Dibbed!', async () => {
        try {
          await undoDibs.mutateAsync({ itemId: item.id });
        } catch {
          notifications.error('Failed to undo dibs');
        }
      });
    } catch (error) {
      notifications.error('Failed to call dibs', error);
    }
  };

  const handleLinkedItemUndoDib = async (item: WishlistItemData) => {
    try {
      await undoDibs.mutateAsync({ itemId: item.id });
      notifications.success('Dibs removed!');
    } catch (error) {
      notifications.error('Failed to undo dibs', error);
    }
  };

  // Open start group dib dialog
  const handleStartGroupDib = (item: WishlistItem, buttonRect?: DOMRect) => {
    // If user is not authenticated, show auth modal
    if (isGuest) {
      setPendingDibItemId(item.id);
      setShowAuthDibModal(true);
      return;
    }
    hookOpenStartGroupDib(item as WishlistItemWithDibs, buttonRect);
  };

  // Handle Add Offlist click - requires authentication
  const handleAddOfflistClick = () => {
    if (isGuest) {
      // For guests, show the offlist-specific auth modal
      setShowAuthOfflistModal(true);
      return;
    }
    // For public lists without a group, force visibility to 'hidden'
    if (!eventGroupId) {
      setNewIdea({ ...EMPTY_IDEA_FORM_DATA, visibility: 'hidden' });
    } else {
      setNewIdea({ ...EMPTY_IDEA_FORM_DATA });
    }
    setShowAddIdeaDialog(true);
  };

  // Handle clicking on "group dibbed!" button
  // - For initiators: always open settings dialog
  // - For participants: open leave dialog (unless clicking settings icon)
  const handleGroupDibButtonClick = (
    item: WishlistItem,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();

    // If user is the initiator, always open settings
    if (isUserGroupDibInitiator(item)) {
      hookOpenGroupDibSettings(item as WishlistItemWithDibs);
    } else {
      // For participants, check if click was on the settings icon
      const target = e.target as HTMLElement;
      if (target.closest('[data-group-dib-settings]')) {
        hookOpenGroupDibSettings(item as WishlistItemWithDibs);
      } else {
        // Clicking anywhere else triggers leave flow
        hookOpenLeaveGroupDib(item as WishlistItemWithDibs);
      }
    }
  };

  // Open join group dib dialog
  const handleJoinGroupDib = (item: WishlistItem, buttonRect?: DOMRect) => {
    hookOpenJoinGroupDib(item as WishlistItemWithDibs, buttonRect);
  };

  // Success callback for group dib dialogs
  const handleGroupDibSuccess = () => {
    invalidateWishlistQueries();
    hookCloseGroupDibDialogs();
  };

  const handleOpenCommentDialog = (itemId: string) => {
    setSelectedItemForComment(itemId);
    setCommentText('');
    setShowCommentDialog(true);
  };

  const handleCreateComment = async () => {
    if (!selectedItemForComment || !commentText.trim()) return;

    const eventWithGroup = wishlist?.event as { group?: { id: string } } | undefined;
    const groupId = eventWithGroup?.group?.id;
    if (!groupId) {
      notifications.error('Comments are only available for event wishlists');
      return;
    }

    try {
      await createComment.mutateAsync({
        itemId: selectedItemForComment,
        groupId,
        content: commentText,
      });
      setShowCommentDialog(false);
      setCommentText('');
      setSelectedItemForComment(null);
      // Refetch comment previews to update the UI
      refetchCommentPreviews();
      notifications.success('Comment added!');
    } catch (error) {
      notifications.error('Failed to add comment', error);
    }
  };

  // Handler for viewing comments (modal - legacy, keeping for now)
  const handleViewComments = (itemId: string) => {
    setSelectedItemForViewComments(itemId);
    setInlineCommentText('');
    setEditingCommentId(null);
    setShareWithOwner(false);
    setReplyingToCommentId(null);
    setReplyingToUserName(null);
  };

  // Note: Inline comment handlers are now provided by useItemComments hook
  // Creating wrapper functions for backward compatibility
  const handleToggleExpandComments = hookToggleExpandComments;
  const handleLoadMoreComments = loadMoreComments;
  const handleInlineExpandedCommentSubmit = submitComment;

  // Get unread count for an item from database query
  const getUnreadCount = (itemId: string) => {
    return unreadCounts?.[itemId] || 0;
  };

  // Handler for inline comment submission in View Comments dialog
  const handleInlineCommentSubmit = async () => {
    if (!selectedItemForViewComments || !inlineCommentText.trim() || !groupId) return;

    try {
      await createComment.mutateAsync({
        itemId: selectedItemForViewComments,
        groupId,
        content: inlineCommentText,
        visibleToOwner: shareWithOwner,
        parentCommentId: replyingToCommentId || undefined,
      });
      setInlineCommentText('');
      setShareWithOwner(false);
      setReplyingToCommentId(null);
      setReplyingToUserName(null);
      // Refetch comments and previews
      refetchCommentPreviews();
      refetchComments();
    } catch (error) {
      notifications.error('Failed to add comment', error);
    }
  };

  // Handler for starting a reply
  const handleStartReply = (commentId: string, userName: string, isFromOwner: boolean) => {
    setReplyingToCommentId(commentId);
    setReplyingToUserName(userName);
    // If replying to owner's comment, automatically share with owner
    if (isFromOwner) {
      setShareWithOwner(true);
    }
  };

  // Handler for canceling a reply
  const handleCancelReply = () => {
    setReplyingToCommentId(null);
    setReplyingToUserName(null);
  };

  // Handler for starting comment edit
  const handleStartEditComment = (commentId: string, currentContent: string) => {
    setEditingCommentId(commentId);
    setEditCommentText(currentContent);
  };

  // Handler for saving comment edit
  const handleSaveEditComment = async () => {
    if (!editingCommentId || !editCommentText.trim()) return;

    try {
      await updateComment.mutateAsync({
        id: editingCommentId,
        content: editCommentText,
      });
      setEditingCommentId(null);
      setEditCommentText('');
      refetchCommentPreviews();
      notifications.success('Comment updated!');
    } catch (error) {
      notifications.error('Failed to update comment', error);
    }
  };

  // Handler for deleting comment
  const handleDeleteComment = async (commentId: string) => {
    try {
      await deleteComment.mutateAsync({ id: commentId });
      refetchCommentPreviews();
      notifications.success('Comment deleted');
    } catch (error) {
      notifications.error('Failed to delete comment', error);
    }
  };

  // Helper for relative timestamps
  const getRelativeTime = (date: Date | string) => {
    const now = new Date();
    const then = new Date(date);
    const diffMs = now.getTime() - then.getTime();
    const diffSec = Math.floor(diffMs / 1000);
    const diffMin = Math.floor(diffSec / 60);
    const diffHour = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHour / 24);

    if (diffSec < 60) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHour < 24) return `${diffHour}h ago`;
    if (diffDay === 1) return 'yesterday';
    if (diffDay < 7) return `${diffDay}d ago`;
    return then.toLocaleDateString();
  };

  // Build callback URL for auth modal/redirect
  const currentUrl = typeof window !== 'undefined'
    ? window.location.pathname + window.location.search
    : `/wishlists/${wishlistId}${shareToken ? `?token=${shareToken}` : ''}`;

  // Show loading during session check
  if (sessionStatus === 'loading') {
    return (
      <div className="bg-base-100 min-h-screen flex items-center justify-center">
        <div className="loading loading-spinner loading-lg text-primary" />
      </div>
    );
  }

  if (wishlistLoading) {
    const loadingContent = (
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Header skeleton */}
        <div className="mb-8">
          <div className="mb-4 flex items-start justify-between">
            <div className="flex-1">
              <Skeleton className="mb-2 h-10 w-[300px]" />
              <Skeleton className="h-5 w-[200px]" />
            </div>
            <div className="flex gap-2">
              <Skeleton className="h-10 w-[100px]" />
              <Skeleton className="h-10 w-[120px]" />
            </div>
          </div>
        </div>
        {/* Spend-O-Meter skeleton */}
        <div className="mb-8">
          <Card>
            <CardContent className="pt-6">
              <Skeleton className="mb-2 h-4 w-full" />
              <Skeleton className="mb-4 h-2 w-full" />
              <div className="flex justify-between">
                <Skeleton className="h-4 w-[80px]" />
                <Skeleton className="h-4 w-[100px]" />
              </div>
            </CardContent>
          </Card>
        </div>
        {/* Items skeleton */}
        <div className="space-y-4">
          {[...Array(3)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <div className="flex gap-4">
                  <Skeleton className="h-20 w-20 rounded" />
                  <div className="flex-1">
                    <Skeleton className="mb-2 h-6 w-[200px]" />
                    <Skeleton className="mb-2 h-4 w-full" />
                    <Skeleton className="h-4 w-[150px]" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    );

    return isAuthenticated && session?.user ? (
      <AppLayout user={session.user}>{loadingContent}</AppLayout>
    ) : (
      <GuestLayout callbackUrl={currentUrl}>{loadingContent}</GuestLayout>
    );
  }

  if (!wishlist) {
    const notFoundContent = (
      <NotFound
        icon={ListX}
        title="Wishlist not found"
        description="This wishlist may have been deleted or you don't have access to it."
        backHref={isAuthenticated ? '/wishlists' : '/'}
        backLabel={isAuthenticated ? 'Back to Wishlists' : 'Go Home'}
        userEmail={session?.user?.email}
      />
    );

    return isAuthenticated && session?.user ? (
      <AppLayout user={session.user}>{notFoundContent}</AppLayout>
    ) : (
      <GuestLayout callbackUrl={currentUrl}>{notFoundContent}</GuestLayout>
    );
  }

  const isOwnWishlist = isAuthenticated && wishlist?.owner?.email === session?.user?.email;
  const isCollaborator = wishlist?.isCollaborator ?? false;
  const canManageItems = wishlist?.canManageItems ?? isOwnWishlist;
  const isGroupContext = !!groupId;

  // Helper function to get label from emoji string (uses availableReactions from hook)
  const getReactionLabel = (emojiStr: string) => {
    const reaction = availableReactions.find((r) => r.emoji === emojiStr);
    return reaction ? reaction.label : emojiStr;
  };

  // Helper for priority badges (reserved for future use)
  // const getPriorityBadge = (priority: string) => {
  //   switch (priority) {
  //     case 'HIGH':
  //       return <Badge variant="destructive">High Priority</Badge>;
  //     case 'MEDIUM':
  //       return <Badge variant="default">Medium Priority</Badge>;
  //     case 'LOW':
  //       return <Badge variant="secondary">Low Priority</Badge>;
  //     default:
  //       return null;
  //   }
  // };

  // Extract event and group info for the backlink
  const eventInfo = wishlist.event as { id: string; name: string; icon?: string; startDate?: string | Date; group?: { id: string; name: string; bannerUrl?: string } } | null;
  const groupInfo = eventInfo?.group;

  // Format shipping address as single line
  const formatAddressOneLine = (addr: { street?: string; city?: string; state?: string; zipCode?: string; country?: string; specialInstructions?: string } | null) => {
    if (!addr || !addr.street) return null;
    const parts = [
      addr.street,
      addr.city,
      [addr.state, addr.zipCode].filter(Boolean).join(' ')
    ].filter(Boolean);
    return parts.join(', ');
  };

  const pageContent = (
    <>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Navigation Bar: Back Link + Actions */}
        <div className="mb-4 flex items-center justify-between">
          {/* Back Navigation - Simple back link */}
          <Link
            href={isAuthenticated && eventInfo ? `/events/${eventInfo.id}` : isAuthenticated ? '/wishlists' : '/'}
            className="flex items-center gap-1.5 text-sm text-base-content/70 hover:text-base-content transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="sm:hidden">Back</span>
            <span className="hidden sm:inline">
              {isAuthenticated && eventInfo ? `Back to ${eventInfo.icon ? `${eventInfo.icon} ` : ''}${eventInfo.name}` : isAuthenticated ? 'Back' : 'Home'}
            </span>
          </Link>

          {/* Action Buttons */}
          <div className="flex gap-2">
            {/* Collaborators Button - only for CUSTOM wishlists owned by user */}
            {isOwnWishlist && wishlist?.type === 'CUSTOM' && !wishlist?.event && (
              <div className="relative">
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setShowCollaboratorsDialog(true)}
                  className="relative"
                >
                  <UserPlus className="h-4 w-4" />
                  {((wishlist.collaborators?.length ?? 0) > 0 || (pendingInvitesQuery.data?.length ?? 0) > 0) && (
                    <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-secondary text-secondary-content text-[10px] font-medium flex items-center justify-center">
                      {(wishlist.collaborators?.length ?? 0) + (pendingInvitesQuery.data?.length ?? 0)}
                    </span>
                  )}
                </Button>
              </div>
            )}
            {isOwnWishlist && (
              <Button size="sm" variant="ghost" onClick={() => setShowSettingsDialog(true)}>
                <Settings className="h-4 w-4" />
              </Button>
            )}
            {/* Share Button - Color coded by visibility for owners only */}
            <div className="relative">
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  const url = `${window.location.origin}/wishlists/${wishlistId}`;
                  navigator.clipboard.writeText(url);
                  setCopiedShareLink(true);
                  setShowShareDropdown(true);
                  setTimeout(() => setCopiedShareLink(false), 2000);
                }}
                className={isOwnWishlist ? (() => {
                  // Blue = Private, Purple = Groups (ALL_MY_GROUPS, MUTUAL_GROUP_MEMBERS, SPECIFIC_GROUPS, or group event), Orange = Public
                  if (wishlist.event?.group || wishlist.visibility === 'ALL_MY_GROUPS' || wishlist.visibility === 'SPECIFIC_GROUPS' || wishlist.visibility === 'MUTUAL_GROUP_MEMBERS' || wishlist.visibility === 'GROUPS_AND_LINK') {
                    // Group/event wishlist or groups visibility - Purple
                    return '!bg-purple-500 hover:!bg-purple-600 !text-white !border-purple-500 gap-1.5';
                  }
                  if (wishlist.visibility === 'PUBLIC') {
                    // Public - Orange
                    return '!bg-orange-500 hover:!bg-orange-600 !text-white !border-orange-500 gap-1.5';
                  }
                  // Private - Blue
                  return '!bg-blue-500 hover:!bg-blue-600 !text-white !border-blue-500 gap-1.5';
                })() : undefined}
              >
                <Share2 className="h-4 w-4" />
                {isOwnWishlist && (
                  <span className="text-xs font-medium">
                    {wishlist.event?.group
                      ? 'Group'
                      : wishlist.visibility === 'PUBLIC'
                        ? 'Public'
                        : wishlist.visibility === 'ALL_MY_GROUPS' || wishlist.visibility === 'SPECIFIC_GROUPS' || wishlist.visibility === 'MUTUAL_GROUP_MEMBERS' || wishlist.visibility === 'GROUPS_AND_LINK'
                          ? 'Groups'
                          : 'Private'}
                  </span>
                )}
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
                        value={`${typeof window !== 'undefined' ? window.location.origin : ''}/wishlists/${wishlistId}`}
                        className="input input-sm input-bordered flex-1 text-xs bg-base-200/50"
                        onClick={(e) => (e.target as HTMLInputElement).select()}
                      />
                      <button
                        onClick={() => {
                          const url = `${window.location.origin}/wishlists/${wishlistId}`;
                          navigator.clipboard.writeText(url);
                          setCopiedShareLink(true);
                          setTimeout(() => setCopiedShareLink(false), 2000);
                        }}
                        className="btn btn-sm btn-ghost"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {/* Privacy notice - show for group/event wishlists */}
                    {wishlist.event?.group && (
                      <p className="text-xs text-base-content/50 flex items-center gap-1.5">
                        <Users className="h-3 w-3" />
                        Only members of {wishlist.event.group.name} can view this list
                      </p>
                    )}
                    {/* Visibility toggle - only for personal wishlists owned by current user */}
                    {!wishlist.event && isOwnWishlist && (
                      <div className="border-t border-base-300 pt-3 mt-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium">Who can view</span>
                        </div>
                        <div className="space-y-2">
                          <label className="flex items-center gap-3 p-2 rounded-lg hover:bg-base-200/50 cursor-pointer">
                            <input
                              type="radio"
                              name="visibility"
                              className="radio radio-sm radio-primary"
                              checked={wishlist.visibility === 'PRIVATE'}
                              onChange={() => {
                                updateVisibility.mutate(
                                  { wishlistId, visibility: 'PRIVATE' },
                                  {
                                    onSuccess: () => {
                                      utils.wishlist.getById.invalidate({ id: wishlistId });
                                      notifications.success('Visibility updated');
                                    },
                                    onError: (error) => {
                                      notifications.error(error.message);
                                    },
                                  }
                                );
                              }}
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-1.5">
                                <Lock className="h-3.5 w-3.5 text-base-content/70" />
                                <span className="text-sm font-medium">Private</span>
                              </div>
                              <p className="text-xs text-base-content/50">Only you can view this list</p>
                            </div>
                          </label>
                          <label className="flex items-center gap-3 p-2 rounded-lg hover:bg-base-200/50 cursor-pointer">
                            <input
                              type="radio"
                              name="visibility"
                              className="radio radio-sm radio-primary"
                              checked={wishlist.visibility === 'MUTUAL_GROUP_MEMBERS' || wishlist.visibility === 'GROUPS_AND_LINK' || wishlist.visibility === 'ALL_MY_GROUPS'}
                              onChange={() => {
                                updateVisibility.mutate(
                                  { wishlistId, visibility: 'MUTUAL_GROUP_MEMBERS' },
                                  {
                                    onSuccess: () => {
                                      utils.wishlist.getById.invalidate({ id: wishlistId });
                                      notifications.success('Visibility updated');
                                    },
                                    onError: (error) => {
                                      notifications.error(error.message);
                                    },
                                  }
                                );
                              }}
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-1.5">
                                <Users className="h-3.5 w-3.5 text-base-content/70" />
                                <span className="text-sm font-medium">Mutual group members</span>
                              </div>
                              <p className="text-xs text-base-content/50">Only people who share a group with you</p>
                            </div>
                          </label>
                          <label className="flex items-center gap-3 p-2 rounded-lg hover:bg-base-200/50 cursor-pointer">
                            <input
                              type="radio"
                              name="visibility"
                              className="radio radio-sm radio-primary"
                              checked={wishlist.visibility === 'PUBLIC'}
                              onChange={() => {
                                updateVisibility.mutate(
                                  { wishlistId, visibility: 'PUBLIC' },
                                  {
                                    onSuccess: () => {
                                      utils.wishlist.getById.invalidate({ id: wishlistId });
                                      notifications.success('Visibility updated');
                                    },
                                    onError: (error) => {
                                      notifications.error(error.message);
                                    },
                                  }
                                );
                              }}
                            />
                            <div className="flex-1">
                              <div className="flex items-center gap-1.5">
                                <Globe className="h-3.5 w-3.5 text-base-content/70" />
                                <span className="text-sm font-medium">Anyone with link</span>
                              </div>
                              <p className="text-xs text-base-content/50">Anyone with the link can view</p>
                            </div>
                          </label>
                        </div>
                        {(updateVisibility.isPending) && (
                          <div className="flex items-center justify-center py-2">
                            <span className="loading loading-spinner loading-xs" />
                          </div>
                        )}
                      </div>
                    )}
                    {/* Show current visibility status for personal lists (non-owners viewing) */}
                    {!wishlist.event && !isOwnWishlist && (
                      <p className="text-xs text-base-content/50 flex items-center gap-1.5">
                        {wishlist.visibility === 'PUBLIC' ? (
                          <>
                            <Globe className="h-3 w-3" />
                            This list is publicly viewable
                          </>
                        ) : (
                          <>
                            <Users className="h-3 w-3" />
                            Only group members can view this list
                          </>
                        )}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>
            {/* Follow Button - for non-owners */}
            {!isOwnWishlist && (
              <FollowButton
                wishlistId={wishlist.id}
                initialIsFollowing={wishlist.isFollowing ?? false}
                onAuthRequired={isGuest ? () => setShowAuthFollowModal(true) : undefined}
              />
            )}
          </div>
        </div>

        {/* Wishlist Header */}
        <div className="relative mb-6 rounded-xl border border-base-300 bg-base-200/30 p-5">
          {/* Banner backdrop with vignetting */}
          {groupInfo?.bannerUrl && (
            <div className="absolute inset-0 rounded-xl overflow-hidden pointer-events-none">
              <div
                className="absolute inset-0 bg-cover bg-center opacity-[0.07]"
                style={{ backgroundImage: `url(${groupInfo.bannerUrl})` }}
              />
              {/* Subtle vignette */}
              <div className="absolute inset-0 bg-gradient-to-r from-base-100/20 via-transparent to-base-100/20" />
              <div className="absolute inset-0 bg-gradient-to-b from-base-100/10 via-transparent to-base-100/30" />
            </div>
          )}

          {/* Countdown Bar - with date on mobile */}
          {(() => {
            let targetDate: Date | null = null;

            if (eventInfo?.startDate) {
              targetDate = new Date(eventInfo.startDate);
            } else if (wishlist.type === 'BIRTHDAY' && wishlist.ownerBirthDate) {
              // Use UTC to avoid timezone shifts since birthDate is stored as UTC midnight
              const birthDate = new Date(wishlist.ownerBirthDate);
              const now = new Date();
              const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

              // Extract birthday month/day using UTC
              const birthMonth = birthDate.getUTCMonth();
              const birthDay = birthDate.getUTCDate();

              // Get this year's birthday in UTC
              const thisYearBirthday = new Date(Date.UTC(todayUTC.getUTCFullYear(), birthMonth, birthDay));
              const daysSince = Math.floor((todayUTC.getTime() - thisYearBirthday.getTime()) / (1000 * 60 * 60 * 24));
              targetDate = daysSince > 7
                ? new Date(Date.UTC(todayUTC.getUTCFullYear() + 1, birthMonth, birthDay))
                : thisYearBirthday;
            }

            if (!targetDate) return null;

            // Use isolated component to prevent re-renders from countdown timer
            return <EventDateCountdown targetDate={targetDate} />;
          })()}

          <div className="flex items-start gap-4 sm:gap-5">
            <Avatar
              src={wishlist.ownerEffectiveAvatarUrl || wishlist.owner?.customAvatarUrl || wishlist.owner?.generatedAvatarUrl}
              alt={wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email || 'User'}
              fallback={(wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email || 'User').charAt(0).toUpperCase()}
              size="xl"
              className="sm:!w-24 sm:!h-24 shrink-0"
            />
            <div className="flex-1 min-w-0">
              {/* Event and Group context - prominent and clickable */}
              {eventInfo && (
                <div className="flex items-center gap-2 mb-1 text-sm flex-wrap">
                  <Link
                    href={`/events/${eventInfo.id}`}
                    className="inline-flex items-center gap-1.5 font-medium text-base-content hover:text-primary transition-colors"
                  >
                    {eventInfo.icon && <span>{eventInfo.icon}</span>}
                    {eventInfo.name}
                  </Link>
                  {groupInfo && (
                    <>
                      <span className="text-base-content/50">·</span>
                      <Link
                        href={`/groups/${groupInfo.id}`}
                        className="text-base-content/80 hover:text-primary transition-colors"
                      >
                        {groupInfo.name}
                      </Link>
                    </>
                  )}
                </div>
              )}
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold">
                  {wishlist.event
                    ? `${getPossessive(wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email || 'User')} List`
                    : wishlist.type === 'BIRTHDAY'
                      ? isOwnWishlist ? 'My Birthday' : `${getPossessive(wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || 'User')} Birthday`
                      : wishlist.name}
                </h1>
                {isOwnWishlist && (
                  <Badge className="badge-sm bg-accent/20 text-accent border-0">
                    You
                  </Badge>
                )}
                {isCollaborator && !isOwnWishlist && (
                  <Badge className="badge-sm bg-secondary/20 text-secondary border-0">
                    Collaborator
                  </Badge>
                )}
                {pinTitle && isAuthenticated && (
                  <PagePinButton
                    path={`/wishlists/${wishlist.id}`}
                    title={pinTitle}
                  />
                )}
              </div>
              {/* Show owner info for custom wishlists where the title doesn't include owner name */}
              {!wishlist.event && wishlist.type !== 'BIRTHDAY' && (
                <div className="flex items-center gap-1.5 mt-1 text-sm text-base-content/70">
                  <User className="h-3.5 w-3.5" />
                  <span>
                    {isOwnWishlist ? 'You' : (wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email || 'User')}
                  </span>
                </div>
              )}
              {wishlist.lastItemActivity && (
                <p className="mt-1 text-sm text-base-content/70">
                  Updated {formatRelativeTime(new Date(wishlist.lastItemActivity))}
                </p>
              )}
            </div>
            {/* Calendar Widget - Desktop only */}
            {(() => {
              let targetDate: Date | null = null;

              if (eventInfo?.startDate) {
                targetDate = new Date(eventInfo.startDate);
              } else if (wishlist.type === 'BIRTHDAY' && wishlist.ownerBirthDate) {
                const birthDate = new Date(wishlist.ownerBirthDate);
                const now = new Date();
                const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
                const birthMonth = birthDate.getUTCMonth();
                const birthDay = birthDate.getUTCDate();
                const thisYearBirthday = new Date(Date.UTC(todayUTC.getUTCFullYear(), birthMonth, birthDay));
                const daysSince = Math.floor((todayUTC.getTime() - thisYearBirthday.getTime()) / (1000 * 60 * 60 * 24));
                targetDate = daysSince > 7
                  ? new Date(Date.UTC(todayUTC.getUTCFullYear() + 1, birthMonth, birthDay))
                  : thisYearBirthday;
              }

              // If no target date, don't show the calendar widget
              if (!targetDate) {
                return null;
              }

              const month = targetDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
              const day = targetDate.getUTCDate();
              const fullYear = targetDate.getUTCFullYear();
              const year = fullYear.toString().slice(-2);
              const isCurrentYear = fullYear === new Date().getFullYear();

              let turningAge: number | null = null;
              if (wishlist.type === 'BIRTHDAY' && wishlist.ownerShowAge && wishlist.ownerBirthDate) {
                const birthDate = new Date(wishlist.ownerBirthDate);
                turningAge = targetDate.getUTCFullYear() - birthDate.getUTCFullYear();
              }

              return (
                <div className="hidden sm:flex flex-col items-center gap-2 shrink-0">
                  <div className="rounded-xl bg-primary/20 border-2 border-primary px-4 py-3 text-center min-w-16 shadow-md">
                    <div className="text-3xl font-black leading-none text-primary">
                      {day}
                    </div>
                    <div className="text-xs font-semibold text-primary leading-tight mt-0.5">
                      {month}{!isCurrentYear && ` '${year}`}
                    </div>
                    {turningAge !== null && (
                      <div className="text-xs font-bold text-accent mt-1.5 pt-1.5 border-t border-primary/50">
                        Turning {turningAge}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Description */}
          {wishlist.description && (
            <p className="mt-3 text-base text-base-content/80 leading-relaxed">{wishlist.description}</p>
          )}

          {/* Offlist Ideas + Shipping Address */}
          <GiftInfoSection
            ref={giftPreferencesRef}
            giftPreferences={wishlist.ownerGiftPreferences}
            shippingAddress={wishlist.ownerShippingAddress}
            isOwner={isOwnWishlist}
            hasDirectShipItems={wishlist.hasDirectShipItems}
            allowOfflistIdeas={wishlist.settings?.allowOfflistIdeas}
            shakeGiftPreferences={shakeGiftPreferences}
          />

          {/* Spend-O-Meter Widget - hidden from owner and collaborators */}
          {spendingData && spendingData.hasLimit && spendingData.spendLimit && !isOwnWishlist && !isCollaborator && (
            <div className="mt-4">
              <SpendOMeter
                totalSpent={spendingData.totalSpent}
                spendLimit={spendingData.spendLimit}
                recipientName={spendingData.wishlistOwnerName}
                itemsClaimed={spendingData.itemsClaimed}
                compact={false}
              />
            </div>
          )}
        </div>

        {/* Items Section Header */}
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <ItemListControls
              canManageItems={canManageItems}
              onAddItem={() => setShowAddItemDialog(true)}
              sortBy={sortBy}
              onSortChange={setSortBy}
              hideClaimedItems={hideClaimedItems}
              onHideClaimedChange={setHideClaimedItems}
              showHideClaimedToggle={!isOwnWishlist && !isCollaborator}
              hideAddButton={!items || items.length === 0}
            />
          </div>
        </div>

        {/* Recipient notice - shown to recipients of shared list events */}
        {isRecipient && (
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

        {/* Items List with Drag-and-Drop */}
        {itemsLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="flex gap-4">
                    <Skeleton className="h-20 w-20 rounded" />
                    <div className="flex-1">
                      <Skeleton className="mb-2 h-6 w-[200px]" />
                      <Skeleton className="mb-2 h-4 w-full" />
                      <Skeleton className="h-4 w-[150px]" />
                    </div>
                  </div>
                </CardContent>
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
            <div className="space-y-6">
              {/* Render each priority region */}
              {(['HIGH', 'MEDIUM', 'LOW'] as ItemPriority[]).map((priority) => (
                <PriorityRegion
                  key={priority}
                  priority={priority as ItemPriority}
                  items={itemsByPriority[priority]}
                  isDragging={!!activeItemId}
                  showRegionBorders={hasMixedPriorities || !!activeItemId}
                >
                  {itemsByPriority[priority].map((item) => {
                    const handleCardClick = (e: React.MouseEvent) => {
                      // Don&apos;t trigger if clicking on buttons, links, or interactive elements
                      const target = e.target as HTMLElement;
                      if (
                        target.tagName === 'BUTTON' ||
                        target.closest('button') ||
                        target.tagName === 'A' ||
                        target.closest('a') ||
                        target.tagName === 'INPUT' ||
                        target.closest('[data-mantine-menu]') ||
                        target.closest('[role="menu"]')
                      ) {
                        return;
                      }

                      // For owners, only open edit dialog if clicking on a specific "edit" area
                      // Not on the general card anymore - use the menu instead
                      if (!isOwnWishlist && item.url) {
                        window.open(item.url, '_blank', 'noopener,noreferrer');
                      }
                    };

                    return (
                      <DraggableItemCard
                        key={item.id}
                        item={item}
                        isOwner={canManageItems}
                        isDragDisabled={sortBy !== 'priority'}
                        hasDraftComment={hasDraftComment}
                        onDraftClick={handleDraftDragAttempt}
                        hasMixedPriorities={hasMixedPriorities}
                        isHighlighted={highlightedItemId === item.id}
                        mobileImage={
                          item.thumbnailUrl ? (
                            <MobileItemImage
                              thumbnailUrl={item.thumbnailUrl}
                              name={item.name}
                            />
                          ) : null
                        }
                      >
                        <div>
                          {/* Item content using WishlistItemCard */}
                          {(() => {
                            // Transform item to WishlistItemData format
                            const itemData: WishlistItemData = {
                              id: item.id,
                              name: item.name,
                              notes: item.notes ?? null,
                              url: item.url ?? null,
                              price: item.price?.toString() ?? null,
                              quantity: item.quantity,
                              priority: item.priority as 'HIGH' | 'MEDIUM' | 'LOW',
                              sortOrder: item.sortOrder,
                              thumbnailUrl: item.thumbnailUrl ?? null,
                              size: item.size ?? null,
                              color: item.color ?? null,
                              colorHex: (item as { colorHex?: string }).colorHex ?? null,
                              createdAt: (item as { createdAt?: Date }).createdAt ?? new Date(),
                              dibs: Array.isArray(item.dibs)
                                ? item.dibs.map((dib: {
                                    id: string;
                                    type: string;
                                    quantity?: number;
                                    purchased: boolean;
                                    userId: string;
                                    groupId?: string | null;
                                    user?: { email: string; displayName?: string | null };
                                    userEffectiveDisplayName?: string | null;
                                  }) => ({
                                    id: dib.id,
                                    type: dib.type as 'INDIVIDUAL' | 'GROUP_INITIATOR' | 'GROUP_PARTICIPANT',
                                    quantity: dib.quantity || 1,
                                    purchased: dib.purchased,
                                    userId: dib.userId,
                                    groupId: dib.groupId ?? null,
                                    user: dib.user,
                                    effectiveDisplayName: dib.userEffectiveDisplayName ?? null,
                                  }))
                                : [],
                              hasDibs: Array.isArray(item.dibs) && item.dibs.length > 0,
                              totalClaimed: Array.isArray(item.dibs) ? item.dibs.reduce((sum: number, dib: { quantity?: number }) => sum + (dib.quantity || 1), 0) : 0,
                            };

                            // Determine if dibs should be shown (not for owners or collaborators)
                            const showDibs = !isOwnWishlist && !isCollaborator;

                            return (
                              <WishlistItemCard
                                item={itemData}
                                renderWithoutCard={true}
                                canDib={showDibs}
                                onCallDibs={showDibs ? (_cardItem: WishlistItemData, buttonRect?: DOMRect) => {
                                  handleDibButtonClick(item, buttonRect);
                                } : undefined}
                                onUndoDibs={showDibs ? () => handleUndoDibsClick(item) : undefined}
                                onStartGroupDib={showDibs && isGroupContext ? (_cardItem: WishlistItemData, buttonRect?: DOMRect) => handleStartGroupDib(item, buttonRect) : undefined}
                                onJoinGroupDib={showDibs && isGroupContext ? (_cardItem: WishlistItemData, buttonRect?: DOMRect) => handleJoinGroupDib(item, buttonRect) : undefined}
                                onGroupDibSettings={showDibs ? () => {
                                  hookOpenGroupDibSettings(item as WishlistItemWithDibs);
                                } : undefined}
                                onLeaveGroupDib={showDibs ? () => hookOpenLeaveGroupDib(item as WishlistItemWithDibs) : undefined}
                                isDibPending={callDibs.isPending || undoDibs.isPending}
                                shippingAddress={wishlist.ownerShippingAddress}
                                shipDirectlyToOwner={item.shipDirectlyToOwner}
                                canManageItem={canManageItems}
                                onEdit={(cardItem: WishlistItemData) => handleOpenEditDialog(item)}
                                onDelete={(cardItem: WishlistItemData) => handleOpenDeleteDialog(item)}
                                groupId={isGroupContext ? groupId : undefined}
                                reactionSummary={isGroupContext && !isOwnWishlist ? reactionSummaries?.[item.id] : undefined}
                                onToggleReaction={isGroupContext && !isOwnWishlist ? (emoji) => handleToggleReaction(item.id, emoji) : undefined}
                                isTogglingReaction={isTogglingReaction}
                                commentCount={isGroupContext && wishlist?.visibility !== 'PUBLIC' ? (commentPreviews?.[item.id]?.count || 0) : undefined}
                                unreadCount={isGroupContext && wishlist?.visibility !== 'PUBLIC' ? getUnreadCount(item.id) : undefined}
                                isCommentsExpanded={isGroupContext && wishlist?.visibility !== 'PUBLIC' ? (expandedComments[item.id] || false) : undefined}
                                onToggleComments={isGroupContext && wishlist?.visibility !== 'PUBLIC' ? () => handleToggleExpandComments(item.id) : undefined}
                              />
                            );
                          })()}

                          {/* Expandable inline comments section - hidden for public wishlists */}
                          {isGroupContext && wishlist?.visibility !== 'PUBLIC' && (
                            <InlineCommentsSection
                              itemId={item.id}
                              isExpanded={expandedComments[item.id] || false}
                              comments={getCommentsForItem(item.id)}
                              displayLimit={getDisplayLimit(item.id)}
                              totalCount={commentPreviews?.[item.id]?.count || 0}
                              inputText={getInputText(item.id)}
                              onInputChange={(text) => setInputText(item.id, text)}
                              shareWithOwner={getShareWithOwner(item.id)}
                              onShareWithOwnerChange={(share) => setInlineShareWithOwner(item.id, share)}
                              onSubmit={() => handleInlineExpandedCommentSubmit(item.id)}
                              isSubmitting={isSubmittingComment}
                              shakeInput={shakeCommentInput === item.id}
                              onClose={() => handleToggleExpandComments(item.id)}
                              replyTarget={getReplyTarget(item.id)}
                              onStartReply={(commentId, userName, isVisible) => startReply(item.id, commentId, userName, isVisible)}
                              onCancelReply={() => cancelReply(item.id)}
                              editingCommentId={hookEditingCommentId}
                              editCommentText={hookEditCommentText}
                              onStartEdit={hookStartEditComment}
                              onSaveEdit={() => hookSaveEditComment(item.id)}
                              onCancelEdit={hookCancelEditComment}
                              onEditTextChange={hookSetEditCommentText}
                              isUpdating={isUpdatingComment}
                              onDeleteComment={(commentId) => hookDeleteComment(commentId, item.id)}
                              onLoadMore={() => handleLoadMoreComments(item.id)}
                              currentUserEmail={session?.user?.email || ''}
                              currentUserName={session?.user?.name || 'You'}
                              currentUserAvatar={session?.user?.image || null}
                              isWishlistOwner={isOwnWishlistCheck}
                              showShareWithOwnerToggle={!isOwnWishlistCheck}
                              highlightedCommentId={expandCommentsItemId === item.id ? activeHighlightedCommentId : null}
                              onClearHighlight={handleClearCommentHighlight}
                            />
                          )}
                        </div>
                      </DraggableItemCard>
                    );
                  })}
                </PriorityRegion>
              ))}
            </div>

            {/* Drag Overlay - shows item while dragging */}
            <DragOverlay>
              {activeItemId ? (
                <Card className="rotate-3 cursor-grabbing opacity-80 shadow-2xl">
                  <CardContent className="p-6">
                    <div className="flex gap-4">
                      {(() => {
                        const item = sortedItems.find((i) => i.id === activeItemId);
                        if (!item) return null;

                        return (
                          <>
                            <div className="bg-base-200 flex h-24 w-24 flex-shrink-0 items-center justify-center rounded">
                              {item.thumbnailUrl ? (
                                <>
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={item.thumbnailUrl}
                                    alt={item.name}
                                    className="h-full w-full rounded object-cover"
                                  />
                                </>
                              ) : (
                                <span className="text-base-content/60 text-sm">No image</span>
                              )}
                            </div>
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold">{item.name}</h3>
                              {item.price != null && (
                                <Badge className="bg-success/15 text-success border-success/30 font-semibold mt-1">
                                  ${Number(item.price).toFixed(2)}
                                </Badge>
                              )}
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </CardContent>
                </Card>
              ) : null}
            </DragOverlay>
          </DndContext>
        ) : (
          <div className="space-y-6">
            {/* Check if items exist but are hidden by filter */}
            {hideClaimedItems && items && items.length > 0 ? (
              <Empty
                icon={EyeOff}
                title="All items are hidden"
                description={
                  !isOwnWishlist && wishlist.ownerGiftPreferences ? (
                    <span>
                      All items have been dibbed.{' '}
                      <button
                        onClick={scrollToGiftPreferences}
                        className="text-primary underline hover:text-primary/80"
                      >
                        Check their gift preferences
                      </button>{' '}
                      if you&apos;re thinking of going offlist.
                    </span>
                  ) : (
                    "All items in this wishlist have been dibbed. Turn off 'Hide dibbed items' to see them."
                  )
                }
                action={{
                  label: 'Show Dibbed Items',
                  onClick: () => setHideClaimedItems(false),
                }}
              />
            ) : (
              <Empty
                icon={Package}
                title="No items yet"
                description={
                  isOwnWishlist ? (
                    "Add your first item to start building your wishlist."
                  ) : !isOwnWishlist && wishlist.ownerGiftPreferences ? (
                    <span>
                      This wishlist doesn&apos;t have any items yet.{' '}
                      <button
                        onClick={scrollToGiftPreferences}
                        className="text-primary underline hover:text-primary/80"
                      >
                        Check their gift preferences
                      </button>{' '}
                      if you&apos;re thinking of going offlist.
                    </span>
                  ) : (
                    "This wishlist doesn't have any items yet."
                  )
                }
                action={canManageItems ? {
                  label: 'Add Item',
                  onClick: () => setShowAddItemDialog(true),
                } : undefined}
              />
            )}
          </div>
        )}

        {/* Offlist Ideas Section - only for visitors when enabled, hidden from recipients */}
        {!isOwnWishlist && !isCollaborator && !isRecipient && (wishlist?.settings?.allowOfflistIdeas ?? true) && (
          <div className="mt-8">
            <div className="flex items-center gap-3 mb-4">
              <Lightbulb className="h-5 w-5 text-warning" />
              <h3 className="text-lg font-semibold">Offlist Ideas</h3>
              {sortedGiftIdeas && sortedGiftIdeas.length > 0 && (
                <span className="badge badge-ghost badge-sm">{sortedGiftIdeas.length}</span>
              )}
              <Tooltip label={`Hidden from ${wishlist?.ownerEffectiveDisplayName || wishlist?.owner?.displayName || 'list owner'} – only other gift-givers can see these`}>
                <span className="flex items-center gap-1 text-xs text-base-content/50 cursor-help">
                  <EyeOff className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Private</span>
                </span>
              </Tooltip>
              <div className="flex-1" />
              {sortedGiftIdeas && sortedGiftIdeas.length > 0 && (
                <Button
                  variant="success"
                  size="sm"
                  onClick={handleAddOfflistClick}
                  className="gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  <span className="hidden sm:inline">Add Offlist</span>
                </Button>
              )}
            </div>
            {sortedGiftIdeas && sortedGiftIdeas.length > 0 ? (
              <div className="space-y-3">
                {sortedGiftIdeas.map((idea) => (
                  <div key={idea.id} id={`idea-${idea.id}`}>
                    {renderItemContent(idea as WishlistItem & typeof idea, {
                      subtitle: (
                        <span className="inline-flex items-center gap-1.5">
                          {idea.addedByUserEffectiveAvatarUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={idea.addedByUserEffectiveAvatarUrl}
                              alt=""
                              className="w-3.5 h-3.5 rounded-full"
                            />
                          )}
                          <span>
                            Ideated by {idea.addedByUserEffectiveDisplayName || idea.addedByUser?.displayName || 'Someone'}
                            {!idea.visibleToGroup && (
                              <span className="ml-1 text-base-content/40">(Private)</span>
                            )}
                          </span>
                        </span>
                      ),
                      canManageItem: idea.isOwnIdea,
                      onEdit: idea.isOwnIdea ? () => {
                        setEditingIdeaId(idea.id);
                        setShowEditIdeaDialog(true);
                      } : undefined,
                      onDelete: idea.isOwnIdea ? async () => {
                        try {
                          await deleteItem.mutateAsync({ id: idea.id, confirmedContact: true });
                          refetchItems();
                          notifications.success('Offlist idea deleted');
                        } catch {
                          notifications.error('Failed to delete offlist idea');
                        }
                      } : undefined,
                    })}
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-base-content/60">
                <Lightbulb className="h-8 w-8 mx-auto mb-2 text-base-content/40" />
                <p className="text-sm">No offlist ideas yet</p>
                <p className="text-xs mt-1">Have a gift idea that&apos;s not on their list? Add it here!</p>
                <p className="text-xs mt-1 flex items-center justify-center gap-1">
                  <EyeOff className="h-3 w-3 shrink-0" />
                  <span>{wishlist?.ownerEffectiveDisplayName || wishlist?.owner?.displayName || 'They'} won&apos;t see these suggestions</span>
                </p>
                <Button
                  variant="success"
                  size="sm"
                  onClick={handleAddOfflistClick}
                  className="mt-3 gap-1.5"
                >
                  <Plus className="h-4 w-4" />
                  Add Offlist
                </Button>
              </div>
            )}
            {/* Bookmarklet link for offlist ideas */}
            <div className="mt-4 text-center">
              <Link
                href="/bookmarklet"
                className="text-sm text-primary hover:text-primary/80 transition-colors"
              >
                <Bookmark className="h-4 w-4 inline-block align-middle mr-1 -mt-0.5" />Suggest items from any website with our bookmarklet
              </Link>
            </div>
          </div>
        )}

        {/* Link Another List Prompt - only for owner without existing link */}
        <LinkListPrompt
          hasAvailableLists={(availableToLink?.length ?? 0) > 0}
          hasExistingLink={!!linkedListData}
          isOwner={isOwnWishlist}
          onLinkClick={() => setShowLinkWishlistModal(true)}
        />

        {/* Bookmarklet link - only for wishlist owner, shown above linked list */}
        {isOwnWishlist && (
          <div className="mt-8 text-center">
            <Link
              href="/bookmarklet"
              className="text-sm text-primary hover:text-primary/80 transition-colors"
            >
              <Bookmark className="h-4 w-4 inline-block align-middle mr-1 -mt-0.5" />Add items from any website with our bookmarklet
            </Link>
          </div>
        )}

        {/* Linked List Section (symmetric - either wishlist can unlink) */}
        {linkedListData && (
          <LinkedListSection
            wishlistId={wishlistId}
            linkedListData={linkedListData}
            sortBy={sortBy}
            hideClaimedItems={hideClaimedItems}
            onUnlink={() => {
              utils.wishlistLink.getAvailableToLink.invalidate({ wishlistId });
            }}
            onCallDibs={handleLinkedItemDib}
            onUndoDibs={handleLinkedItemUndoDib}
            onStartGroupDib={isGroupContext ? (item) => {
              hookOpenStartGroupDib(item as WishlistItemWithDibs);
            } : undefined}
            onJoinGroupDib={isGroupContext ? (item) => {
              hookOpenJoinGroupDib(item as WishlistItemWithDibs);
            } : undefined}
            onGroupDibSettings={(item) => {
              hookOpenGroupDibSettings(item as WishlistItemWithDibs);
            }}
            onLeaveGroupDib={(item) => {
              hookOpenLeaveGroupDib(item as WishlistItemWithDibs);
            }}
            isDibPending={callDibs.isPending || undoDibs.isPending}
          />
        )}

        {/* Add Item Dialog */}
        <Modal
          opened={showAddItemDialog}
          onClose={() => setShowAddItemDialog(false)}
          title="Add New Item"
          size="xl"
        >
          <Stack gap="md">
            <div className="flex items-center justify-between">
              <Text size="sm" variant="muted">
                Add an item to your wishlist
              </Text>
              {/* Auto-save indicator - isolated to prevent parent re-renders */}
              <AutoSaveIndicator isAutoSaving={isAutoSaving} lastAutoSaveTime={lastAutoSaveTime} />
            </div>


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
                    className={newItemPriceNotFound && !newItem.price ? 'input-warning' : ''}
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
              {/* Ship Directly To Me */}
              <div className="space-y-2">
                <label className="flex items-center gap-3 cursor-pointer rounded-lg border border-base-300 bg-base-200/30 px-3 py-2">
                  <input
                    type="checkbox"
                    checked={newItem.shipDirectlyToOwner}
                    onChange={(e) => setNewItem({ ...newItem, shipDirectlyToOwner: e.target.checked })}
                    className="checkbox checkbox-sm checkbox-primary"
                  />
                  <div className="flex-1">
                    <span className="text-sm font-medium">Ship directly to me</span>
                    <p className="text-xs text-base-content/60">Show your shipping address to gift givers for this item</p>
                  </div>
                </label>
                {newItem.shipDirectlyToOwner && !wishlist?.ownerShippingAddress?.street && (
                  <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="flex-1 text-xs">
                      <p className="text-amber-700 dark:text-amber-500 font-medium">
                        No shipping address set
                      </p>
                      <p className="text-base-content/60 mt-0.5">
                        <Link href="/account#shipping-address" className="link link-primary font-medium">
                          Add a shipping address
                        </Link>
                        {' '}so gift givers know where to ship items.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between gap-4">
              <BookmarkletTip variant="compact" />
              <Group justify="end" className="shrink-0">
                <Button variant="outline" onClick={() => setShowAddItemDialog(false)}>
                  Cancel
                </Button>
                <Button
                  variant="outline"
                  onClick={() => handleAddItem(true)}
                  disabled={!newItem.name.trim() || createItem.isPending}
                  title="Save as draft without publishing to your list"
                >
                  Save Draft
                </Button>
                <Button
                  onClick={() => handleAddItem(false)}
                  disabled={!newItem.name.trim() || createItem.isPending}
                >
                  Publish
                </Button>
              </Group>
            </div>
          </Stack>
        </Modal>

        {/* Add Offlist Idea Dialog */}
        <Modal
          opened={showAddIdeaDialog}
          onClose={() => setShowAddIdeaDialog(false)}
          title="Add Offlist Idea"
          size="lg"
        >
          <Stack gap="md">
            <div className="flex items-start gap-3 p-3 rounded-lg bg-info/10 border border-info/20">
              <EyeOff className="h-5 w-5 text-info shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-medium text-info">Hidden from {wishlist?.ownerEffectiveDisplayName || wishlist?.owner?.displayName || 'list owner'}</p>
                <p className="text-base-content/70 mt-0.5">
                  Your suggestion won&apos;t appear on their wishlist or notifications.{newIdea.visibility !== 'hidden' && ' Only other gift-givers can see it.'}
                </p>
              </div>
            </div>

            <ItemForm
              data={newIdea}
              onChange={setNewIdea}
              onSubmit={handleAddIdea}
              onFetchMetadata={handleFetchMetadataForIdea}
              onImageUpload={handleImageUploadForIdea}
              isFetchingMetadata={isFetchingIdeaMetadata}
              hasShippingAddress={false}
              imageInputId="newIdeaImageUpload"
              mode="idea"
              isPublicList={!eventGroupId}
            />

            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowAddIdeaDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleAddIdea}
                disabled={!newIdea.name.trim() || createItem.isPending}
              >
                {createItem.isPending ? 'Adding...' : 'Add Offlist'}
              </Button>
            </Group>
          </Stack>
        </Modal>

        {/* Edit Offlist Idea Dialog */}
        <Modal
          opened={showEditIdeaDialog}
          onClose={() => {
            setShowEditIdeaDialog(false);
            setEditingIdeaId(null);
          }}
          title="Edit Offlist Idea"
          size="lg"
        >
          <Stack gap="md">
            <ItemForm
              data={editIdea}
              onChange={setEditIdea}
              onSubmit={handleEditIdea}
              onFetchMetadata={handleFetchMetadataForEditIdea}
              onImageUpload={handleImageUploadForEditIdea}
              isFetchingMetadata={isFetchingEditIdeaMetadata}
              hasShippingAddress={false}
              imageInputId="editIdeaImageUpload"
              mode="idea"
              hideVisibilityOptions
            />

            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => {
                setShowEditIdeaDialog(false);
                setEditingIdeaId(null);
              }}>
                Cancel
              </Button>
              <Button
                onClick={handleEditIdea}
                disabled={!editIdea.name.trim() || updateItem.isPending}
              >
                {updateItem.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </Group>
          </Stack>
        </Modal>

        {/* Comment Dialog */}
        <Modal
          opened={showCommentDialog}
          onClose={() => setShowCommentDialog(false)}
          title="Add Comment"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Add a comment to discuss this item with other group members. The list owner will not
              be able to see this comment.
            </Text>

            <div>
              <Label htmlFor="commentText">Comment</Label>
              <Textarea
                id="commentText"
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                placeholder="Share your thoughts about this item..."
                rows={4}
                onEnterSubmit={() => commentText.trim() && !createComment.isPending && handleCreateComment()}
              />
              <p className="text-base-content/60 mt-1 text-xs">
                💡 This comment is only visible to members of your group. The list owner cannot see
                it. Press Enter to submit, Shift+Enter for a new line.
              </p>
            </div>

            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowCommentDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCreateComment}
                disabled={!commentText.trim() || createComment.isPending}
              >
                Add Comment
              </Button>
            </Group>
          </Stack>
        </Modal>

        {/* View Comments Dialog */}
        <Modal
          opened={!!selectedItemForViewComments}
          onClose={() => {
            setSelectedItemForViewComments(null);
            setEditingCommentId(null);
            setInlineCommentText('');
            setShareWithOwner(false);
            setReplyingToCommentId(null);
            setReplyingToUserName(null);
          }}
          title="Comments"
          size="lg"
        >
          <div className="flex h-[500px] flex-col">
            {/* Comments list - scrollable */}
            <div className="flex-1 space-y-3 overflow-y-auto pb-4 scrollbar-none">
              {comments && comments.length > 0 ? (
                comments.map((comment) => (
                  <div key={comment.id}>
                    {/* Main comment */}
                    <div
                      className="group flex gap-3 rounded-lg p-2 transition-colors hover:bg-base-200/50"
                    >
                      <Avatar
                        src={comment.userEffectiveAvatarUrl}
                        alt={comment.userEffectiveDisplayName}
                        fallback={comment.userEffectiveDisplayName?.charAt(0).toUpperCase() || '?'}
                        size="sm"
                        className="shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold">
                            {comment.userEffectiveDisplayName}
                          </span>
                          {comment.isFromOwner && (
                            <Badge variant="secondary" className="text-xs px-1.5 py-0">
                              List Owner
                            </Badge>
                          )}
                          {comment.visibleToOwner && !comment.isFromOwner && (
                            <span className="text-xs text-success flex items-center gap-0.5" title="Visible to list owner">
                              <UserCheck className="h-3 w-3" />
                            </span>
                          )}
                          {editingCommentId === comment.id ? (
                            <span className="text-xs text-warning">Editing...</span>
                          ) : (
                            <>
                              <span className="text-base-content/50 text-xs">
                                {getRelativeTime(comment.createdAt)}
                              </span>
                              {comment.isEdited && (
                                <span className="text-base-content/40 text-xs ml-1">· edited</span>
                              )}
                            </>
                          )}
                          {/* Action buttons - only visible on hover */}
                          <div className="ml-auto flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                            {/* Reply button - not shown to owner viewing their own wishlist */}
                            {!isViewingOwnWishlistComments && (
                              <button
                                onClick={() => handleStartReply(comment.id, comment.userEffectiveDisplayName, comment.isFromOwner)}
                                className="rounded p-1 text-base-content/50 hover:bg-base-300 hover:text-base-content"
                                title="Reply"
                              >
                                <Reply className="h-3 w-3" />
                              </button>
                            )}
                            {/* Edit/Delete buttons - only for own comments */}
                            {comment.isOwnComment && editingCommentId !== comment.id && (
                              <>
                                <button
                                  onClick={() => handleStartEditComment(comment.id, comment.content)}
                                  className="rounded p-1 text-base-content/50 hover:bg-base-300 hover:text-base-content"
                                  title="Edit"
                                >
                                  <Pencil className="h-3 w-3" />
                                </button>
                                <button
                                  onClick={() => {
                                    if (confirm('Delete this comment?')) {
                                      handleDeleteComment(comment.id);
                                    }
                                  }}
                                  className="rounded p-1 text-base-content/50 hover:bg-error/20 hover:text-error"
                                  title="Delete"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                        {editingCommentId === comment.id ? (
                          <div className="mt-2">
                            <Textarea
                              value={editCommentText}
                              onChange={(e) => setEditCommentText(e.target.value)}
                              rows={2}
                              className="text-sm"
                              autoFocus
                              onEnterSubmit={handleSaveEditComment}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  setEditingCommentId(null);
                                  setEditCommentText('');
                                }
                              }}
                            />
                            <div className="mt-2 flex gap-2">
                              <Button
                                size="sm"
                                onClick={handleSaveEditComment}
                                disabled={!editCommentText.trim() || updateComment.isPending}
                              >
                                <Check className="mr-1 h-3 w-3" />
                                Save
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setEditingCommentId(null);
                                  setEditCommentText('');
                                }}
                              >
                                Cancel
                              </Button>
                            </div>
                          </div>
                        ) : (
                          <p className="mt-1 whitespace-pre-wrap text-sm text-base-content/80">
                            {comment.content}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Replies - nested under parent comment */}
                    {comment.replies && comment.replies.length > 0 && (
                      <div className="ml-10 mt-1 space-y-1 border-l-2 border-base-300 pl-3">
                        {comment.replies.map((reply) => (
                          <div
                            key={reply.id}
                            className="group flex gap-2 rounded-lg p-2 transition-colors hover:bg-base-200/50"
                          >
                            <Avatar
                              src={reply.userEffectiveAvatarUrl}
                              alt={reply.userEffectiveDisplayName}
                              fallback={reply.userEffectiveDisplayName?.charAt(0).toUpperCase() || '?'}
                              size="sm"
                              className="shrink-0 w-6! h-6!"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold">
                                  {reply.userEffectiveDisplayName}
                                </span>
                                {reply.visibleToOwner && (
                                  <span className="text-xs text-success flex items-center gap-0.5" title="Visible to list owner">
                                    <UserCheck className="h-2.5 w-2.5" />
                                  </span>
                                )}
                                <span className="text-base-content/50 text-xs">
                                  {getRelativeTime(reply.createdAt)}
                                </span>
                                {reply.isEdited && (
                                  <span className="text-base-content/40 text-xs ml-1">· edited</span>
                                )}
                                {/* Reply/Edit/Delete actions */}
                                <div className="ml-auto flex gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                                  {/* Reply button - not shown to owner viewing their own wishlist */}
                                  {!isViewingOwnWishlistComments && (
                                    <button
                                      onClick={() => handleStartReply(reply.id, reply.userEffectiveDisplayName, false)}
                                      className="rounded p-0.5 text-base-content/50 hover:bg-base-300 hover:text-base-content"
                                      title="Reply"
                                    >
                                      <Reply className="h-2.5 w-2.5" />
                                    </button>
                                  )}
                                  {/* Edit/Delete for own replies */}
                                  {reply.isOwnComment && (
                                    <>
                                      <button
                                        onClick={() => handleStartEditComment(reply.id, reply.content)}
                                        className="rounded p-0.5 text-base-content/50 hover:bg-base-300 hover:text-base-content"
                                        title="Edit"
                                      >
                                        <Pencil className="h-2.5 w-2.5" />
                                      </button>
                                      <button
                                        onClick={() => {
                                          if (confirm('Delete this reply?')) {
                                            handleDeleteComment(reply.id);
                                          }
                                        }}
                                        className="rounded p-0.5 text-base-content/50 hover:bg-error/20 hover:text-error"
                                        title="Delete"
                                      >
                                        <Trash2 className="h-2.5 w-2.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                              <p className="mt-0.5 whitespace-pre-wrap text-xs text-base-content/80">
                                {reply.replyToDisplayName && (
                                  <span className="text-primary/70 mr-1">@{reply.replyToDisplayName}</span>
                                )}
                                {reply.content}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              ) : (
                <div className="flex h-full items-center justify-center">
                  <p className="text-base-content/60 text-center">
                    No comments yet. Start the conversation!
                  </p>
                </div>
              )}
            </div>

            {/* Inline comment input - always visible at bottom */}
            <div className="border-t border-base-200 pt-4">
              {/* Reply indicator */}
              {replyingToUserName && (
                <div className="mb-2 flex items-center gap-2 text-sm text-base-content/70">
                  <Reply className="h-3 w-3" />
                  <span>Replying to <strong>{replyingToUserName}</strong></span>
                  <button
                    onClick={handleCancelReply}
                    className="ml-auto text-base-content/50 hover:text-base-content"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}
              <div className="flex gap-3">
                <Avatar
                  src={session?.user?.image}
                  alt={session?.user?.name || 'You'}
                  fallback={session?.user?.name?.charAt(0).toUpperCase() || 'Y'}
                  size="sm"
                  className="shrink-0"
                />
                <div className="flex-1">
                  <Textarea
                    value={inlineCommentText}
                    onChange={(e) => setInlineCommentText(e.target.value)}
                    placeholder={replyingToUserName ? `Reply to ${replyingToUserName}...` : "Add a comment..."}
                    rows={2}
                    className="text-sm"
                    onEnterSubmit={handleInlineCommentSubmit}
                    onKeyDown={(e) => {
                      if (e.key === 'Escape' && replyingToUserName) {
                        handleCancelReply();
                      }
                    }}
                  />
                  <div className="mt-2 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {/* Share with owner toggle - only show if not the owner */}
                      {!isViewingOwnWishlistComments && (
                        <div className="flex items-center gap-1 rounded-full bg-base-200 p-0.5">
                          <button
                            type="button"
                            onClick={() => setShareWithOwner(false)}
                            className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs transition-all ${
                              !shareWithOwner
                                ? 'bg-base-100 text-base-content shadow-sm'
                                : 'text-base-content/50 hover:text-base-content/70'
                            }`}
                            title="Only visible to other gift-givers (not the list owner)"
                          >
                            <EyeOff className="h-3 w-3" />
                            <span>Secret</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setShareWithOwner(true)}
                            className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs transition-all ${
                              shareWithOwner
                                ? 'bg-success/20 text-success shadow-sm'
                                : 'text-base-content/50 hover:text-base-content/70'
                            }`}
                            title="Visible to the list owner"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Public</span>
                          </button>
                        </div>
                      )}
                      <span className="text-xs text-base-content/50">
                        ⌘+Enter
                      </span>
                    </div>
                    <Button
                      size="sm"
                      onClick={handleInlineCommentSubmit}
                      disabled={!inlineCommentText.trim() || createComment.isPending}
                    >
                      <Send className="mr-1 h-3 w-3" />
                      Send
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Modal>

        {/* View Reactions Dialog */}
        <Modal
          opened={!!selectedItemForViewReactions}
          onClose={() => setSelectedItemForViewReactions(null)}
          title="Reactions"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Group reactions to this item
            </Text>

            <div className="max-h-96 space-y-4 overflow-y-auto scrollbar-none">
              {reactions && reactions.length > 0 ? (
                reactions.map((reaction: ReactionData) => {
                  const ReactionIcon = getReactionIcon(reaction.emoji);
                  return (
                    <div
                      key={reaction.id}
                      className="flex items-center justify-between border-b pb-3"
                    >
                      <div className="flex items-center gap-3">
                        <div className="bg-accent/50 rounded-lg p-2">
                          <ReactionIcon className="h-5 w-5" />
                        </div>
                        <div>
                          <span className="text-sm font-semibold">
                            {reaction.user.displayName || reaction.user.email}
                          </span>
                          <p className="text-base-content/60 text-xs">
                            {getReactionLabel(reaction.emoji)} · {new Date(reaction.createdAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      {reaction.user.email === session?.user?.email && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleRemoveReaction(reaction.id)}
                          disabled={isRemovingReaction}
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                  );
                })
              ) : (
                <p className="text-base-content/60 py-4 text-center">No reactions yet</p>
              )}
            </div>

            <Group justify="end" className="mt-4">
              <Button onClick={() => setSelectedItemForViewReactions(null)}>Close</Button>
            </Group>
          </Stack>
        </Modal>

        {/* Edit Item Dialog */}
        <Modal
          opened={showEditItemDialog}
          onClose={() => setShowEditItemDialog(false)}
          title="Edit Item"
          size="xl"
        >
          <Stack gap="md">
            {/* Form description */}
            <Text size="sm" variant="muted">
              Update the details of this item
            </Text>

            {/* Form container with overlay for items that may have been seen */}
            <div className="relative">
              {/* Warning overlay - shown when user makes sensitive changes to an item that may have been seen */}
              {editingItem && shouldShowEditWarning && hasSensitiveChanges && !editWarningAcknowledged && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-base-100/80 backdrop-blur-sm">
                  <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 mx-4 max-w-md shadow-lg">
                    <div className="flex items-start gap-3">
                      <Info className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
                      <div className="flex-1 space-y-3">
                        <div>
                          <p className="font-medium text-warning">This item may have been seen</p>
                          <p className="text-sm text-base-content/70 mt-1">
                            This item has been on your list long enough that someone may have already seen it or made plans around it. Changing it now could cause confusion.
                          </p>
                          <p className="text-sm text-base-content/60 mt-2">
                            Tip: Use the draft feature to prepare items before publishing to avoid this in the future.
                          </p>
                        </div>

                        <label className="flex items-start gap-3 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={editWarningAcknowledged}
                            onChange={(e) => setEditWarningAcknowledged(e.target.checked)}
                            className="checkbox checkbox-sm checkbox-warning mt-0.5"
                          />
                          <span className="text-sm">
                            I understand and want to proceed
                          </span>
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div
                className={`space-y-3 ${editingItem && shouldShowEditWarning && hasSensitiveChanges && !editWarningAcknowledged ? 'blur-sm pointer-events-none select-none' : ''}`}
              >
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
                        onError={(e) => {
                          e.currentTarget.src = '';
                          e.currentTarget.style.display = 'none';
                        }}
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
                    className={editItemPriceNotFound && !editItemData.price ? 'input-warning' : ''}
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
                    onChange={(e) =>
                      setEditItemData({ ...editItemData, quantity: e.target.value })
                    }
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
                      setEditItemData({
                        ...editItemData,
                        priority: e.target.value as 'LOW' | 'MEDIUM' | 'HIGH',
                      })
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
              {/* Ship Directly To Me */}
              <div className="space-y-2">
                <label className="flex items-center gap-3 cursor-pointer rounded-lg border border-base-300 bg-base-200/30 px-3 py-2">
                  <input
                    type="checkbox"
                    checked={editItemData.shipDirectlyToOwner}
                    onChange={(e) => setEditItemData({ ...editItemData, shipDirectlyToOwner: e.target.checked })}
                    className="checkbox checkbox-sm checkbox-primary"
                  />
                  <div className="flex-1">
                    <span className="text-sm font-medium">Ship directly to me</span>
                    <p className="text-xs text-base-content/60">Show your shipping address to gift givers for this item</p>
                  </div>
                </label>
                {editItemData.shipDirectlyToOwner && !wishlist?.ownerShippingAddress?.street && (
                  <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <div className="flex-1 text-xs">
                      <p className="text-amber-700 dark:text-amber-500 font-medium">
                        No shipping address set
                      </p>
                      <p className="text-base-content/60 mt-0.5">
                        <Link href="/account#shipping-address" className="link link-primary font-medium">
                          Add a shipping address
                        </Link>
                        {' '}so gift givers know where to ship items.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
            </div>

            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowEditItemDialog(false)}>
                Cancel
              </Button>
              {/* Show different buttons for draft vs published items */}
              {editingItem && (editingItem as { isDraft?: boolean }).isDraft ? (
                <>
                  <Button
                    variant="outline"
                    onClick={handleEditItem}
                    disabled={!editItemData.name.trim() || updateItem.isPending}
                  >
                    Save Draft
                  </Button>
                  <Button
                    onClick={handlePublishItem}
                    disabled={!editItemData.name.trim() || updateItem.isPending || publishItem.isPending}
                  >
                    {publishItem.isPending ? 'Publishing...' : 'Publish'}
                  </Button>
                </>
              ) : (
                <Button
                  onClick={handleEditItem}
                  disabled={
                    !editItemData.name.trim() ||
                    updateItem.isPending ||
                    !!(editingItem && shouldShowEditWarning && hasSensitiveChanges && !editWarningAcknowledged)
                  }
                >
                  Save Changes
                </Button>
              )}
            </Group>
          </Stack>
        </Modal>

        {/* Quantity Selector Modal for Multi-Quantity Dibs */}
        <Modal
          opened={showQuantitySelector}
          onClose={() => {
            setShowQuantitySelector(false);
            setQuantitySelectorItem(null);
            setSelectedDibQuantity(1);
          }}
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
                    {quantitySelectorItem.quantity} requested
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center gap-4">
                <button
                  onClick={() => setSelectedDibQuantity(Math.max(1, selectedDibQuantity - 1))}
                  disabled={selectedDibQuantity <= 1}
                  className="btn btn-circle btn-outline"
                >
                  −
                </button>
                <span className="text-3xl font-bold min-w-[3rem] text-center">{selectedDibQuantity}</span>
                <button
                  onClick={() => setSelectedDibQuantity(Math.min(dibHelpers.getAvailableQuantity(quantitySelectorItem), selectedDibQuantity + 1))}
                  disabled={selectedDibQuantity >= dibHelpers.getAvailableQuantity(quantitySelectorItem)}
                  className="btn btn-circle btn-outline"
                >
                  +
                </button>
              </div>

              <Group justify="end" className="mt-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowQuantitySelector(false);
                    setQuantitySelectorItem(null);
                    setSelectedDibQuantity(1);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => handleCallDibs(quantitySelectorItem.id, selectedDibQuantity, pendingConfettiButtonRect)}
                  disabled={callDibs.isPending}
                >
                  <Gift className="mr-2 h-4 w-4" />
                  dib {numberToWord(selectedDibQuantity)}
                </Button>
              </Group>
            </Stack>
          )}
        </Modal>

        {/* Wishlist Settings Dialog */}
        <Modal
          opened={showSettingsDialog}
          onClose={() => setShowSettingsDialog(false)}
          title="Wishlist Settings"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Configure settings for this wishlist
            </Text>

            <div className="space-y-6 py-4">
              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="wishlistDescription" className="font-medium">List description</Label>
                <Textarea
                  id="wishlistDescription"
                  defaultValue={wishlist?.description ?? ''}
                  placeholder="Add a description for this list (e.g., 'Items I'd love for my birthday!')"
                  rows={3}
                  onBlur={(e) => {
                    const value = e.target.value.trim();
                    if (value !== (wishlist?.description ?? '')) {
                      updateWishlistSettings.mutate({
                        wishlistId,
                        description: value || null,
                        settings: {},
                      }, {
                        onSuccess: () => {
                          utils.wishlist.getById.invalidate({ id: wishlistId });
                          notifications.success('Description updated');
                        },
                      });
                    }
                  }}
                  className="resize-none"
                />
                <p className="text-xs text-base-content/60">
                  This description will be shown at the top of your wishlist
                </p>
              </div>

              {/* Offlist toggle */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="font-medium">Accept offlist gifts</p>
                  <p className="text-sm text-base-content/60">
                    Allow others to get gifts not on your list
                  </p>
                  {(wishlist?.settings?.allowOfflistIdeas ?? true) && !wishlist?.ownerGiftPreferences && (
                    <p className="text-xs text-info mt-1">
                      Tip: <a href="/account" target="_blank" rel="noopener noreferrer" className="link">Add gift ideas in your profile</a> to help gift-givers know what you like.
                    </p>
                  )}
                </div>
                <Switch
                  checked={wishlist?.settings?.allowOfflistIdeas ?? true}
                  onCheckedChange={(checked) => {
                    updateWishlistSettings.mutate({
                      wishlistId,
                      settings: { allowOfflistIdeas: checked },
                    }, {
                      onSuccess: () => {
                        utils.wishlist.getById.invalidate({ id: wishlistId });
                        notifications.success('Settings updated');
                      },
                      onError: (error) => {
                        notifications.error(error.message);
                      },
                    });
                  }}
                />
              </div>

              {/* Confetti Style - for personal wishlists not linked to an event */}
              {!wishlist?.event && (
                <div className="pt-2 border-t border-base-200">
                  <ConfettiStyleSelector
                    value={(wishlist?.confettiStyle as ConfettiStyleType) || ConfettiStyle.CONFETTI_MULTI}
                    onChange={(value) => {
                      updateWishlistSettings.mutate({
                        wishlistId,
                        confettiStyle: value,
                        settings: {},
                      }, {
                        onSuccess: () => {
                          utils.wishlist.getById.invalidate({ id: wishlistId });
                          notifications.success('Dibs effect updated');
                        },
                        onError: (error) => {
                          notifications.error(error.message);
                        },
                      });
                    }}
                  />
                </div>
              )}

              {/* Link to Event - for BIRTHDAY and CUSTOM wishlists without an event */}
              {(wishlist?.type === 'BIRTHDAY' || wishlist?.type === 'CUSTOM') && !wishlist?.event && (
                <div className="flex items-start justify-between gap-4 pt-2 border-t border-base-200">
                  <div className="flex-1">
                    <p className="font-medium">Link to an event</p>
                    <p className="text-sm text-base-content/60">
                      Make this list appear under a group event so others can see what you want for that occasion
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setShowSettingsDialog(false);
                      setShowLinkToEventModal(true);
                    }}
                    className="gap-1.5 shrink-0"
                  >
                    <LinkIcon className="h-3.5 w-3.5" />
                    Link
                  </Button>
                </div>
              )}

            </div>

            <Group justify="end" className="mt-4">
              <Button onClick={() => setShowSettingsDialog(false)}>Done</Button>
            </Group>
          </Stack>
        </Modal>

        {/* Collaborators Dialog */}
        <Modal
          opened={showCollaboratorsDialog}
          onClose={() => setShowCollaboratorsDialog(false)}
          title="Manage Collaborators"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Invite others to add and edit items on this list. Collaborators can add, edit, delete, and reorder items.
            </Text>

            <div className="space-y-6 py-2">
              {/* Current collaborators */}
              {wishlist?.collaborators && wishlist.collaborators.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Users className="h-4 w-4 text-secondary" />
                    <span className="text-sm font-medium">Current Collaborators</span>
                    <Badge className="badge-sm bg-secondary/20 text-secondary border-0">
                      {wishlist.collaborators.length}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {wishlist.collaborators.map((collab) => (
                      <div key={collab.id} className="flex items-center justify-between p-2 bg-base-200/50 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Avatar
                            src={collab.avatarUrl || undefined}
                            fallback={(collab.displayName || 'U').charAt(0).toUpperCase()}
                            size="sm"
                          />
                          <span className="text-sm font-medium">{collab.displayName}</span>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-error hover:bg-error/10"
                          onClick={() => {
                            if (confirm(`Remove ${collab.displayName} as a collaborator?`)) {
                              removeCollaborator.mutate({
                                wishlistId,
                                userId: collab.id,
                              });
                            }
                          }}
                          disabled={removeCollaborator.isPending}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Pending invites */}
              {pendingInvitesQuery.data && pendingInvitesQuery.data.length > 0 && (
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <Clock className="h-4 w-4 text-warning" />
                    <span className="text-sm font-medium">Pending Invitations</span>
                    <Badge className="badge-sm bg-warning/20 text-warning border-0">
                      {pendingInvitesQuery.data.length}
                    </Badge>
                  </div>
                  <div className="space-y-2">
                    {pendingInvitesQuery.data.map((invite) => (
                      <div key={invite.id} className="flex items-center justify-between p-2 bg-warning/10 border border-warning/20 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4 text-warning" />
                          <div className="flex flex-col">
                            <span className="text-sm">{invite.email}</span>
                            <span className="text-xs text-base-content/50">
                              Sent {formatRelativeTime(invite.createdAt)}
                            </span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-error hover:bg-error/10"
                          onClick={() => {
                            if (confirm(`Cancel invitation to ${invite.email}?`)) {
                              revokeInvite.mutate({ inviteId: invite.id });
                            }
                          }}
                          disabled={revokeInvite.isPending}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Empty state */}
              {(!wishlist?.collaborators || wishlist.collaborators.length === 0) &&
               (!pendingInvitesQuery.data || pendingInvitesQuery.data.length === 0) && (
                <div className="text-center py-4 text-base-content/60">
                  <Users className="h-8 w-8 mx-auto mb-2 text-base-content/40" />
                  <p className="text-sm">No collaborators yet</p>
                  <p className="text-xs mt-1">Invite someone to collaborate on this list</p>
                </div>
              )}

              {/* Invite new collaborator */}
              {((wishlist?.collaborators?.length ?? 0) + (pendingInvitesQuery.data?.length ?? 0)) < 10 ? (
                <div className="border-t border-base-300 pt-4">
                  <div className="flex items-center gap-2 mb-3">
                    <UserPlus className="h-4 w-4 text-primary" />
                    <span className="text-sm font-medium">Send Invitation</span>
                  </div>
                  <div className="flex gap-2">
                    <Input
                      type="email"
                      placeholder="Enter email address"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      className="flex-1"
                      onEnterSubmit={() => {
                        if (inviteEmail.trim() && !sendCollaboratorInvite.isPending) {
                          sendCollaboratorInvite.mutate({
                            wishlistId,
                            email: inviteEmail.trim(),
                          });
                        }
                      }}
                    />
                    <Button
                      onClick={() => {
                        if (inviteEmail.trim()) {
                          sendCollaboratorInvite.mutate({
                            wishlistId,
                            email: inviteEmail.trim(),
                          });
                        }
                      }}
                      disabled={!inviteEmail.trim() || sendCollaboratorInvite.isPending}
                    >
                      {sendCollaboratorInvite.isPending ? 'Sending...' : 'Invite'}
                    </Button>
                  </div>
                  <p className="text-xs text-base-content/50 mt-2">
                    They&apos;ll receive an email to accept the invitation
                  </p>
                </div>
              ) : (
                <div className="border-t border-base-300 pt-4">
                  <div className="flex items-center gap-2 p-3 bg-base-200/50 rounded-lg">
                    <Users className="h-4 w-4 text-base-content/50" />
                    <span className="text-sm text-base-content/70">
                      Maximum of 10 collaborators reached
                    </span>
                  </div>
                </div>
              )}
            </div>

            <Group justify="end" className="mt-2">
              <Button onClick={() => setShowCollaboratorsDialog(false)}>Done</Button>
            </Group>
          </Stack>
        </Modal>

        {/* Delete Item Dialog */}
        <DeleteItemDialog
          isOpen={showDeleteDialog}
          onClose={() => setShowDeleteDialog(false)}
          item={itemToDelete ? {
            id: itemToDelete.id,
            name: itemToDelete.name,
            dibs: Array.isArray(itemToDelete.dibs) ? itemToDelete.dibs.map((d: any) => ({
              type: d.type,
              status: d.status,
              purchased: d.purchased,
              participantPurchased: d.participantPurchased,
              user: d.user,
            })) : undefined,
          } : null}
          acknowledged={deleteAcknowledged}
          onAcknowledgedChange={setDeleteAcknowledged}
          dibbersRevealed={deleteDibbersRevealed}
          revealedDibbers={revealedDeleteDibbers}
          showRevealConfirm={showDeleteRevealConfirmModal}
          onOpenRevealConfirm={() => setShowDeleteRevealConfirmModal(true)}
          onCloseRevealConfirm={() => setShowDeleteRevealConfirmModal(false)}
          onRevealDibbers={handleRevealDeleteDibbers}
          isRevealingDibbers={revealDibbers.isPending}
          onDelete={handleDeleteItem}
          isDeleting={deleteItem.isPending}
        />

        {/* Group Dib Dialogs */}
        <GroupDibOnboardingModal
          isOpen={hookShowGroupDibOnboarding}
          onComplete={hookHandleOnboardingComplete}
        />

        <StartGroupDibDialog
          isOpen={showStartGroupDibDialog}
          onClose={() => {
            setShowStartGroupDibDialog(false);
            setSelectedGroupDibItem(null);
          }}
          itemId={selectedGroupDibItem?.id || ''}
          itemName={selectedGroupDibItem?.name || ''}
          itemPrice={selectedGroupDibItem?.price != null ? Number(selectedGroupDibItem.price) : null}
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
          shareAmount={selectedGroupDibItem ? dibHelpers.getUserShareAmount(selectedGroupDibItem) : null}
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
                  currentParticipants: groupDibDetails.currentParticipants,
                  deadline: groupDibDetails.deadline ?? null,
                  recipient: groupDibDetails.recipient,
                  participants: groupDibDetails.participants.map((p) => ({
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
          isInitiator={selectedGroupDibItem ? dibHelpers.isUserGroupDibInitiator(selectedGroupDibItem) : false}
          onSuccess={() => {
            handleGroupDibSuccess();
            refetchGroupDibDetails();
          }}
        />

        {/* Link Wishlist Modal */}
        <LinkWishlistModal
          opened={showLinkWishlistModal}
          onClose={() => setShowLinkWishlistModal(false)}
          wishlistId={wishlistId}
        />

        {/* Link to Event Modal - for birthday/custom wishlists to link TO events */}
        <LinkToEventModal
          opened={showLinkToEventModal}
          onClose={() => setShowLinkToEventModal(false)}
          wishlistId={wishlistId}
          wishlistName={wishlist?.name || 'My Birthday'}
          onLinked={() => {
            // Refresh wishlist data to show updated linking status
            utils.wishlist.getById.invalidate({ id: wishlistId });
          }}
        />

        {/* Auth Dib Modal - for guests trying to dib */}
        {(() => {
          const pendingItem = items?.find((item) => item.id === pendingDibItemId);
          return (
            <AuthDibModal
              isOpen={showAuthDibModal}
              onClose={() => {
                setShowAuthDibModal(false);
                setPendingDibItemId(null);
              }}
              itemId={pendingDibItemId || ''}
              itemName={pendingItem?.name || ''}
              itemPrice={pendingItem?.price ?? null}
              wishlistId={wishlistId}
              shareToken={shareToken}
              onComplete={() => {
                refetchItems();
                setShowAuthDibModal(false);
                setPendingDibItemId(null);
              }}
            />
          );
        })()}

        {/* Auth Follow Modal - for guests trying to follow */}
        <AuthDibModal
          isOpen={showAuthFollowModal}
          onClose={() => setShowAuthFollowModal(false)}
          mode="follow"
          wishlistId={wishlistId}
          wishlistOwnerName={wishlist?.ownerEffectiveDisplayName || wishlist?.owner?.displayName || undefined}
          shareToken={shareToken}
          onComplete={() => {
            setShowAuthFollowModal(false);
            // Refresh wishlist data to show updated follow status
            utils.wishlist.getById.invalidate({ id: wishlistId });
          }}
        />

        {/* Auth Offlist Modal - for guests trying to add offlist ideas */}
        <AuthDibModal
          isOpen={showAuthOfflistModal}
          onClose={() => setShowAuthOfflistModal(false)}
          mode="offlist"
          wishlistId={wishlistId}
          wishlistOwnerName={wishlist?.ownerEffectiveDisplayName || wishlist?.owner?.displayName || undefined}
          shareToken={shareToken}
          onComplete={() => {
            setShowAuthOfflistModal(false);
            // Open the add idea dialog after successful auth
            if (!eventGroupId) {
              setNewIdea({ ...EMPTY_IDEA_FORM_DATA, visibility: 'hidden' });
            } else {
              setNewIdea({ ...EMPTY_IDEA_FORM_DATA });
            }
            setShowAddIdeaDialog(true);
          }}
        />

        {/* Undo Dib Confirmation Dialog */}
        {showUndoDibConfirm && pendingUndoDibItem && (() => {
          const isPrivateOfflistIdea = pendingUndoDibItem.type === 'GIFT_IDEA' && !pendingUndoDibItem.visibleToGroup;
          const isPublicOfflistIdea = pendingUndoDibItem.type === 'GIFT_IDEA' && pendingUndoDibItem.visibleToGroup;

          return (
            <div className="modal modal-open">
              <div className="modal-box max-w-sm">
                <h3 className="font-bold text-lg">
                  {isPrivateOfflistIdea ? 'Delete Offlist Idea?' : 'Remove Dibs?'}
                </h3>
                <p className="py-4 text-base-content/80">
                  {isPrivateOfflistIdea ? (
                    <>
                      Since this is a <strong>private</strong> offlist idea that only you can see, removing your dibs will <strong>delete it entirely</strong>.
                    </>
                  ) : isPublicOfflistIdea ? (
                    <>
                      Are you sure you want to remove your dibs on <strong>{pendingUndoDibItem.name}</strong>?
                      <span className="block mt-2 text-sm text-base-content/60">
                        This idea is visible to the group, so others will be able to dib it.
                      </span>
                    </>
                  ) : (
                    <>
                      Are you sure you want to remove your dibs on <strong>{pendingUndoDibItem.name}</strong>?
                    </>
                  )}
                </p>
                <div className="modal-action">
                  <button
                    onClick={handleCancelUndoDibs}
                    className="btn btn-ghost"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleConfirmUndoDibs}
                    disabled={undoDibs.isPending}
                    className={isPrivateOfflistIdea ? 'btn btn-error' : 'btn btn-warning'}
                  >
                    {undoDibs.isPending ? (
                      <span className="loading loading-spinner loading-sm"></span>
                    ) : isPrivateOfflistIdea ? (
                      'Delete Idea'
                    ) : (
                      'Remove Dibs'
                    )}
                  </button>
                </div>
              </div>
              <div className="modal-backdrop" onClick={handleCancelUndoDibs}>
                <button>close</button>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Confetti celebration effect for dibs */}
      {showConfetti && (() => {
        // Use event's confetti style if linked to event, otherwise use wishlist's confetti style
        const eventConfettiStyle = (wishlist?.event as any)?.confettiStyle;
        const wishlistConfettiStyle = wishlist?.confettiStyle;

        // Priority: event confetti > wishlist confetti > default for birthday lists
        let style: 'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves' | null = null;

        if (eventConfettiStyle && eventConfettiStyle !== 'none') {
          style = eventConfettiStyle as 'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves';
        } else if (wishlistConfettiStyle && wishlistConfettiStyle !== 'none') {
          style = wishlistConfettiStyle as 'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves';
        } else if (wishlist?.type === 'BIRTHDAY') {
          style = 'confetti-multi'; // Default rainbow confetti for birthday lists
        }

        if (!style) return null;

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
    </>
  );

  return isAuthenticated && session?.user ? (
    <AppLayout user={session.user}>{pageContent}</AppLayout>
  ) : (
    <GuestLayout callbackUrl={currentUrl}>{pageContent}</GuestLayout>
  );
}
