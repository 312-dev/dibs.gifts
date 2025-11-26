'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { SpendOMeter } from '@/shared/components/SpendOMeter';
import { PriorityRegion } from '@/shared/components/PriorityRegion';
import { DraggableItemCard } from '@/shared/components/DraggableItemCard';
import { BookmarkletTip } from '@/shared/components/BookmarkletTip';
import { DynamicCanvasConfettiEffect } from '@/shared/components/DynamicConfetti';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import { NotFound } from '@/shared/components/NotFound';
import { PagePinButton } from '@/shared/components/PagePinButton';
import { AutoPanScroll } from '@/shared/components/AutoPanScroll';
import { LinkedListSection } from '@/shared/components/wishlist/LinkedListSection';
import { type WishlistItemData } from '@/shared/components/wishlist/WishlistItemCard';
import { LinkWishlistModal } from '@/shared/components/wishlist/LinkWishlistModal';
import { LinkListPrompt } from '@/shared/components/wishlist/LinkListPrompt';
import {
  StartGroupDibDialog,
  JoinGroupDibDialog,
  LeaveGroupDibDialog,
  GroupDibSettingsDialog,
} from '@/shared/components/GroupDibDialog';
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
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { handleCommentEnter } from '@/lib/utils/formKeyHandler';
import { useSession } from 'next-auth/react';
import { redirect, useParams, useSearchParams } from 'next/navigation';
import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import { formatRelativeTime } from '@/shared/lib/date-utils';
import { getPossessive, getWishlistDisplayName } from '@/lib/utils/wishlist-name';
import { useTrackPageVisit } from '@/lib/hooks/useRecentPages';
import {
  MoreVertical,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Image as ImageIcon,
  MapPin,
  ThumbsUp,
  Heart,
  PartyPopper,
  MessageCircleQuestion,
  MessageCircle,
  ArrowUpDown,
  ArrowLeft,
  Eye,
  EyeOff,
  Smile,
  Send,
  Check,
  Reply,
  UserCheck,
  Gift,
  Lightbulb,
  Users,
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
  Package,
  Bookmark,
  ListX,
  Ruler,
  Paintbrush,
} from 'lucide-react';
import {
  DndContext,
  DragEndEvent,
  DragStartEvent,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  DragOverlay,
  closestCenter,
} from '@dnd-kit/core';
import { ItemPriority } from '@/entities/item/Item.entity';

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
  thumbnailUrl?: string | null;
  size?: string | null;
  color?: string | null;
  dibs?: unknown;
};

// Helper to get contrasting text color for a background hex color
function getContrastColor(hexColor: string): string {
  // Remove # if present
  const hex = hexColor.replace('#', '');
  const r = parseInt(hex.substring(0, 2), 16);
  const g = parseInt(hex.substring(2, 4), 16);
  const b = parseInt(hex.substring(4, 6), 16);
  // Calculate relative luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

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

// Shipping address type
type ShippingAddress = {
  street?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  country?: string;
  specialInstructions?: string;
};

// Copyable address line component
function CopyableAddressLine({ text, className }: { text: string; className?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <Tooltip label={copied ? 'Copied!' : 'Click to copy'} className="block">
      <div
        className={`cursor-pointer hover:text-primary transition-colors ${copied ? 'text-success' : ''} ${className || ''}`}
        onClick={handleCopy}
      >
        {copied ? '✓ Copied!' : text}
      </div>
    </Tooltip>
  );
}

// Shipping address tooltip with copy functionality

function ShippingAddressTooltip({
  address,
  children
}: {
  address: ShippingAddress | null | undefined;
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  if (!address?.street) {
    return (
      <Tooltip label="Ship directly to owner">
        {children as React.ReactElement}
      </Tooltip>
    );
  }

  const addressLines = [
    { label: 'street', value: address.street },
    { label: 'city', value: [address.city, address.state, address.zipCode].filter(Boolean).join(', ') },
    { label: 'country', value: address.country },
  ].filter(line => line.value);

  const fullAddress = addressLines.map(l => l.value).join('\n');

  const copyToClipboard = async (text: string, label: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(label);
    setTimeout(() => setCopied(null), 1500);
  };

  const handleMouseEnter = () => {
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    setIsOpen(true);
  };

  const handleMouseLeave = () => {
    timeoutRef.current = setTimeout(() => setIsOpen(false), 150);
  };

  return (
    <div
      className="relative inline-block"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {children}
      {isOpen && (
        <div
          className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-50 p-3 shadow-lg bg-base-100 border border-base-300 rounded-lg min-w-[220px]"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <div className="space-y-1">
            {addressLines.map((line, i) => (
              <div
                key={i}
                className={`cursor-pointer hover:bg-base-200 -mx-2 px-2 py-1 rounded transition-colors ${copied === line.label ? 'bg-success/10' : ''}`}
                onClick={() => copyToClipboard(line.value!, line.label)}
              >
                <span className={`text-sm select-all ${copied === line.label ? 'text-success' : 'text-base-content'}`}>
                  {copied === line.label ? '✓ Copied!' : line.value}
                </span>
              </div>
            ))}
          </div>
          <div className="border-t border-base-300 mt-2 pt-2">
            <button
              className="btn btn-xs btn-ghost w-full gap-1.5"
              onClick={() => copyToClipboard(fullAddress, 'full')}
            >
              {copied === 'full' ? (
                <>
                  <Check className="h-3 w-3 text-success" />
                  Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  Copy full address
                </>
              )}
            </button>
          </div>
          <p className={`text-[10px] text-center mt-2 ${copied ? 'text-success' : 'text-base-content/40'}`}>
            {copied ? '(copied!)' : '(click text to copy)'}
          </p>
          {/* Arrow */}
          <div className="absolute left-1/2 -translate-x-1/2 -bottom-1.5 w-3 h-3 bg-base-100 border-r border-b border-base-300 rotate-45" />
        </div>
      )}
    </div>
  );
}

export default function WishlistDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const wishlistId = params.id as string;
  const shareToken = searchParams.get('token') || undefined;

  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const utils = trpc.useUtils();
  const { data: wishlist, isLoading: wishlistLoading } = trpc.wishlist.getById.useQuery({
    id: wishlistId,
    shareToken,
  });
  const {
    data: items,
    isLoading: itemsLoading,
    refetch: refetchItems,
  } = trpc.item.listByWishlist.useQuery({ wishlistId });
  const { data: spendingData } = trpc.spend.getSpendingByWishlistOwner.useQuery(
    { wishlistId },
    { enabled: !!wishlistId }
  );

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
  const toggleReaction = trpc.reaction.toggle.useMutation({
    onSuccess: () => utils.reaction.getSummariesForItems.invalidate(),
  });
  const removeReaction = trpc.reaction.remove.useMutation({
    onSuccess: () => utils.reaction.getSummariesForItems.invalidate(),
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
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [isDraggingNewItem, setIsDraggingNewItem] = useState(false);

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
  const [isFetchingEditMetadata, setIsFetchingEditMetadata] = useState(false);
  const [isDraggingEditItem, setIsDraggingEditItem] = useState(false);

  // Confetti state for dib celebration
  const [showConfetti, setShowConfetti] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [confettiButtonRect, setConfettiButtonRect] = useState<DOMRect | undefined>(undefined);

  // Dib acknowledgment state for editing items with active dibs
  const [dibAcknowledged, setDibAcknowledged] = useState(false);
  const [dibbersRevealed, setDibbersRevealed] = useState(false);
  const [showRevealConfirmModal, setShowRevealConfirmModal] = useState(false);
  const [revealedDibbers, setRevealedDibbers] = useState<Array<{
    id: string;
    displayName: string;
    avatarUrl?: string | null;
    quantity: number;
    type: string;
  }>>([]);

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

  // Inline expandable comments state
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [inlineCommentInputs, setInlineCommentInputs] = useState<Record<string, string>>({});
  const [inlineShareWithOwner, setInlineShareWithOwner] = useState<Record<string, boolean>>({});
  const [commentsDisplayLimit, setCommentsDisplayLimit] = useState<Record<string, number>>({});
  const [shakeCommentInput, setShakeCommentInput] = useState<string | null>(null);
  // Inline reply state - keyed by itemId
  const [inlineReplyingTo, setInlineReplyingTo] = useState<Record<string, { commentId: string; userName: string; isVisible: boolean } | null>>({});
  const COMMENTS_PER_PAGE = 3;

  const [sortBy, setSortBy] = useState<'priority' | 'price-low' | 'price-high'>('priority');
  const [hideClaimedItems, setHideClaimedItems] = useState(false);

  // Highlighted item state (for anchor link navigation from notifications)
  const [highlightedItemId, setHighlightedItemId] = useState<string | null>(null);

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

  // Quantity selector state for multi-quantity dibs
  const [showQuantitySelector, setShowQuantitySelector] = useState(false);
  const [quantitySelectorItem, setQuantitySelectorItem] = useState<WishlistItem | null>(null);
  const [selectedDibQuantity, setSelectedDibQuantity] = useState(1);

  // Group dib dialog state
  const [showStartGroupDibDialog, setShowStartGroupDibDialog] = useState(false);
  const [showJoinGroupDibDialog, setShowJoinGroupDibDialog] = useState(false);
  const [showLeaveGroupDibDialog, setShowLeaveGroupDibDialog] = useState(false);
  const [showGroupDibSettingsDialog, setShowGroupDibSettingsDialog] = useState(false);
  const [selectedGroupDibItem, setSelectedGroupDibItem] = useState<WishlistItem | null>(null);

  // Undo dib confirmation state
  const [showUndoDibConfirm, setShowUndoDibConfirm] = useState(false);
  const [pendingUndoDibItem, setPendingUndoDibItem] = useState<WishlistItem | null>(null);

  // Linked list state
  const [showLinkWishlistModal, setShowLinkWishlistModal] = useState(false);

  // Linked list queries
  // getLinkedList is enabled for all viewers - anyone who can see the wishlist can see its linked items
  // getAvailableToLink is only for owners since only they can link wishlists
  const isOwnerForLinkedLists = wishlist?.owner?.email === session?.user?.email;
  const { data: linkedListData } = trpc.wishlistLink.getLinkedList.useQuery(
    { wishlistId },
    { enabled: !!wishlistId, refetchOnWindowFocus: true, staleTime: 0 }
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

  // Drag-and-drop state
  const [activeItemId, setActiveItemId] = useState<string | null>(null);
  const reorderItems = trpc.item.reorderItems.useMutation();

  // Configure sensors for drag-and-drop (long-press for mobile)
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8, // 8px movement before drag starts (prevents accidental drags)
      },
    }),
    useSensor(TouchSensor, {
      activationConstraint: {
        delay: 500, // 500ms long-press for mobile
        tolerance: 5, // Allow 5px movement during long-press
      },
    })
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

  // Query comments for inline expanded view - we'll use the existing listByItem query
  // but track which items are expanded
  const expandedItemIds = Object.entries(expandedComments)
    .filter(([, isExpanded]) => isExpanded)
    .map(([id]) => id);

  // Store comments per item - using a record to track multiple expanded items
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [inlineCommentsCache, setInlineCommentsCache] = useState<Record<string, any[]>>({});

  // Query comments for the first expanded item (we'll cycle through on expansion)
  const currentExpandedItemId = expandedItemIds[0] || '';
  const { data: inlineCommentsData, refetch: refetchInlineComments } = trpc.comment.listByItem.useQuery(
    {
      itemId: currentExpandedItemId,
      groupId: groupId || '',
    },
    {
      enabled: !!currentExpandedItemId && !!groupId,
      refetchInterval: 10000, // Poll every 10 seconds for real-time updates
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
  // Must wait for wishlistOwnerId to prevent showing invisible comments to the owner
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
  const { data: commentPreviews, refetch: refetchCommentPreviews } = trpc.comment.getPreviewsForItems.useQuery(
    {
      itemIds,
      groupId: groupId || '',
      wishlistOwnerId: wishlistOwnerId,
    },
    {
      enabled: itemIds.length > 0 && !!groupId && wishlistOwnerId !== undefined,
      refetchInterval: 15000, // Poll every 15 seconds for real-time updates
    }
  );

  // Query reaction summaries for all items (only in group context and not own wishlist)
  const { data: reactionSummaries, refetch: refetchReactionSummaries } = trpc.reaction.getSummariesForItems.useQuery(
    {
      itemIds,
      groupId: groupId || '',
    },
    {
      enabled: itemIds.length > 0 && !!groupId && !isOwnWishlistCheck,
    }
  );

  // Query unread comment counts for all items (in group context)
  // Must wait for wishlistOwnerId to prevent counting invisible comments for the owner
  const { data: unreadCounts, refetch: refetchUnreadCounts } = trpc.comment.getUnreadCounts.useQuery(
    {
      itemIds,
      groupId: groupId || '',
      wishlistOwnerId: wishlistOwnerId,
    },
    {
      enabled: itemIds.length > 0 && !!groupId && wishlistOwnerId !== undefined,
      refetchInterval: 15000, // Poll every 15 seconds for real-time updates
    }
  );

  // Helper functions for dibs (defined before early returns to avoid hook ordering issues)
  const getItemDib = useCallback((item: WishlistItem) => {
    return item.dibs && Array.isArray(item.dibs) && item.dibs.length > 0 ? item.dibs[0] : null;
  }, []);

  const isItemDibbed = useCallback((item: WishlistItem) => {
    return getItemDib(item) !== null;
  }, [getItemDib]);

  // Check if item is fully claimed (all quantity has been dibbed)
  const isItemFullyClaimed = useCallback((item: WishlistItem) => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    if (dibsArray.length === 0) return false;
    const claimedQuantity = dibsArray.reduce((sum: number, dib: { quantity?: number }) => sum + (dib.quantity || 1), 0);
    return claimedQuantity >= item.quantity;
  }, []);

  const isItemDibbedByCurrentUser = (item: WishlistItem) => {
    const dib = getItemDib(item);
    return dib && dib.user && dib.user.email === session?.user?.email;
  };

  // Check if item is ONLY dibbed by the current user (no other dibbers involved)
  // Returns true if all dibs on the item belong to the current user
  const isItemOnlyDibbedByCurrentUser = useCallback((item: WishlistItem) => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    if (dibsArray.length === 0) return false;

    // Check if all dibs belong to the current user
    return dibsArray.every(
      (dib: { user?: { email?: string } }) => dib.user?.email === session?.user?.email
    );
  }, [session?.user?.email]);

  // Check if item is eligible for group dibs (price > $30 or unpriced)
  const isGroupDibEligible = useCallback((item: WishlistItem) => {
    const price = item.price ? Number(item.price) : 0;
    return price > 30 || price === 0;
  }, []);

  // Check if item has an active group dib
  const hasGroupDib = useCallback((item: WishlistItem) => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    return dibsArray.some(
      (dib: { type?: string }) =>
        dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT'
    );
  }, []);

  // Get the initiator's dib for a group dib item (has targetParticipants, etc.)
  const getGroupDibInitiator = useCallback((item: WishlistItem) => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    return dibsArray.find((dib: { type?: string }) => dib.type === 'GROUP_INITIATOR') as
      | {
          type: string;
          targetParticipants?: number;
          allowFlexibleContributions?: boolean;
          deadline?: Date;
          contributionAmount?: number;
          user: { email: string; displayName?: string | null };
        }
      | undefined;
  }, []);

  // Check if current user is part of a group dib on this item
  const isUserInGroupDib = useCallback(
    (item: WishlistItem) => {
      const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
      return dibsArray.some(
        (dib: { type?: string; user?: { email?: string } }) =>
          (dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT') &&
          dib.user?.email === session?.user?.email
      );
    },
    [session?.user?.email]
  );

  // Check if current user is the group dib initiator
  const isUserGroupDibInitiator = useCallback(
    (item: WishlistItem) => {
      const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
      return dibsArray.some(
        (dib: { type?: string; user?: { email?: string } }) =>
          dib.type === 'GROUP_INITIATOR' && dib.user?.email === session?.user?.email
      );
    },
    [session?.user?.email]
  );

  // Get current participant count for a group dib
  const getGroupDibParticipantCount = useCallback((item: WishlistItem) => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    return dibsArray.filter(
      (dib: { type?: string }) =>
        dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT'
    ).length;
  }, []);

  // Get user's share amount for join dialog
  const getUserShareAmount = useCallback((item: WishlistItem) => {
    const initiator = getGroupDibInitiator(item);
    if (!initiator || !item.price) return null;
    const targetParticipants = initiator.targetParticipants || 2;
    return Number(item.price) / targetParticipants;
  }, [getGroupDibInitiator]);

  // Group items by priority (for drag-and-drop regions)
  // IMPORTANT: These useMemo hooks must be called before any early returns to satisfy React's Rules of Hooks
  const baseItemsByPriority = useMemo(() => {
    // Sort and filter items
    const filteredItems = items
      ? items.filter((item) => {
          // Filter out fully claimed items if hideClaimedItems is true
          // Only hide if all quantity has been dibbed
          if (hideClaimedItems && isItemFullyClaimed(item)) {
            return false;
          }
          return true;
        })
      : [];

    const grouped = {
      HIGH: filteredItems.filter((item) => item.priority === 'HIGH'),
      MEDIUM: filteredItems.filter((item) => item.priority === 'MEDIUM'),
      LOW: filteredItems.filter((item) => item.priority === 'LOW'),
    };

    // Sort items within each priority group based on selected sort option
    Object.keys(grouped).forEach((priority) => {
      const key = priority as keyof typeof grouped;
      grouped[key] = grouped[key].sort((a, b) => {
        if (sortBy === 'priority') {
          // When sorting by priority, use custom sortOrder
          return a.sortOrder - b.sortOrder;
        } else if (sortBy === 'price-low') {
          return (a.price || 0) - (b.price || 0);
        } else if (sortBy === 'price-high') {
          return (b.price || 0) - (a.price || 0);
        }
        return 0;
      });
    });

    return grouped;
  }, [items, hideClaimedItems, sortBy, isItemFullyClaimed]);

  // Create base sorted items
  const baseSortedItems = useMemo(
    () => [...baseItemsByPriority.HIGH, ...baseItemsByPriority.MEDIUM, ...baseItemsByPriority.LOW],
    [baseItemsByPriority]
  );

  // Use base items directly - let @dnd-kit handle visual feedback with transforms
  // This prevents infinite render loops caused by array recreation during drag
  const itemsByPriority = baseItemsByPriority;
  const sortedItems = baseSortedItems;

  // Check if items have mixed priorities (to show/hide region borders)
  const hasMixedPriorities = useMemo(
    () =>
      (itemsByPriority.HIGH.length > 0 ? 1 : 0) +
        (itemsByPriority.MEDIUM.length > 0 ? 1 : 0) +
        (itemsByPriority.LOW.length > 0 ? 1 : 0) >
      1,
    [itemsByPriority]
  );

  // Check if there's a draft comment or editing in progress (blocks dragging)
  const hasDraftComment = useMemo(
    () =>
      Object.values(inlineCommentInputs).some((text) => text.trim().length > 0) ||
      editingCommentId !== null,
    [inlineCommentInputs, editingCommentId]
  );

  // Shake the comment input when user tries to drag while draft exists
  const handleDraftDragAttempt = useCallback(() => {
    const itemWithUnsavedComment = Object.entries(inlineCommentInputs).find(
      ([, text]) => text.trim().length > 0
    );
    if (itemWithUnsavedComment) {
      const [itemId] = itemWithUnsavedComment;
      const element = document.getElementById(`comment-input-${itemId}`);
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setShakeCommentInput(itemId);
        setTimeout(() => setShakeCommentInput(null), 1000);
      }
    }
  }, [inlineCommentInputs]);

  // Check if item to delete has any purchased dibs
  // IMPORTANT: This useMemo must be called before any early returns to satisfy React's Rules of Hooks
  const itemToDeleteHasPurchasedDib = useMemo(() => {
    if (!itemToDelete) return false;
    const dibsArray = Array.isArray(itemToDelete.dibs) ? itemToDelete.dibs : [];
    return dibsArray.some((dib: { purchased?: boolean; participantPurchased?: boolean }) =>
      dib.purchased || dib.participantPurchased
    );
  }, [itemToDelete]);

  if (!session?.user) return null;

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
  const handleFetchMetadataForNewItem = async () => {
    if (!newItem.url) {
      notifications.error('Please enter a URL first');
      return;
    }

    setIsFetchingMetadata(true);
    try {
      const result = await utils.item.fetchMetadata.fetch({ url: newItem.url });
      if (result.success && result.data) {
        const updates: Partial<typeof newItem> = {};
        // Auto-fill empty fields from metadata
        if (!newItem.name && result.data.title) updates.name = result.data.title;
        if (result.data.image) updates.thumbnailUrl = result.data.image;
        if (!newItem.price && result.data.price !== undefined) updates.price = String(result.data.price);
        // If URL was expanded (e.g., a.co -> full amazon.com URL), update the URL field
        if (result.data.expandedUrl) updates.url = result.data.expandedUrl;

        setNewItem({ ...newItem, ...updates });
        notifications.success('Fetched item details from URL!');
      } else {
        notifications.error('Could not fetch details from URL');
      }
    } catch {
      notifications.error('Failed to fetch URL metadata');
    } finally {
      setIsFetchingMetadata(false);
    }
  };

  // Helper: Fetch metadata from URL for Edit Item
  const handleFetchMetadataForEditItem = async () => {
    if (!editItemData.url) {
      notifications.error('Please enter a URL first');
      return;
    }

    setIsFetchingEditMetadata(true);
    try {
      const result = await utils.item.fetchMetadata.fetch({ url: editItemData.url });
      if (result.success && result.data) {
        const updates: Partial<typeof editItemData> = {};
        // Auto-fill fields from metadata
        if (result.data.title) updates.name = result.data.title;
        if (result.data.image) updates.thumbnailUrl = result.data.image;
        if (!editItemData.price && result.data.price !== undefined) updates.price = String(result.data.price);
        // If URL was expanded (e.g., a.co -> full amazon.com URL), update the URL field
        if (result.data.expandedUrl) updates.url = result.data.expandedUrl;

        setEditItemData({ ...editItemData, ...updates });
        notifications.success('Fetched item details from URL!');
      } else {
        notifications.error('Could not fetch details from URL');
      }
    } catch {
      notifications.error('Failed to fetch URL metadata');
    } finally {
      setIsFetchingEditMetadata(false);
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

  const handleAddItem = async () => {
    try {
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
        shipDirectlyToOwner: false,
      });
      refetchItems();
      notifications.success('Item added!');
    } catch (error) {
      notifications.error('Failed to add item', error);
    }
  };

  const handleOpenEditDialog = (item: WishlistItem & { shipDirectlyToOwner?: boolean }) => {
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
    // Reset dib acknowledgment state
    setDibAcknowledged(false);
    setDibbersRevealed(false);
    setRevealedDibbers([]);
    setShowEditItemDialog(true);
  };

  const handleRevealDibbers = async () => {
    if (!editingItem) return;

    try {
      const result = await revealDibbers.mutateAsync({ itemId: editingItem.id });
      setRevealedDibbers(result.dibbers);
      setDibbersRevealed(true);
      setShowRevealConfirmModal(false);
    } catch (error) {
      notifications.error('Failed to reveal dibbers', error);
    }
  };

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
  const getAvailableQuantity = (item: WishlistItem) => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    const claimedQuantity = dibsArray.reduce((sum: number, dib: { quantity?: number }) => sum + (dib.quantity || 1), 0);
    return item.quantity - claimedQuantity;
  };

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
      // Use event's confetti style if set, otherwise default to rainbow for owner-based lists (like birthday)
      const eventConfettiStyle = (wishlist?.event as any)?.confettiStyle;
      const isOwnerBasedList = wishlist?.type === 'BIRTHDAY';
      const shouldShowConfetti = (eventConfettiStyle && eventConfettiStyle !== 'none') || isOwnerBasedList;

      if (shouldShowConfetti) {
        // Store button position for explosive confetti types
        setConfettiButtonRect(buttonRect);
        setConfettiKey(prev => prev + 1);
        setShowConfetti(true);
        // Auto-hide confetti after animation
        setTimeout(() => setShowConfetti(false), 4000);
      }
    } catch (error) {
      notifications.error('Failed to call dibs', error);
    }
  };

  // Handle dib button click - show selector for multi-quantity items
  const handleDibButtonClick = (item: WishlistItem, buttonRect?: DOMRect) => {
    const availableQty = getAvailableQuantity(item);
    if (availableQty === 1) {
      // Single item or only 1 remaining - dib immediately
      handleCallDibs(item.id, 1, buttonRect);
    } else {
      // Multi-quantity - show selector (store button rect for later use)
      setConfettiButtonRect(buttonRect);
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
  const handleStartGroupDib = (item: WishlistItem) => {
    setSelectedGroupDibItem(item);
    setShowStartGroupDibDialog(true);
  };

  // Handle clicking on "group dibbed!" button
  // - For initiators: always open settings dialog
  // - For participants: open leave dialog (unless clicking settings icon)
  const handleGroupDibButtonClick = (
    item: WishlistItem,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.stopPropagation();
    setSelectedGroupDibItem(item);

    // If user is the initiator, always open settings
    if (isUserGroupDibInitiator(item)) {
      setShowGroupDibSettingsDialog(true);
    } else {
      // For participants, check if click was on the settings icon
      const target = e.target as HTMLElement;
      if (target.closest('[data-group-dib-settings]')) {
        setShowGroupDibSettingsDialog(true);
      } else {
        // Clicking anywhere else triggers leave flow
        setShowLeaveGroupDibDialog(true);
      }
    }
  };

  // Open join group dib dialog
  const handleJoinGroupDib = (item: WishlistItem) => {
    setSelectedGroupDibItem(item);
    setShowJoinGroupDibDialog(true);
  };

  // Success callback for group dib dialogs
  const handleGroupDibSuccess = () => {
    invalidateWishlistQueries();
    setSelectedGroupDibItem(null);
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

  // Toggle inline comments expansion - only one item expanded at a time
  const handleToggleExpandComments = (itemId: string) => {
    const isCurrentlyExpanded = expandedComments[itemId];

    if (isCurrentlyExpanded) {
      // Collapsing - just close this item
      setExpandedComments((prev) => ({ ...prev, [itemId]: false }));
    } else {
      // Expanding - close all others and open this one
      setExpandedComments({ [itemId]: true });
      // Mark as read in database when expanding (only in group context)
      if (groupId) {
        markCommentsAsRead.mutateAsync({ itemId, groupId }).then(() => {
          refetchUnreadCounts();
        });
      }
      // Initialize display limit
      setCommentsDisplayLimit((limits) => ({
        ...limits,
        [itemId]: COMMENTS_PER_PAGE,
      }));
    }
  };

  // Handle loading more comments
  const handleLoadMoreComments = (itemId: string) => {
    setCommentsDisplayLimit((limits) => ({
      ...limits,
      [itemId]: (limits[itemId] || COMMENTS_PER_PAGE) + COMMENTS_PER_PAGE,
    }));
  };

  // Handle inline comment submission (for expanded inline comments)
  const handleInlineExpandedCommentSubmit = async (itemId: string) => {
    const text = inlineCommentInputs[itemId]?.trim();
    if (!text || !groupId) return;

    const replyTo = inlineReplyingTo[itemId];
    // Force visibility if replying to visible comment or owner
    const shouldBeVisible = replyTo?.isVisible || inlineShareWithOwner[itemId] || false;

    try {
      const result = await createComment.mutateAsync({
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
      // Refetch comment previews to update counts
      refetchCommentPreviews();
    } catch (error) {
      notifications.error('Failed to add comment', error);
    }
  };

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

  // Toggle reaction: adds if no reaction, removes if same emoji, replaces if different emoji
  const handleToggleReaction = async (itemId: string, emoji: string) => {
    if (!groupId) return;

    try {
      await toggleReaction.mutateAsync({
        itemId,
        groupId,
        emoji,
      });
      // Refetch reaction summaries to update the UI
      refetchReactionSummaries();
      // Refetch reactions if viewing them
      if (selectedItemForViewReactions === itemId) {
        // Trigger refetch by toggling the state
        setSelectedItemForViewReactions(null);
        setTimeout(() => setSelectedItemForViewReactions(itemId), 50);
      }
    } catch (error) {
      notifications.error('Failed to update reaction', error);
    }
  };

  const handleRemoveReaction = async (reactionId: string, itemId: string) => {
    try {
      await removeReaction.mutateAsync({ id: reactionId });
      // Refetch reaction summaries to update the UI
      refetchReactionSummaries();
      // Refetch reactions if viewing them
      if (selectedItemForViewReactions === itemId) {
        setSelectedItemForViewReactions(null);
        setTimeout(() => setSelectedItemForViewReactions(itemId), 50);
      }
    } catch (error) {
      notifications.error('Failed to remove reaction', error);
    }
  };

  if (wishlistLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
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
      </AppLayout>
    );
  }

  if (!wishlist) {
    return (
      <AppLayout user={session.user}>
        <NotFound
          icon={ListX}
          title="Wishlist not found"
          description="This wishlist may have been deleted or you don't have access to it."
          backHref="/wishlists"
          backLabel="Back to Wishlists"
          userEmail={session.user.email}
        />
      </AppLayout>
    );
  }

  const isOwnWishlist = wishlist?.owner?.email === session?.user?.email;
  const isCollaborator = wishlist?.isCollaborator ?? false;
  const canManageItems = wishlist?.canManageItems ?? isOwnWishlist;
  const isGroupContext = !!groupId;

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

  // Helper function to get label from emoji string
  const getReactionLabel = (emojiStr: string) => {
    const reaction = availableReactions.find((r) => r.emoji === emojiStr);
    return reaction ? reaction.label : emojiStr;
  };

  // Drag handlers
  const handleDragStart = (event: DragStartEvent) => {
    // Collapse all expanded comments when starting a drag
    setExpandedComments({});
    // Clear any inline reply state
    setInlineReplyingTo({});

    setActiveItemId(event.active.id as string);
  };

  const handleDragOver = () => {
    // Track drag over events - could be used for visual feedback in the future
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveItemId(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // Find the active item
    const activeItem = sortedItems.find((item) => item.id === activeId);
    if (!activeItem) return;

    // Determine target priority
    let targetPriority: ItemPriority = activeItem.priority;
    let targetIndex = 0;

    // Check if dropped over a priority region
    if (overId.startsWith('priority-')) {
      targetPriority = overId.replace('priority-', '') as ItemPriority;
      targetIndex = 0; // Add to start of region
    } else {
      // Dropped over another item
      const overItem = sortedItems.find((item) => item.id === overId);
      if (!overItem) return;

      targetPriority = overItem.priority;

      // Find the index within the priority group
      const itemsInPriority = itemsByPriority[targetPriority];
      const overIndex = itemsInPriority.findIndex((item) => item.id === overId);
      const activeIndex = itemsInPriority.findIndex((item) => item.id === activeId);

      if (activeItem.priority === targetPriority) {
        // Same priority, reorder
        if (activeIndex === overIndex) return; // No change
        targetIndex = overIndex;
      } else {
        // Different priority, insert at over position
        targetIndex = overIndex;
      }
    }

    // Call the reorder mutation
    try {
      await reorderItems.mutateAsync({
        wishlistId,
        itemId: activeId,
        newPriority: targetPriority,
        newIndex: targetIndex,
      });
      await refetchItems();
      notifications.success('Item reordered!');
    } catch (error) {
      notifications.error('Failed to reorder item', error);
    }
  };

  const handleDragCancel = () => {
    setActiveItemId(null);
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

  return (
    <AppLayout user={session.user}>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Navigation Bar: Back Link + Actions */}
        <div className="mb-4 flex items-center justify-between">
          {/* Back Navigation - Simple back link */}
          <Link
            href={eventInfo ? `/events/${eventInfo.id}` : '/wishlists'}
            className="flex items-center gap-1.5 text-sm text-base-content/70 hover:text-base-content transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="sm:hidden">Back</span>
            <span className="hidden sm:inline">
              {eventInfo ? `Back to ${eventInfo.icon ? `${eventInfo.icon} ` : ''}${eventInfo.name}` : 'Back'}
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
            {/* Share Button */}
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
                        value={(() => {
                          const base = typeof window !== 'undefined' ? window.location.origin : '';
                          if (wishlist.visibility === 'GROUPS_AND_LINK' && wishlist.shareToken) {
                            return `${base}/wishlists/${wishlistId}?token=${wishlist.shareToken}`;
                          }
                          return `${base}/wishlists/${wishlistId}`;
                        })()}
                        className="input input-sm input-bordered flex-1 text-xs bg-base-200/50"
                        onClick={(e) => (e.target as HTMLInputElement).select()}
                      />
                      <button
                        onClick={() => {
                          const base = window.location.origin;
                          const url = wishlist.visibility === 'GROUPS_AND_LINK' && wishlist.shareToken
                            ? `${base}/wishlists/${wishlistId}?token=${wishlist.shareToken}`
                            : `${base}/wishlists/${wishlistId}`;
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
                              checked={wishlist.visibility === 'ALL_MY_GROUPS'}
                              onChange={() => {
                                updateVisibility.mutate(
                                  { wishlistId, visibility: 'ALL_MY_GROUPS' },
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
                                <span className="text-sm font-medium">My groups only</span>
                              </div>
                              <p className="text-xs text-base-content/50">Only people in your groups can view</p>
                            </div>
                          </label>
                          <label className="flex items-center gap-3 p-2 rounded-lg hover:bg-base-200/50 cursor-pointer">
                            <input
                              type="radio"
                              name="visibility"
                              className="radio radio-sm radio-primary"
                              checked={wishlist.visibility === 'GROUPS_AND_LINK'}
                              onChange={() => {
                                updateVisibility.mutate(
                                  { wishlistId, visibility: 'GROUPS_AND_LINK' },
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
                                <LinkIcon className="h-3.5 w-3.5 text-base-content opacity-70" />
                                <span className="text-sm font-medium">My groups + anyone with link</span>
                              </div>
                              <p className="text-xs text-base-content/50">Groups and anyone with the special link</p>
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
                        {/* Regenerate link button - only shown for GROUPS_AND_LINK */}
                        {wishlist.visibility === 'GROUPS_AND_LINK' && (
                          <div className="mt-3 pt-3 border-t border-base-300">
                            <button
                              onClick={() => {
                                regenerateShareLink.mutate(
                                  { wishlistId },
                                  {
                                    onSuccess: () => {
                                      utils.wishlist.getById.invalidate({ id: wishlistId });
                                      notifications.success('Share link regenerated. Old links will no longer work.');
                                    },
                                    onError: (error) => {
                                      notifications.error(error.message);
                                    },
                                  }
                                );
                              }}
                              disabled={regenerateShareLink.isPending}
                              className="btn btn-sm btn-ghost w-full gap-2 text-warning"
                            >
                              {regenerateShareLink.isPending ? (
                                <span className="loading loading-spinner loading-xs" />
                              ) : (
                                <RefreshCw className="h-3.5 w-3.5" />
                              )}
                              Regenerate link
                            </button>
                            <p className="text-xs text-base-content/50 mt-1 text-center">
                              This will invalidate all previous shared links
                            </p>
                          </div>
                        )}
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
          })()}

          <div className="relative flex items-start gap-4 sm:gap-5">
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
                  {(() => {
                    const titleText = wishlist.event
                      ? `${getPossessive(wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email || 'User')} List`
                      : wishlist.type === 'BIRTHDAY'
                        ? isOwnWishlist ? 'My Birthday' : `${getPossessive(wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || 'User')} Birthday`
                        : wishlist.name;
                    const words = titleText.split(' ');
                    const lastWord = words.pop();
                    return (
                      <>
                        {words.length > 0 && words.join(' ') + ' '}
                        <span className="whitespace-nowrap">{lastWord}{pageTitle && (
                          <PagePinButton
                            path={`/wishlists/${wishlist.id}`}
                            title={pageTitle}
                            className="ml-1 align-[0.125em]"
                          />
                        )}</span>
                      </>
                    );
                  })()}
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
              </div>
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

              if (!targetDate) return null;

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
                <div className="hidden sm:block shrink-0 rounded-xl bg-primary/5 border border-primary/15 px-4 py-3 text-center min-w-16">
                  <div className="text-3xl font-black leading-none text-primary">
                    {day}
                  </div>
                  <div className="text-xs font-semibold text-primary/60 leading-tight mt-0.5">
                    {month}{!isCurrentYear && ` '${year}`}
                  </div>
                  {turningAge !== null && (
                    <div className="text-xs font-bold text-accent mt-1.5 pt-1.5 border-t border-primary/15">
                      Turning {turningAge}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Description */}
          {wishlist.description && (
            <p className="mt-3 text-base text-base-content/80 leading-relaxed">{wishlist.description}</p>
          )}

          {/* Info Cards - Side by Side */}
          <div className="mt-4 flex flex-col sm:flex-row gap-3">
            {/* Gift Preferences - Takes 3/4 width (hidden when allowOfflistIdeas is off) */}
            {wishlist.settings?.allowOfflistIdeas !== false && (isOwnWishlist || wishlist.ownerGiftPreferences) && (
              <div
                ref={giftPreferencesRef}
                className={`flex-1 sm:flex-[3] rounded-lg border border-accent/20 bg-accent/5 px-3 py-2.5 transition-transform ${shakeGiftPreferences ? 'animate-shake' : ''}`}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <Lightbulb className="h-4 w-4 text-accent shrink-0" />
                    <span className="text-xs font-semibold text-accent uppercase tracking-wide">Gift Ideas</span>
                  </div>
                  {isOwnWishlist && (
                    <Link href="/account#gift-preferences" className="text-xs text-accent hover:underline shrink-0">
                      Edit
                    </Link>
                  )}
                </div>
                <div className="pl-6">
                  {wishlist.ownerGiftPreferences ? (
                    <p className="text-sm text-base-content leading-relaxed line-clamp-3">
                      {wishlist.ownerGiftPreferences}
                    </p>
                  ) : (
                    <p className="text-sm text-base-content/60 italic">
                      No gift preferences set
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Shipping Address - Takes 1/3 width - shown when there are "ship to me" items */}
            {(isOwnWishlist || (wishlist.ownerShippingAddress && wishlist.hasDirectShipItems)) && (
              <div className="flex-1 sm:min-w-[33%] rounded-lg border border-base-300 bg-base-200/50 px-3 py-2.5">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-base-content/80 shrink-0" />
                    <span className="text-xs font-semibold text-base-content/80 uppercase tracking-wide">Shipping</span>
                  </div>
                  {isOwnWishlist ? (
                    <Link href="/account#shipping-address" className="text-xs text-primary hover:underline shrink-0">
                      Edit
                    </Link>
                  ) : wishlist.ownerShippingAddress?.street && (
                    <Tooltip label="Copy full address">
                      <button
                        type="button"
                        onClick={async () => {
                          const addr = wishlist.ownerShippingAddress;
                          if (!addr) return;
                          const lines = [
                            addr.street,
                            [addr.city, addr.state, addr.zipCode].filter(Boolean).join(', '),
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
                  )}
                </div>
                <div className="pl-6">
                  {wishlist.ownerShippingAddress && wishlist.ownerShippingAddress.street ? (
                    <div className="space-y-0.5">
                      <CopyableAddressLine
                        text={wishlist.ownerShippingAddress.street}
                        className="block text-sm text-base-content"
                      />
                      {(wishlist.ownerShippingAddress.city || wishlist.ownerShippingAddress.state || wishlist.ownerShippingAddress.zipCode) && (
                        <CopyableAddressLine
                          text={[
                            wishlist.ownerShippingAddress.city,
                            wishlist.ownerShippingAddress.state,
                            wishlist.ownerShippingAddress.zipCode
                          ].filter(Boolean).join(', ')}
                          className="block text-sm text-base-content"
                        />
                      )}
                      {wishlist.ownerShippingAddress.country && (
                        <CopyableAddressLine
                          text={wishlist.ownerShippingAddress.country}
                          className="block text-sm text-base-content"
                        />
                      )}
                      {wishlist.ownerShippingAddress.specialInstructions && (
                        <p className="text-xs text-base-content/70 italic mt-1">
                          {wishlist.ownerShippingAddress.specialInstructions}
                        </p>
                      )}
                    </div>
                  ) : isOwnWishlist ? (
                    <p className="text-sm text-base-content/60 italic">
                      No shipping address set
                    </p>
                  ) : null}
                </div>
              </div>
            )}
          </div>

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
        <div className="mb-6 space-y-3">
          {/* Title row */}
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold text-base-content">Items</h2>
            {canManageItems && (
              <Button onClick={() => setShowAddItemDialog(true)}>+ Add Item</Button>
            )}
          </div>

          {/* Controls row */}
          <div className="flex items-center gap-4 flex-wrap">
            <label className="flex items-center gap-2">
              <span className="text-sm text-base-content/60">Sort:</span>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'priority' | 'price-low' | 'price-high')}
                className="select select-sm select-bordered text-sm"
              >
                <option value="priority">Priority</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </label>
            {/* Hide claimed items toggle - hidden from owner and collaborators who don't see dibs */}
            {!isOwnWishlist && !isCollaborator && (
              <label className="flex items-center gap-2 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={hideClaimedItems}
                  onChange={(e) => setHideClaimedItems(e.target.checked)}
                  className="toggle toggle-sm toggle-primary"
                />
                <span className="text-sm text-base-content/70">
                  {hideClaimedItems ? 'Showing available' : 'Showing all'}
                </span>
              </label>
            )}
          </div>
        </div>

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
                            <div className="relative w-full h-40 bg-base-200">
                              <img
                                src={item.thumbnailUrl}
                                alt={item.name}
                                className="w-full h-full object-cover"
                              />
                            </div>
                          ) : null
                        }
                      >
                        <div>
                          {/* Main item row */}
                          <div
                            className={`flex gap-3 md:gap-4 ${!isOwnWishlist && item.url ? 'cursor-pointer' : ''}`}
                            onClick={handleCardClick}
                          >
                            {/* Item thumbnail - hidden on mobile, shown on md+ */}
                            <div className="hidden md:flex bg-base-200 relative h-24 w-24 shrink-0 items-center justify-center rounded">
                              {item.thumbnailUrl ? (
                                <img
                                  src={item.thumbnailUrl}
                                  alt={item.name}
                                  className="h-full w-full rounded object-cover"
                                />
                              ) : (
                                <span className="text-base-content/60 text-sm">No image</span>
                              )}
                            </div>

                            {/* Item details - middle section */}
                            <div className="flex-1 min-w-0">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <h3 className="text-base md:text-lg font-medium break-words line-clamp-2">
                                    {item.quantity > 1 && <span className="text-sm text-base-content/40 font-normal mr-2">×{item.quantity}</span>}
                                    {!isOwnWishlist && item.url ? (
                                      <span
                                        className="cursor-pointer"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          window.open(item.url, '_blank', 'noopener,noreferrer');
                                        }}
                                      >
                                        {item.name}
                                      </span>
                                    ) : (
                                      item.name
                                    )}
                                  </h3>
                                  {/* Badges - render helper */}
                                  {(() => {
                                    const colorHex = (item as { colorHex?: string }).colorHex;
                                    const hasValidHex = colorHex && /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(colorHex);

                                    const badges = (
                                      <>
                                        {item.price != null && (
                                          <Badge className="bg-success/15 text-success border-success/30 font-semibold text-xs shrink-0">
                                            ${Number(item.price).toFixed(2)}
                                          </Badge>
                                        )}
                                        {item.size && (
                                          <Tooltip label="Size">
                                            <Badge variant="outline" className="text-xs gap-1 shrink-0">
                                              <Ruler className="h-3 w-3" />
                                              {item.size}
                                            </Badge>
                                          </Tooltip>
                                        )}
                                        {item.color && (
                                          <Tooltip label="Color">
                                            {hasValidHex ? (
                                              <Badge
                                                className="text-xs font-medium gap-1 shrink-0"
                                                style={{
                                                  backgroundColor: colorHex,
                                                  color: getContrastColor(colorHex!),
                                                  borderColor: colorHex,
                                                }}
                                              >
                                                <Paintbrush className="h-3 w-3" />
                                                {item.color}
                                              </Badge>
                                            ) : (
                                              <Badge variant="outline" className="text-xs gap-1 shrink-0">
                                                <Paintbrush className="h-3 w-3" />
                                                {item.color}
                                              </Badge>
                                            )}
                                          </Tooltip>
                                        )}
                                        {item.shipDirectlyToOwner && (
                                          <ShippingAddressTooltip
                                            address={wishlist.ownerShippingAddress}
                                          >
                                            <Badge className="text-xs gap-1 bg-warning/15 text-warning border-warning/30 cursor-pointer shrink-0 whitespace-nowrap">
                                              <Package className="h-3 w-3" />
                                              Ship to me
                                            </Badge>
                                          </ShippingAddressTooltip>
                                        )}
                                      </>
                                    );

                                    const hasBadges = item.price != null || item.size || item.color || item.shipDirectlyToOwner;

                                    if (!hasBadges) return null;

                                    return (
                                      <>
                                        {/* Mobile: horizontal scroll with vignette and auto-pan */}
                                        <div className="mt-1 md:hidden">
                                          <AutoPanScroll>
                                            {badges}
                                          </AutoPanScroll>
                                        </div>

                                        {/* Desktop: flex-wrap */}
                                        <div className="mt-1 hidden md:flex flex-wrap items-center gap-2">
                                          {badges}
                                        </div>
                                      </>
                                    );
                                  })()}
                                </div>
                                {/* Actions menu for owner or collaborator */}
                                {canManageItems && (
                                  <Menu
                                    shadow="md"
                                    position="bottom-end"
                                  >
                                    <Menu.Target>
                                      <Button variant="ghost" size="icon" className="h-8 w-8 p-0" title="Item actions">
                                        <MoreVertical className="h-4 w-4" />
                                      </Button>
                                    </Menu.Target>
                                    <Menu.Dropdown className="min-w-[150px]">
                                      <Menu.Item onClick={() => handleOpenEditDialog(item)}>
                                        <div className="flex items-center gap-2">
                                          <Pencil className="h-4 w-4" />
                                          <span>Edit</span>
                                        </div>
                                      </Menu.Item>
                                      <Menu.Divider />
                                      <Menu.Item onClick={() => handleOpenDeleteDialog(item)} color="red">
                                        <div className="flex items-center gap-2">
                                          <Trash2 className="h-4 w-4" />
                                          <span>Delete</span>
                                        </div>
                                      </Menu.Item>
                                    </Menu.Dropdown>
                                  </Menu>
                                )}
                              </div>

                              {item.notes && (
                                <p className="text-base-content/60 mt-1 text-sm line-clamp-2 md:line-clamp-none">{item.notes}</p>
                              )}

                              {/* Bottom row: Reactions + See comments link */}
                              <div className="mt-2 flex items-center gap-3 flex-wrap">
                                {/* Reaction badges - compact */}
                                {isGroupContext && !isOwnWishlist && (
                                  <div className="flex items-center gap-1">
                                    {reactionSummaries?.[item.id] && reactionSummaries[item.id].total > 0 ? (
                                      /* When there are reactions, show badges that expand to picker on hover */
                                      <div className="group/react relative inline-flex items-center gap-1">
                                        {Object.entries(reactionSummaries[item.id].summary).map(([emoji, count]) => {
                                          const ReactionIcon = availableReactions.find(r => r.emoji === emoji)?.icon || ThumbsUp;
                                          const isUserReaction = reactionSummaries[item.id].userReaction?.emoji === emoji;
                                          return (
                                            <button
                                              key={emoji}
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                handleToggleReaction(item.id, emoji);
                                              }}
                                              disabled={toggleReaction.isPending}
                                              className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-xs transition-all group-hover/react:opacity-0 group-hover/react:scale-0 group-hover/react:pointer-events-none ${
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
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleToggleReaction(item.id, emoji);
                                                }}
                                                disabled={toggleReaction.isPending}
                                                className={`rounded-full p-1 transition-all hover:scale-110 ${
                                                  isSelected
                                                    ? 'bg-primary text-primary-content'
                                                    : 'text-base-content/70 hover:bg-base-300'
                                                }`}
                                                title={label}
                                              >
                                                <Icon className="h-3.5 w-3.5" />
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
                                          className="inline-flex items-center justify-center rounded-full bg-base-200 p-1 text-base-content/50 transition-all hover:bg-base-300 group-hover/react:opacity-0 group-hover/react:scale-0 group-hover/react:pointer-events-none"
                                        >
                                          <Smile className="h-3.5 w-3.5" />
                                        </button>
                                        <div className="absolute left-0 -top-1 flex items-center gap-0.5 rounded-full bg-base-200 p-0.5 opacity-0 scale-75 pointer-events-none transition-all duration-200 group-hover/react:opacity-100 group-hover/react:scale-100 group-hover/react:pointer-events-auto shadow-lg border border-base-300 z-10">
                                          {availableReactions.map(({ emoji, icon: Icon, label }) => {
                                            const isSelected = reactionSummaries?.[item.id]?.userReaction?.emoji === emoji;
                                            return (
                                              <button
                                                key={emoji}
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleToggleReaction(item.id, emoji);
                                                }}
                                                disabled={toggleReaction.isPending}
                                                className={`rounded-full p-1 transition-all hover:scale-110 ${
                                                  isSelected
                                                    ? 'bg-primary text-primary-content'
                                                    : 'text-base-content/70 hover:bg-base-300'
                                                }`}
                                                title={label}
                                              >
                                                <Icon className="h-3.5 w-3.5" />
                                              </button>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}

                                {/* See comments link */}
                                {isGroupContext && (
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
                                )}

                                {item.url && (
                                  <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="text-xs text-primary hover:underline"
                                  >
                                    View Product →
                                  </a>
                                )}
                              </div>
                            </div>

                            {/* Right section: Dibs button (prominent) - responsive size */}
                            {/* Hide dibs from owner AND collaborators (they manage items, not claim them) */}
                            {!isOwnWishlist && !isCollaborator && (
                              <div className="shrink-0 flex flex-col items-center">
                                {/* User is part of a group dib on this item */}
                                {isUserInGroupDib(item) ? (
                                  <button
                                    onClick={(e) => handleGroupDibButtonClick(item, e)}
                                    className="h-20 w-20 md:h-24 md:w-24 rounded bg-secondary/20 border-2 border-secondary flex flex-col items-center justify-center gap-0.5 md:gap-1 transition-all hover:bg-secondary/30 relative"
                                  >
                                    <Users className="h-5 w-5 md:h-6 md:w-6 text-secondary" />
                                    <span className="text-[10px] md:text-xs font-medium text-secondary">group dibbed!</span>
                                    <span className="text-[9px] md:text-[10px] text-base-content/60">
                                      {getGroupDibParticipantCount(item)}/{getGroupDibInitiator(item)?.targetParticipants || '?'}
                                    </span>
                                    {/* Settings icon */}
                                    <div
                                      data-group-dib-settings
                                      className="absolute top-1 right-1 p-1 rounded-full hover:bg-secondary/20 transition-colors"
                                    >
                                      <Settings className="h-3 w-3 md:h-3.5 md:w-3.5 text-secondary" />
                                    </div>
                                  </button>
                                ) : isItemDibbedByCurrentUser(item) ? (
                                  <button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleUndoDibsClick(item);
                                    }}
                                    disabled={undoDibs.isPending}
                                    className="h-20 w-20 md:h-24 md:w-24 rounded bg-success/20 border-2 border-success flex flex-col items-center justify-center gap-0.5 md:gap-1 transition-all hover:bg-success/30"
                                  >
                                    <Check className="h-6 w-6 md:h-8 md:w-8 text-success" />
                                    <span className="text-[10px] md:text-xs font-medium text-success">dibbed!</span>
                                  </button>
                                ) : hasGroupDib(item) ? (
                                  /* Item has an active group dib - show join button */
                                  <div className="h-20 w-20 md:h-24 md:w-24 flex flex-col gap-0.5 md:gap-1">
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleJoinGroupDib(item);
                                      }}
                                      className="flex-1 rounded bg-secondary flex flex-col items-center justify-center gap-0.5 transition-all hover:bg-secondary/90 hover:scale-105 group"
                                    >
                                      <Users className="h-5 w-5 md:h-6 md:w-6 text-secondary-content transition-transform group-hover:scale-110" />
                                      <span className="text-[10px] md:text-[11px] font-semibold text-secondary-content">join group</span>
                                    </button>
                                    {/* Progress indicator */}
                                    <div className="h-4 md:h-5 flex items-center justify-center text-[9px] md:text-[10px] text-base-content/60">
                                      {getGroupDibParticipantCount(item)}/{getGroupDibInitiator(item)?.targetParticipants || '?'} joined
                                    </div>
                                  </div>
                                ) : !isItemDibbed(item) ? (
                                  item.quantity === 1 && isGroupDibEligible(item) ? (
                                    /* Single quantity eligible item - show dib button + group dib row below */
                                    <div className="h-20 w-20 md:h-24 md:w-24 flex flex-col gap-0.5 md:gap-1">
                                      {/* Main dib button */}
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          const buttonRect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                                          handleDibButtonClick(item, buttonRect);
                                        }}
                                        disabled={callDibs.isPending}
                                        className="flex-1 rounded bg-primary flex flex-col items-center justify-center gap-0.5 transition-all hover:bg-primary/90 hover:scale-105 hover:rotate-2 group"
                                      >
                                        <Gift className="h-5 w-5 md:h-6 md:w-6 text-primary-content transition-transform group-hover:scale-110" />
                                        <span className="text-[10px] md:text-[11px] font-semibold text-primary-content">dib gift</span>
                                      </button>
                                      {/* Group dib row with help link */}
                                      <div className="flex flex-row gap-1 md:gap-1.5 h-6 md:h-7 items-center">
                                        <button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleStartGroupDib(item);
                                          }}
                                          className="flex-1 h-full rounded bg-secondary/80 flex items-center justify-center gap-0.5 md:gap-1 transition-all hover:bg-secondary"
                                        >
                                          <Users className="h-3 w-3 md:h-3.5 md:w-3.5 text-secondary-content" />
                                          <span className="text-[9px] md:text-[10px] font-medium text-secondary-content">group</span>
                                        </button>
                                        <Tooltip label="Group dibs let multiple people chip in together for expensive gifts!" position="left">
                                          <button
                                            onClick={(e) => e.stopPropagation()}
                                            className="flex h-3.5 w-3.5 md:h-4 md:w-4 items-center justify-center rounded-full bg-base-content/15 text-[9px] md:text-[10px] font-bold text-base-content hover:bg-base-content/25"
                                          >
                                            ?
                                          </button>
                                        </Tooltip>
                                      </div>
                                    </div>
                                  ) : (
                                    /* Multi-quantity or ineligible item - show regular dib button */
                                    <button
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        const buttonRect = (e.currentTarget as HTMLButtonElement).getBoundingClientRect();
                                        handleDibButtonClick(item, buttonRect);
                                      }}
                                      disabled={callDibs.isPending}
                                      className="h-20 w-20 md:h-24 md:w-24 rounded bg-primary flex flex-col items-center justify-center gap-0.5 md:gap-1 transition-all hover:bg-primary/90 hover:scale-105 hover:rotate-2 group"
                                    >
                                      <Gift className="h-6 w-6 md:h-8 md:w-8 text-primary-content transition-transform group-hover:scale-110" />
                                      <span className="text-[10px] md:text-xs font-semibold text-primary-content">dib gift</span>
                                    </button>
                                  )
                                ) : (
                                  <div className="h-20 w-20 md:h-24 md:w-24 rounded bg-base-200 flex flex-col items-center justify-center gap-0.5 md:gap-1">
                                    <Check className="h-6 w-6 md:h-8 md:w-8 text-base-content/40" />
                                    <span className="text-[10px] md:text-xs text-base-content/50">dibbed</span>
                                  </div>
                                )}
                                {/* Claimed count indicator */}
                                {(() => {
                                  const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
                                  const claimedQuantity = dibsArray.reduce((sum: number, dib: { quantity?: number }) => sum + (dib.quantity || 1), 0);
                                  if (claimedQuantity > 0 && item.quantity > 1) {
                                    return (
                                      <span className="mt-1 text-[10px] md:text-xs text-base-content/50">
                                        {claimedQuantity}/{item.quantity}
                                      </span>
                                    );
                                  }
                                  return null;
                                })()}
                              </div>
                            )}
                          </div>

                          {/* Expandable inline comments section */}
                          {isGroupContext && expandedComments[item.id] && (
                            <div className="mt-3 rounded-lg bg-base-100 p-3 border border-base-300">
                              {/* Comments list */}
                              <div className="space-y-2 mb-3">
                                {(() => {
                                  // Get comments from cache or current query data
                                  const itemComments = inlineCommentsCache[item.id] ||
                                    (currentExpandedItemId === item.id ? inlineCommentsData?.comments : null) || [];

                                  if (itemComments.length > 0) {
                                    const displayLimit = commentsDisplayLimit[item.id] || COMMENTS_PER_PAGE;
                                    const visibleComments = itemComments.slice(0, displayLimit);
                                    const remainingCount = itemComments.length - displayLimit;

                                    return (
                                      <>
                                        {visibleComments.map((comment) => (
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
                                                          // Update cache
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
                                                      {/* Reply button - not shown to owner viewing their own wishlist */}
                                                      {!isOwnWishlistCheck && (
                                                        <>
                                                          <button
                                                            onClick={(e) => {
                                                              e.stopPropagation();
                                                              // Set reply state with visibility info
                                                              const isVisibleComment = comment.visibleToOwner || comment.isFromOwner;
                                                              setInlineReplyingTo((prev) => ({
                                                                ...prev,
                                                                [item.id]: {
                                                                  commentId: comment.id,
                                                                  userName: comment.userEffectiveDisplayName,
                                                                  isVisible: isVisibleComment,
                                                                },
                                                              }));
                                                              // Auto-force public if replying to visible comment
                                                              if (isVisibleComment) {
                                                                setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: true }));
                                                              }
                                                            }}
                                                            className="text-xs text-primary hover:underline"
                                                          >
                                                            Reply
                                                          </button>
                                                          {comment.isOwnComment && <span className="text-base-content/30">·</span>}
                                                        </>
                                                      )}
                                                      {/* Edit/Delete actions - only for own comments */}
                                                      {comment.isOwnComment && (
                                                        <>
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
                                                                  // Update cache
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
                                                      {comment.replies.map((reply: typeof comment & { replyToDisplayName?: string | null }) => (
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
                                                              {/* Reply/Edit/Delete actions for replies */}
                                                              <div className="opacity-0 group-hover/reply:opacity-100 transition-opacity flex gap-1">
                                                                {/* Reply button - not shown to owner viewing their own wishlist */}
                                                                {!isOwnWishlistCheck && (
                                                                  <>
                                                                    <button
                                                                      onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        // Set reply state - replying to this reply (will be flattened by backend)
                                                                        const isVisibleComment = reply.visibleToOwner;
                                                                        setInlineReplyingTo((prev) => ({
                                                                          ...prev,
                                                                          [item.id]: {
                                                                            commentId: reply.id,
                                                                            userName: reply.userEffectiveDisplayName,
                                                                            isVisible: isVisibleComment,
                                                                          },
                                                                        }));
                                                                        // Auto-force public if replying to visible comment
                                                                        if (isVisibleComment) {
                                                                          setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: true }));
                                                                        }
                                                                      }}
                                                                      className="text-[10px] text-primary hover:underline"
                                                                    >
                                                                      Reply
                                                                    </button>
                                                                    {reply.isOwnComment && <span className="text-base-content/30">·</span>}
                                                                  </>
                                                                )}
                                                                {/* Edit/Delete for own replies */}
                                                                {reply.isOwnComment && (
                                                                  <>
                                                                    <button
                                                                      onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        setEditingCommentId(reply.id);
                                                                        setEditCommentText(reply.content);
                                                                      }}
                                                                      className="text-[10px] text-primary hover:underline"
                                                                    >
                                                                      Edit
                                                                    </button>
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
                                                  {/* Inline reply input - shows under the comment being replied to */}
                                                  {inlineReplyingTo[item.id]?.commentId === comment.id && (
                                                    <div className="mt-2 ml-4 pl-2 border-l-2 border-primary/50">
                                                      <div className="flex items-center gap-1 text-xs text-base-content/60 mb-1">
                                                        <Reply className="h-2.5 w-2.5" />
                                                        <span>Replying to <strong>{inlineReplyingTo[item.id]?.userName}</strong></span>
                                                        {inlineReplyingTo[item.id]?.isVisible && (
                                                          <span className="text-success">(public)</span>
                                                        )}
                                                        <button
                                                          onClick={() => {
                                                            setInlineReplyingTo((prev) => ({ ...prev, [item.id]: null }));
                                                            setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: false }));
                                                          }}
                                                          className="ml-auto text-base-content/50 hover:text-error text-xs"
                                                        >
                                                          ✕
                                                        </button>
                                                      </div>
                                                      <div className="flex gap-2 items-start">
                                                        <Avatar
                                                          src={session?.user?.image}
                                                          alt={session?.user?.name || 'You'}
                                                          fallback={session?.user?.name?.charAt(0).toUpperCase() || 'Y'}
                                                          size="sm"
                                                          className="shrink-0 w-5! h-5! mt-1"
                                                        />
                                                        <div className="flex-1">
                                                          <textarea
                                                            value={inlineCommentInputs[item.id] || ''}
                                                            onChange={(e) => {
                                                              setInlineCommentInputs((prev) => ({ ...prev, [item.id]: e.target.value }));
                                                              e.target.style.height = 'auto';
                                                              e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                                                            }}
                                                            onKeyDown={handleCommentEnter(
                                                              () => handleInlineExpandedCommentSubmit(item.id),
                                                              () => {
                                                                setInlineReplyingTo((prev) => ({ ...prev, [item.id]: null }));
                                                                setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: false }));
                                                              }
                                                            )}
                                                            placeholder={`Reply to ${inlineReplyingTo[item.id]?.userName}...`}
                                                            className="w-full resize-none rounded-lg border border-base-300 bg-base-100 px-2 py-1.5 text-xs focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                                                            rows={1}
                                                            style={{ minHeight: '32px' }}
                                                            autoFocus
                                                          />
                                                          <div className="mt-1 flex items-center justify-end gap-2">
                                                            {/* Secret/Public toggle - disabled when replying to visible comment */}
                                                            {!isOwnWishlistCheck && !inlineReplyingTo[item.id]?.isVisible && (
                                                              <div className="flex items-center gap-1 rounded-full bg-base-300 p-0.5">
                                                                <button
                                                                  type="button"
                                                                  onClick={() => setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: false }))}
                                                                  className={`flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] transition-all ${
                                                                    !inlineShareWithOwner[item.id]
                                                                      ? 'bg-base-100 text-base-content shadow-sm'
                                                                      : 'text-base-content/50'
                                                                  }`}
                                                                >
                                                                  <EyeOff className="h-2 w-2" />
                                                                  <span>Secret</span>
                                                                </button>
                                                                <button
                                                                  type="button"
                                                                  onClick={() => setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: true }))}
                                                                  className={`flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[9px] transition-all ${
                                                                    inlineShareWithOwner[item.id]
                                                                      ? 'bg-success/20 text-success shadow-sm'
                                                                      : 'text-base-content/50'
                                                                  }`}
                                                                >
                                                                  <Eye className="h-2 w-2" />
                                                                  <span>Public</span>
                                                                </button>
                                                              </div>
                                                            )}
                                                            <Button
                                                              size="sm"
                                                              onClick={() => handleInlineExpandedCommentSubmit(item.id)}
                                                              disabled={!inlineCommentInputs[item.id]?.trim() || createComment.isPending}
                                                              className="h-6 px-2 text-[10px]"
                                                            >
                                                              <Send className="h-2.5 w-2.5" />
                                                            </Button>
                                                          </div>
                                                        </div>
                                                      </div>
                                                    </div>
                                                  )}
                                                </>
                                              )}
                                            </div>
                                          </div>
                                        ))}
                                        {/* See more link */}
                                        {remainingCount > 0 && (
                                          <button
                                            onClick={() => handleLoadMoreComments(item.id)}
                                            className="text-xs text-primary hover:underline ml-8"
                                          >
                                            See {remainingCount} more comment{remainingCount !== 1 ? 's' : ''}...
                                          </button>
                                        )}
                                      </>
                                    );
                                  }
                                  return <p className="text-sm text-base-content/50 text-center py-2">No comments yet. Be the first!</p>;
                                })()}
                              </div>

                              {/* Comment input - auto-growing textarea (only shown when NOT replying) */}
                              {!inlineReplyingTo[item.id] && (
                              <div
                                id={`comment-input-${item.id}`}
                                className={`flex gap-2 items-start transition-all ${
                                  shakeCommentInput === item.id
                                    ? 'animate-shake ring-2 ring-error rounded-lg p-1'
                                    : ''
                                }`}
                              >
                                <Avatar
                                  src={session?.user?.image}
                                  alt={session?.user?.name || 'You'}
                                  fallback={session?.user?.name?.charAt(0).toUpperCase() || 'Y'}
                                  size="sm"
                                  className="shrink-0 w-6! h-6! mt-1"
                                />
                                <div className="flex-1">
                                  <textarea
                                    value={inlineCommentInputs[item.id] || ''}
                                    onChange={(e) => {
                                      setInlineCommentInputs((prev) => ({ ...prev, [item.id]: e.target.value }));
                                      // Auto-grow
                                      e.target.style.height = 'auto';
                                      e.target.style.height = Math.min(e.target.scrollHeight, 120) + 'px';
                                    }}
                                    onKeyDown={handleCommentEnter(
                                      () => handleInlineExpandedCommentSubmit(item.id),
                                      inlineReplyingTo[item.id] ? () => {
                                        setInlineReplyingTo((prev) => ({ ...prev, [item.id]: null }));
                                        setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: false }));
                                      } : undefined
                                    )}
                                    placeholder={inlineReplyingTo[item.id] ? `Reply to ${inlineReplyingTo[item.id]?.userName}...` : "Write a comment..."}
                                    className="w-full resize-none rounded-lg border border-base-300 bg-base-100 px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
                                    rows={1}
                                    style={{ minHeight: '36px' }}
                                  />
                                  <div className="mt-1 flex items-center justify-end gap-2">
                                    {/* Secret/Public toggle */}
                                    {!isOwnWishlistCheck && (
                                      <div className={`flex items-center gap-1 rounded-full bg-base-300 p-0.5 ${inlineReplyingTo[item.id]?.isVisible ? 'opacity-50' : ''}`}>
                                        <button
                                          type="button"
                                          onClick={() => !inlineReplyingTo[item.id]?.isVisible && setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: false }))}
                                          disabled={inlineReplyingTo[item.id]?.isVisible}
                                          className={`flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] transition-all ${
                                            !inlineShareWithOwner[item.id]
                                              ? 'bg-base-100 text-base-content shadow-sm'
                                              : 'text-base-content/50'
                                          }`}
                                        >
                                          <EyeOff className="h-2.5 w-2.5" />
                                          <span>Secret</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setInlineShareWithOwner((prev) => ({ ...prev, [item.id]: true }))}
                                          className={`flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[10px] transition-all ${
                                            inlineShareWithOwner[item.id]
                                              ? 'bg-success/20 text-success shadow-sm'
                                              : 'text-base-content/50'
                                          }`}
                                        >
                                          <Eye className="h-2.5 w-2.5" />
                                          <span>Public</span>
                                        </button>
                                      </div>
                                    )}
                                    <Button
                                      size="sm"
                                      onClick={() => handleInlineExpandedCommentSubmit(item.id)}
                                      disabled={!inlineCommentInputs[item.id]?.trim() || createComment.isPending}
                                      className="h-7 px-2 text-xs"
                                    >
                                      <Send className="h-3 w-3" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                              )}
                            </div>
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
                      if you&apos;re thinking of going off-list.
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
                      if you&apos;re thinking of going off-list.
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

        {/* Linked List Section */}
        {linkedListData && (
          <LinkedListSection
            parentWishlistId={wishlistId}
            linkedListData={linkedListData}
            sortBy={sortBy}
            hideClaimedItems={hideClaimedItems}
            onUnlink={() => {
              utils.wishlistLink.getAvailableToLink.invalidate({ wishlistId });
            }}
            onCallDibs={handleLinkedItemDib}
            onUndoDibs={handleLinkedItemUndoDib}
            onStartGroupDib={(item) => {
              setSelectedGroupDibItem(item as WishlistItem);
              setShowStartGroupDibDialog(true);
            }}
            onJoinGroupDib={(item) => {
              setSelectedGroupDibItem(item as WishlistItem);
              setShowJoinGroupDibDialog(true);
            }}
            onGroupDibSettings={(item) => {
              setSelectedGroupDibItem(item as WishlistItem);
              setShowGroupDibSettingsDialog(true);
            }}
            onLeaveGroupDib={(item) => {
              setSelectedGroupDibItem(item as WishlistItem);
              setShowLeaveGroupDibDialog(true);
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
            <Text size="sm" variant="muted">
              Add an item to your wishlist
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
                <Button onClick={handleAddItem} disabled={!newItem.name.trim()}>
                  Add Item
                </Button>
              </Group>
            </div>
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
            <div className="flex-1 space-y-3 overflow-y-auto pb-4">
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

            <div className="max-h-96 space-y-4 overflow-y-auto">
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
                          onClick={() =>
                            selectedItemForViewReactions && handleRemoveReaction(reaction.id, selectedItemForViewReactions)
                          }
                          disabled={removeReaction.isPending}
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

        {/* Reveal Dibbers Confirmation Modal - higher z-index to appear above Edit Item Dialog */}
        <Modal
          opened={showRevealConfirmModal}
          onClose={() => setShowRevealConfirmModal(false)}
          title="Reveal who dibbed this item?"
          size="sm"
          zIndex={1000}
        >
          <Stack gap="md">
            <div className="flex items-start gap-3 p-3 bg-warning/10 border border-warning/30 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-warning">They will be notified</p>
                <p className="text-sm text-base-content/70 mt-1">
                  The person(s) who dibbed this item will receive a notification that you viewed their identity.
                </p>
              </div>
            </div>
            <Group justify="end" className="mt-2">
              <Button variant="outline" onClick={() => setShowRevealConfirmModal(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleRevealDibbers}
                disabled={revealDibbers.isPending}
                className="btn-warning"
              >
                {revealDibbers.isPending ? 'Revealing...' : 'Yes, reveal'}
              </Button>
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

            {/* Form container with overlay for dibbed items */}
            <div className="relative">
              {/* Warning overlay - shown when user makes sensitive changes to a dibbed item (but not if they're the only one who dibbed it) */}
              {editingItem && isItemDibbed(editingItem) && !isItemOnlyDibbedByCurrentUser(editingItem) && hasSensitiveChanges && !dibAcknowledged && (
                <div className="absolute inset-0 z-10 flex items-center justify-center rounded-lg bg-base-100/80 backdrop-blur-sm">
                  <div className="rounded-lg border border-warning/30 bg-warning/10 p-4 mx-4 max-w-md shadow-lg">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
                      <div className="flex-1 space-y-3">
                        <div>
                          <p className="font-medium text-warning">This item has active dibs</p>
                          <p className="text-sm text-base-content/70 mt-1">
                            Contact the person(s) who dibbed this item to confirm they haven&apos;t already made a purchase before making changes.
                          </p>
                        </div>

                        {/* Blurred/Revealed dibber list */}
                        <div className="bg-base-200/50 rounded-lg p-3">
                          <p className="text-xs font-medium text-base-content/60 mb-2">Dibbed by:</p>
                          {!dibbersRevealed ? (
                            <>
                              <div className="flex items-center gap-2 blur-sm select-none pointer-events-none">
                                <div className="h-8 w-8 rounded-full bg-base-300" />
                                <span className="text-sm">Hidden Member Name</span>
                              </div>
                              <button
                                onClick={() => setShowRevealConfirmModal(true)}
                                className="btn btn-sm btn-outline btn-warning mt-3 gap-2"
                              >
                                <Eye className="h-4 w-4" />
                                Reveal who dibbed
                              </button>
                            </>
                          ) : (
                            <div className="space-y-2">
                              {revealedDibbers.map((dibber) => (
                                <div key={dibber.id} className="flex items-center gap-2">
                                  <Avatar
                                    src={dibber.avatarUrl}
                                    fallback={dibber.displayName.charAt(0).toUpperCase()}
                                    size="sm"
                                  />
                                  <span className="text-sm font-medium">{dibber.displayName}</span>
                                  {dibber.quantity > 1 && (
                                    <Badge size="sm" className="badge-ghost">×{dibber.quantity}</Badge>
                                  )}
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Acknowledgment checkbox - only show after reveal */}
                        {dibbersRevealed && (
                          <label className="flex items-start gap-3 cursor-pointer mt-2">
                            <input
                              type="checkbox"
                              checked={dibAcknowledged}
                              onChange={(e) => setDibAcknowledged(e.target.checked)}
                              className="checkbox checkbox-sm checkbox-warning mt-0.5"
                            />
                            <span className="text-sm">
                              I have contacted the dibber(s) and confirmed it&apos;s okay to edit this item
                            </span>
                          </label>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div
                className={`space-y-3 ${editingItem && isItemDibbed(editingItem) && !isItemOnlyDibbedByCurrentUser(editingItem) && hasSensitiveChanges && !dibAcknowledged ? 'blur-sm pointer-events-none select-none' : ''}`}
              >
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
                      onError={(e) => {
                        e.currentTarget.src = '';
                        e.currentTarget.style.display = 'none';
                      }}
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
              <Button
                onClick={handleEditItem}
                disabled={
                  !editItemData.name.trim() ||
                  updateItem.isPending ||
                  !!(editingItem && isItemDibbed(editingItem) && !isItemOnlyDibbedByCurrentUser(editingItem) && hasSensitiveChanges && !dibAcknowledged)
                }
              >
                Save Changes
              </Button>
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
                  onClick={() => setSelectedDibQuantity(Math.min(getAvailableQuantity(quantitySelectorItem), selectedDibQuantity + 1))}
                  disabled={selectedDibQuantity >= getAvailableQuantity(quantitySelectorItem)}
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
                  onClick={() => handleCallDibs(quantitySelectorItem.id, selectedDibQuantity, confettiButtonRect)}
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

              {/* Off-list toggle */}
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <p className="font-medium">Accept off-list gifts</p>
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
                    });
                  }}
                />
              </div>

              {/* Collaborators section - only for CUSTOM type wishlists owned by the user, and not event wishlists */}
              {isOwnWishlist && wishlist?.type === 'CUSTOM' && !wishlist?.event && (
                <div className="border-t border-base-300 pt-6 mt-2">
                  <div className="flex items-center gap-2 mb-4">
                    <Users className="h-5 w-5 text-secondary" />
                    <p className="font-medium">Collaborators</p>
                    <Badge className="badge-sm bg-secondary/20 text-secondary border-0">
                      {wishlist.collaborators?.length ?? 0}/10
                    </Badge>
                  </div>
                  <p className="text-sm text-base-content/60 mb-4">
                    Invite others to add and edit items on this list. Collaborators can add, edit, delete, and reorder items.
                  </p>

                  {/* Current collaborators */}
                  {wishlist.collaborators && wishlist.collaborators.length > 0 && (
                    <div className="space-y-2 mb-4">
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
                  )}

                  {/* Invite new collaborator */}
                  {(wishlist.collaborators?.length ?? 0) < 10 && (
                    <div className="flex gap-2">
                      <Input
                        type="email"
                        placeholder="Enter email address"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        className="flex-1"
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
                  )}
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
                  <Users className="h-8 w-8 mx-auto mb-2 opacity-40" />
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
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && inviteEmail.trim()) {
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

        {/* Delete Reveal Dibbers Confirmation Modal - higher z-index to appear above Delete Dialog */}
        <Modal
          opened={showDeleteRevealConfirmModal}
          onClose={() => setShowDeleteRevealConfirmModal(false)}
          title="Reveal who dibbed this item?"
          size="sm"
          zIndex={1000}
        >
          <Stack gap="md">
            <div className="flex items-start gap-3 p-3 bg-warning/10 border border-warning/30 rounded-lg">
              <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-medium text-warning">They will be notified</p>
                <p className="text-sm text-base-content/70 mt-1">
                  The person(s) who dibbed this item will receive a notification that you viewed their identity.
                </p>
              </div>
            </div>
            <Group justify="end" className="mt-2">
              <Button variant="outline" onClick={() => setShowDeleteRevealConfirmModal(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleRevealDeleteDibbers}
                disabled={revealDibbers.isPending}
                className="btn-warning"
              >
                {revealDibbers.isPending ? 'Revealing...' : 'Yes, reveal'}
              </Button>
            </Group>
          </Stack>
        </Modal>

        {/* Delete Confirmation Dialog */}
        <Modal
          opened={showDeleteDialog}
          onClose={() => setShowDeleteDialog(false)}
          title="Delete Item"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Are you sure you want to delete this item?
            </Text>

            <div className="py-4">
              <p className="text-sm">
                You are about to delete <strong>{itemToDelete?.name}</strong>. This action cannot be
                undone.
              </p>

              {/* Show purchased error - blocks deletion entirely */}
              {Array.isArray(itemToDelete?.dibs) && itemToDelete.dibs.length > 0 && itemToDeleteHasPurchasedDib && (
                <div className="mt-4 rounded-lg border border-error/30 bg-error/10 p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-error flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-error">Cannot delete this item</p>
                      <p className="text-sm text-base-content/70 mt-1">
                        This item has been dibbed by someone. Please confirm you have contacted them before deleting.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Show acknowledgment flow for dibbed but not purchased items */}
              {Array.isArray(itemToDelete?.dibs) && itemToDelete.dibs.length > 0 && !itemToDeleteHasPurchasedDib && !deleteAcknowledged && (
                <div className="mt-4 rounded-lg border border-warning/30 bg-warning/10 p-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-warning flex-shrink-0 mt-0.5" />
                    <div className="flex-1 space-y-3">
                      <div>
                        <p className="font-medium text-warning">This item has active dibs</p>
                        <p className="text-sm text-base-content/70 mt-1">
                          Contact the person(s) who dibbed this item to confirm they haven&apos;t already made a purchase before deleting.
                        </p>
                      </div>

                      {/* Blurred/Revealed dibber list */}
                      <div className="bg-base-200/50 rounded-lg p-3">
                        <p className="text-xs font-medium text-base-content/60 mb-2">Dibbed by:</p>
                        {!deleteDibbersRevealed ? (
                          <>
                            <div className="flex items-center gap-2 blur-sm select-none pointer-events-none">
                              <div className="h-8 w-8 rounded-full bg-base-300" />
                              <span className="text-sm">Hidden Member Name</span>
                            </div>
                            <button
                              onClick={() => setShowDeleteRevealConfirmModal(true)}
                              className="btn btn-sm btn-outline btn-warning mt-3 gap-2"
                            >
                              <Eye className="h-4 w-4" />
                              Reveal who dibbed
                            </button>
                          </>
                        ) : (
                          <div className="space-y-2">
                            {revealedDeleteDibbers.map((dibber) => (
                              <div key={dibber.id} className="flex items-center gap-2">
                                <Avatar
                                  src={dibber.avatarUrl}
                                  fallback={dibber.displayName.charAt(0).toUpperCase()}
                                  size="sm"
                                />
                                <span className="text-sm font-medium">{dibber.displayName}</span>
                                {dibber.quantity > 1 && (
                                  <Badge size="sm" className="badge-ghost">×{dibber.quantity}</Badge>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Acknowledgment checkbox - only show after reveal */}
                      {deleteDibbersRevealed && (
                        <label className="flex items-start gap-3 cursor-pointer mt-2">
                          <input
                            type="checkbox"
                            checked={deleteAcknowledged}
                            onChange={(e) => setDeleteAcknowledged(e.target.checked)}
                            className="checkbox checkbox-sm checkbox-warning mt-0.5"
                          />
                          <span className="text-sm">
                            I have contacted the dibber(s) and confirmed it&apos;s okay to delete this item
                          </span>
                        </label>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteItem}
                disabled={
                  deleteItem.isPending ||
                  itemToDeleteHasPurchasedDib ||
                  (Array.isArray(itemToDelete?.dibs) && itemToDelete.dibs.length > 0 && !itemToDeleteHasPurchasedDib && !deleteAcknowledged)
                }
              >
                Delete Item
              </Button>
            </Group>
          </Stack>
        </Modal>

        {/* Group Dib Dialogs */}
        <StartGroupDibDialog
          isOpen={showStartGroupDibDialog}
          onClose={() => {
            setShowStartGroupDibDialog(false);
            setSelectedGroupDibItem(null);
          }}
          itemId={selectedGroupDibItem?.id || ''}
          itemName={selectedGroupDibItem?.name || ''}
          itemPrice={selectedGroupDibItem?.price ?? null}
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
                  participants: groupDibDetails.participants.map((p) => ({
                    userId: p.userId,
                    displayName: p.displayName,
                    avatarUrl: p.avatarUrl ?? null,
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
          onSuccess={() => {
            handleGroupDibSuccess();
            refetchGroupDibDetails();
          }}
        />

        {/* Link Wishlist Modal */}
        <LinkWishlistModal
          opened={showLinkWishlistModal}
          onClose={() => setShowLinkWishlistModal(false)}
          parentWishlistId={wishlistId}
        />

        {/* Undo Dib Confirmation Dialog */}
        {showUndoDibConfirm && pendingUndoDibItem && (
          <div className="modal modal-open">
            <div className="modal-box max-w-sm">
              <h3 className="font-bold text-lg">Remove Dibs?</h3>
              <p className="py-4 text-base-content/80">
                Are you sure you want to remove your dibs on <strong>{pendingUndoDibItem.name}</strong>?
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
                  className="btn btn-warning"
                >
                  {undoDibs.isPending ? (
                    <span className="loading loading-spinner loading-sm"></span>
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
        )}
      </div>

      {/* Confetti celebration effect for dibs */}
      {showConfetti && (() => {
        // Use event's confetti style if set, otherwise default to rainbow for owner-based lists (like birthday)
        const eventConfettiStyle = (wishlist?.event as any)?.confettiStyle;
        const isOwnerBasedList = wishlist?.type === 'BIRTHDAY';
        const style = (eventConfettiStyle && eventConfettiStyle !== 'none')
          ? eventConfettiStyle as 'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves'
          : isOwnerBasedList
            ? 'confetti-multi' as const  // Default rainbow confetti for birthday lists
            : null;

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
    </AppLayout>
  );
}
