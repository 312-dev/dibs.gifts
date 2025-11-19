'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { SpendOMeter } from '@/shared/components/SpendOMeter';
import { PriorityRegion } from '@/shared/components/PriorityRegion';
import { DraggableItemCard } from '@/shared/components/DraggableItemCard';
import {
  Card,
  CardContent,
  Button,
  Input,
  Textarea,
  Label,
  Badge,
  Checkbox,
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
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useParams } from 'next/navigation';
import { useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import {
  MoreVertical,
  Pencil,
  Trash2,
  RefreshCw,
  X,
  Image as ImageIcon,
  Package,
  ThumbsUp,
  Heart,
  PartyPopper,
  MessageCircleQuestion,
  ArrowUpDown,
  Eye,
  EyeOff,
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

// Type for comment data returned from API
type CommentData = {
  id: string;
  content: string;
  createdAt: Date | string;
  user: {
    displayName: string | null;
    email: string;
  };
};

// Type for reaction data returned from API
type ReactionData = {
  id: string;
  emoji: string;
  createdAt: Date | string;
  user: {
    displayName: string | null;
    email: string;
  };
};

export default function WishlistDetailPage() {
  const params = useParams();
  const wishlistId = params.id as string;

  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const utils = trpc.useUtils();
  const { data: wishlist, isLoading: wishlistLoading } = trpc.wishlist.getById.useQuery({
    id: wishlistId,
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
  const createItem = trpc.item.create.useMutation();
  const updateItem = trpc.item.update.useMutation();
  const deleteItem = trpc.item.delete.useMutation();
  const callDibs = trpc.dib.callDibs.useMutation();
  const undoDibs = trpc.dib.undoDibs.useMutation();
  const createComment = trpc.comment.create.useMutation();
  const addReaction = trpc.reaction.add.useMutation();
  const removeReaction = trpc.reaction.remove.useMutation();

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
  });
  const [isFetchingEditMetadata, setIsFetchingEditMetadata] = useState(false);
  const [isDraggingEditItem, setIsDraggingEditItem] = useState(false);

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<WishlistItem | null>(null);

  const [showCommentDialog, setShowCommentDialog] = useState(false);
  const [selectedItemForComment, setSelectedItemForComment] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [selectedItemForViewComments, setSelectedItemForViewComments] = useState<string | null>(
    null
  );

  const [showReactionPicker, setShowReactionPicker] = useState<string | null>(null);
  const [selectedItemForViewReactions, setSelectedItemForViewReactions] = useState<string | null>(
    null
  );

  const [sortBy, setSortBy] = useState<'priority' | 'price-low' | 'price-high'>('priority');
  const [hideClaimedItems, setHideClaimedItems] = useState(false);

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
  const { data: comments } = trpc.comment.listByItem.useQuery(
    {
      itemId: selectedItemForViewComments || '',
      groupId: groupId || '',
    },
    {
      enabled: !!selectedItemForViewComments && !!groupId,
    }
  );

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

  // Helper functions for dibs (defined before early returns to avoid hook ordering issues)
  const getItemDib = useCallback((item: WishlistItem) => {
    return item.dibs && Array.isArray(item.dibs) && item.dibs.length > 0 ? item.dibs[0] : null;
  }, []);

  const isItemDibbed = useCallback((item: WishlistItem) => {
    return getItemDib(item) !== null;
  }, [getItemDib]);

  const isItemDibbedByCurrentUser = (item: WishlistItem) => {
    const dib = getItemDib(item);
    return dib && dib.user && dib.user.email === session?.user?.email;
  };

  // Group items by priority (for drag-and-drop regions)
  // IMPORTANT: These useMemo hooks must be called before any early returns to satisfy React's Rules of Hooks
  const baseItemsByPriority = useMemo(() => {
    // Sort and filter items
    const filteredItems = items
      ? items.filter((item) => {
          // Filter out claimed items if hideClaimedItems is true
          if (hideClaimedItems && isItemDibbed(item)) {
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
  }, [items, hideClaimedItems, sortBy, isItemDibbed]);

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
      notifications.show({ title: 'Error', message: 'Please enter a URL first', color: 'error' });
      return;
    }

    setIsFetchingMetadata(true);
    try {
      const result = await utils.item.fetchMetadata.fetch({ url: newItem.url });
      if (result.success && result.data) {
        const updates: Partial<typeof newItem> = {};
        if (!newItem.name && result.data.title) updates.name = result.data.title;
        if (!newItem.price && result.data.price) updates.price = result.data.price.toString();
        if (result.data.image) updates.thumbnailUrl = result.data.image;

        setNewItem({ ...newItem, ...updates });
        notifications.show({
          title: 'Success',
          message: 'Fetched item details from URL!',
          color: 'success',
        });
      } else {
        notifications.show({
          title: 'Error',
          message: 'Could not fetch details from URL',
          color: 'error',
        });
      }
    } catch {
      notifications.show({ title: 'Error', message: 'Failed to fetch URL metadata', color: 'error' });
    } finally {
      setIsFetchingMetadata(false);
    }
  };

  // Helper: Fetch metadata from URL for Edit Item
  const handleFetchMetadataForEditItem = async () => {
    if (!editItemData.url) {
      notifications.show({ title: 'Error', message: 'Please enter a URL first', color: 'error' });
      return;
    }

    setIsFetchingEditMetadata(true);
    try {
      const result = await utils.item.fetchMetadata.fetch({ url: editItemData.url });
      if (result.success && result.data) {
        const updates: Partial<typeof editItemData> = {};
        if (result.data.title) updates.name = result.data.title;
        if (result.data.price) updates.price = result.data.price.toString();
        if (result.data.image) updates.thumbnailUrl = result.data.image;

        setEditItemData({ ...editItemData, ...updates });
        notifications.show({
          title: 'Success',
          message: 'Fetched item details from URL!',
          color: 'success',
        });
      } else {
        notifications.show({
          title: 'Error',
          message: 'Could not fetch details from URL',
          color: 'error',
        });
      }
    } catch {
      notifications.show({ title: 'Error', message: 'Failed to fetch URL metadata', color: 'error' });
    } finally {
      setIsFetchingEditMetadata(false);
    }
  };

  // Helper: Handle image upload for Add Item
  const handleImageUploadForNewItem = async (file: File) => {
    try {
      const dataUrl = await fileToDataUrl(file);
      setNewItem({ ...newItem, thumbnailUrl: dataUrl });
      notifications.show({ title: 'Success', message: 'Image uploaded!', color: 'success' });
    } catch {
      notifications.show({ title: 'Error', message: 'Failed to upload image', color: 'error' });
    }
  };

  // Helper: Handle image upload for Edit Item
  const handleImageUploadForEditItem = async (file: File) => {
    try {
      const dataUrl = await fileToDataUrl(file);
      setEditItemData({ ...editItemData, thumbnailUrl: dataUrl });
      notifications.show({ title: 'Success', message: 'Image uploaded!', color: 'success' });
    } catch {
      notifications.show({ title: 'Error', message: 'Failed to upload image', color: 'error' });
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
      });
      refetchItems();
      notifications.show({ title: 'Success', message: 'Item added successfully!', color: 'success' });
    } catch {
      notifications.show({ title: 'Error', message: 'Failed to add item', color: 'error' });
    }
  };

  const handleOpenEditDialog = (item: WishlistItem) => {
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
    });
    setShowEditItemDialog(true);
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
      });
      setShowEditItemDialog(false);
      setEditingItem(null);
      refetchItems();
      notifications.show({
        title: 'Success',
        message: 'Item updated successfully!',
        color: 'success',
      });
    } catch (error: unknown) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to update item',
        color: 'error',
      });
    }
  };

  const handleOpenDeleteDialog = (item: WishlistItem) => {
    setItemToDelete(item);
    setShowDeleteDialog(true);
  };

  const handleDeleteItem = async () => {
    if (!itemToDelete) return;

    try {
      await deleteItem.mutateAsync({ id: itemToDelete.id });
      setShowDeleteDialog(false);
      setItemToDelete(null);
      refetchItems();
      notifications.show({
        title: 'Success',
        message: 'Item deleted successfully!',
        color: 'success',
      });
    } catch (error: unknown) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to delete item',
        color: 'error',
      });
    }
  };

  const handleCallDibs = async (itemId: string) => {
    try {
      await callDibs.mutateAsync({ itemId });
      refetchItems();
      notifications.show({
        title: 'Success',
        message: 'Dibs called successfully!',
        color: 'success',
      });
    } catch (error: unknown) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to call dibs',
        color: 'error',
      });
    }
  };

  const handleUndoDibs = async (itemId: string) => {
    try {
      await undoDibs.mutateAsync({ itemId });
      refetchItems();
      notifications.show({
        title: 'Success',
        message: 'Dibs removed successfully!',
        color: 'success',
      });
    } catch (error: unknown) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to undo dibs',
        color: 'error',
      });
    }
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
      notifications.show({
        title: 'Error',
        message: 'Comments are only available for event wishlists',
        color: 'error',
      });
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
      notifications.show({
        title: 'Success',
        message: 'Comment added successfully!',
        color: 'success',
      });
    } catch (error: unknown) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to add comment',
        color: 'error',
      });
    }
  };

  // Handler for viewing comments (reserved for future use)
  // const handleViewComments = (itemId: string) => {
  //   setSelectedItemForViewComments(itemId);
  // };

  const handleAddReaction = async (itemId: string, emoji: string) => {
    if (!groupId) return;

    try {
      await addReaction.mutateAsync({
        itemId,
        groupId,
        emoji,
      });
      setShowReactionPicker(null);
      // Refetch reactions if viewing them
      if (selectedItemForViewReactions === itemId) {
        // Trigger refetch by toggling the state
        setSelectedItemForViewReactions(null);
        setTimeout(() => setSelectedItemForViewReactions(itemId), 50);
      }
    } catch (error: unknown) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to add reaction',
        color: 'error',
      });
    }
  };

  const handleRemoveReaction = async (reactionId: string, itemId: string) => {
    try {
      await removeReaction.mutateAsync({ id: reactionId });
      // Refetch reactions if viewing them
      if (selectedItemForViewReactions === itemId) {
        setSelectedItemForViewReactions(null);
        setTimeout(() => setSelectedItemForViewReactions(itemId), 50);
      }
    } catch (error: unknown) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to remove reaction',
        color: 'error',
      });
    }
  };

  if (wishlistLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-4xl">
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
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Wishlist not found</p>
            <Link href="/wishlists">
              <Button className="mt-4">Back to Wishlists</Button>
            </Link>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  const isOwnWishlist = wishlist?.owner?.email === session?.user?.email;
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
      notifications.show({
        title: 'Success',
        message: 'Item reordered successfully',
        color: 'success',
      });
    } catch (error: unknown) {
      notifications.show({
        title: 'Error',
        message: error instanceof Error ? error.message : 'Failed to reorder item',
        color: 'error',
      });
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

  return (
    <AppLayout user={session.user}>
      <div className="mx-auto max-w-4xl">
        {/* Wishlist Header */}
        <div className="mb-8">
          <div className="mb-4 flex items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <Avatar
                src={wishlist.ownerEffectiveAvatarUrl || wishlist.owner?.avatarUrl}
                alt={wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email || 'User'}
                fallback={(wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email || 'User').charAt(0).toUpperCase()}
                size="xl"
                className="flex-shrink-0"
              />
              <div>
                <h1 className="mb-2 text-4xl font-bold">
                  {wishlist.event
                    ? `${wishlist.ownerEffectiveDisplayName || wishlist.owner?.displayName || wishlist.owner?.email || 'User'}'s List`
                    : wishlist.name}
                </h1>
                <p className="text-muted-foreground">
                  {wishlist.event ? `Event: ${wishlist.event.name}` : 'Personal wishlist'}
                </p>
              </div>
            </div>
            {isOwnWishlist && (
              <div className="flex gap-2">
                <Button onClick={() => setShowAddItemDialog(true)}>+ Add Item</Button>
              </div>
            )}
          </div>

          {/* Spend-O-Meter Widget */}
          {spendingData && spendingData.hasLimit && spendingData.spendLimit && !isOwnWishlist && (
            <div className="mb-6">
              <SpendOMeter
                totalSpent={spendingData.totalSpent}
                spendLimit={spendingData.spendLimit}
                recipientName={spendingData.wishlistOwnerName}
                itemsClaimed={spendingData.itemsClaimed}
                compact={false}
              />
            </div>
          )}

          {/* Filters and Sorting */}
          <div className="mt-12 mb-4 space-y-4">
            {/* Sort Options */}
            <div className="space-y-2 border-l-4 border-primary pl-4">
              <div className="flex items-center gap-2 text-sm font-semibold">
                <ArrowUpDown className="h-4 w-4 text-primary" />
                <span>Sort by</span>
              </div>
              <Tabs
                value={sortBy}
                onValueChange={(value) =>
                  setSortBy(value as 'priority' | 'price-low' | 'price-high')
                }
              >
                <Tabs.List className="relative w-full rounded-lg border border-border bg-base-100 p-1 flex">
                  {/* Sliding background indicator */}
                  <div
                    className="absolute top-1 bottom-1 rounded-md bg-primary shadow-sm transition-all duration-300 ease-out"
                    style={{
                      width: 'calc(33.333% - 0.375rem)',
                      left: `calc(${sortBy === 'priority' ? 0 : sortBy === 'price-low' ? 33.333 : 66.666}% + 0.25rem)`,
                    }}
                  />
                  <Tabs.Tab value="priority" className="flex-1 text-sm transition-colors relative z-10">
                    <span className={sortBy === 'priority' ? 'text-primary-content' : ''}>Priority</span>
                  </Tabs.Tab>
                  <Tabs.Tab value="price-low" className="flex-1 text-sm transition-colors relative z-10">
                    <span className={sortBy === 'price-low' ? 'text-primary-content' : ''}>Price ↑</span>
                  </Tabs.Tab>
                  <Tabs.Tab value="price-high" className="flex-1 text-sm transition-colors relative z-10">
                    <span className={sortBy === 'price-high' ? 'text-primary-content' : ''}>Price ↓</span>
                  </Tabs.Tab>
                </Tabs.List>
              </Tabs>
            </div>

            {/* Hide Claimed Items Toggle */}
            <div className="flex items-center justify-between border-l-4 border-accent pl-4">
              <div className="flex items-center gap-2">
                {hideClaimedItems ? (
                  <EyeOff className="h-4 w-4 text-accent" />
                ) : (
                  <Eye className="h-4 w-4 text-accent" />
                )}
                <span className="text-sm font-semibold">
                  {hideClaimedItems ? 'Hiding claimed items' : 'Showing all items'}
                </span>
              </div>
              <Switch
                id="hideClaimedItems"
                checked={hideClaimedItems}
                onCheckedChange={setHideClaimedItems}
              />
            </div>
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
                        target.tagName === 'INPUT'
                      ) {
                        return;
                      }

                      // Single tap - edit for owners, open URL for viewers
                      if (isOwnWishlist) {
                        handleOpenEditDialog(item);
                      } else if (item.url) {
                        window.open(item.url, '_blank', 'noopener,noreferrer');
                      }
                    };

                    return (
                      <DraggableItemCard
                        key={item.id}
                        item={item}
                        isOwner={isOwnWishlist}
                        isDragDisabled={sortBy !== 'priority'}
                        hasMixedPriorities={hasMixedPriorities}
                      >
                        <div
                          className={`${isOwnWishlist || (!isOwnWishlist && item.url) ? 'cursor-pointer' : ''}`}
                          onClick={handleCardClick}
                        >
                          <div className="flex gap-4">
                            {/* Item thumbnail */}
                            <div className="bg-muted relative flex h-24 w-24 flex-shrink-0 items-center justify-center rounded">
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
                                <span className="text-muted-foreground text-sm">No image</span>
                              )}
                            </div>

                            {/* Item details */}
                            <div className="flex-1">
                              <div className="mb-3 flex items-start justify-between">
                                <div className="flex-1">
                                  <h3 className="text-lg font-medium">{item.name}</h3>
                                  <div className="mt-2 flex flex-wrap items-center gap-3">
                                    {item.price && (
                                      <span className="text-sm font-medium text-foreground">
                                        ${item.price.toFixed(2)}
                                      </span>
                                    )}
                                    {/* Quantity - always visible and prominent */}
                                    <Badge variant="default">
                                      Qty: {item.quantity}
                                    </Badge>
                                    {/* Has/Claims count - only visible to group members, not the wishlist owner */}
                                    {!isOwnWishlist &&
                                      (() => {
                                        const dibsCount = item.dibs?.length || 0;
                                        const isFulfilled = dibsCount >= item.quantity;
                                        const isPartial =
                                          dibsCount > 0 && dibsCount < item.quantity;

                                        return (
                                          <Badge
                                            variant={
                                              isFulfilled
                                                ? 'default'
                                                : isPartial
                                                  ? 'secondary'
                                                  : 'outline'
                                            }
                                            className={`font-normal ${isFulfilled ? 'bg-success hover:bg-success/90 text-success-foreground' : isPartial ? 'bg-warning hover:bg-warning/90 text-warning-foreground' : ''}`}
                                          >
                                            Has: {dibsCount}
                                          </Badge>
                                        );
                                      })()}
                                    {/* Size and Color */}
                                    {item.size && (
                                      <Badge variant="outline" className="font-normal">Size: {item.size}</Badge>
                                    )}
                                    {item.color && (
                                      <Badge variant="outline" className="font-normal">Color: {item.color}</Badge>
                                    )}
                                  </div>
                                </div>
                                <div className="flex items-center gap-2">
                                  {/* Actions menu - only show for own wishlist */}
                                  {isOwnWishlist && (
                                    <Menu shadow="md" position="bottom-end" withinPortal zIndex={300}>
                                      <Menu.Target>
                                        <Button
                                          variant="outline"
                                          size="icon"
                                          className="h-9 w-9 p-0"
                                          title="Item actions"
                                        >
                                          <MoreVertical className="h-4 w-4" />
                                        </Button>
                                      </Menu.Target>
                                      <Menu.Dropdown className="min-w-[150px]">
                                        <Menu.Item
                                          onClick={() => handleOpenEditDialog(item)}
                                          className="[&>div]:flex [&>div]:items-center [&>div]:gap-2"
                                        >
                                          <div className="flex items-center gap-2">
                                            <Pencil className="h-4 w-4 flex-shrink-0" />
                                            <span>Edit</span>
                                          </div>
                                        </Menu.Item>
                                        <Menu.Divider />
                                        <Menu.Item
                                          onClick={() => handleOpenDeleteDialog(item)}
                                          color="red"
                                          className="[&>div]:flex [&>div]:items-center [&>div]:gap-2"
                                        >
                                          <div className="flex items-center gap-2">
                                            <Trash2 className="h-4 w-4 flex-shrink-0" />
                                            <span>Delete</span>
                                          </div>
                                        </Menu.Item>
                                      </Menu.Dropdown>
                                    </Menu>
                                  )}
                                </div>
                              </div>

                              {item.notes && (
                                <p className="text-muted-foreground mb-2 text-sm">{item.notes}</p>
                              )}

                              {/* Dib status indicator */}
                              {isItemDibbed(item) && (
                                <div className="mb-3">
                                  {isItemDibbedByCurrentUser(item) ? (
                                    <Badge variant="default" className="font-normal">You called dibs!</Badge>
                                  ) : (
                                    <Badge variant="secondary" className="font-normal">Claimed</Badge>
                                  )}
                                </div>
                              )}

                              <div className="mt-4 flex flex-wrap gap-2">
                                {item.url && (
                                  <a href={item.url} target="_blank" rel="noopener noreferrer">
                                    <Button variant="default" size="sm" className="gap-2">
                                      View Product
                                    </Button>
                                  </a>
                                )}
                                {/* Dibs buttons - only show if not viewing own wishlist */}
                                {!isOwnWishlist && (
                                  <>
                                    {isItemDibbedByCurrentUser(item) ? (
                                      <Button
                                        variant="secondary"
                                        size="sm"
                                        onClick={() => handleUndoDibs(item.id)}
                                        disabled={undoDibs.isPending}
                                      >
                                        Undo Dibs
                                      </Button>
                                    ) : !isItemDibbed(item) ? (
                                      <Button
                                        variant="default"
                                        size="sm"
                                        onClick={() => handleCallDibs(item.id)}
                                        disabled={callDibs.isPending}
                                      >
                                        Call Dibs
                                      </Button>
                                    ) : null}
                                  </>
                                )}
                                {/* Comment button - only show if in group context and not viewing own wishlist */}
                                {isGroupContext && !isOwnWishlist && (
                                  <>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => handleOpenCommentDialog(item.id)}
                                    >
                                      Comment
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setShowReactionPicker(item.id)}
                                    >
                                      React
                                    </Button>
                                  </>
                                )}
                              </div>
                            </div>
                          </div>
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
                            <div className="bg-muted flex h-24 w-24 flex-shrink-0 items-center justify-center rounded">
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
                                <span className="text-muted-foreground text-sm">No image</span>
                              )}
                            </div>
                            <div className="flex-1">
                              <h3 className="text-lg font-semibold">{item.name}</h3>
                              {item.price && (
                                <span className="text-muted-foreground text-sm">
                                  ${item.price.toFixed(2)}
                                </span>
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
          <Empty
            icon={Package}
            title="No items yet"
            description={isOwnWishlist ? "Add your first item to start building your wishlist." : "This wishlist doesn't have any items yet."}
            action={isOwnWishlist ? {
              label: 'Add Item',
              onClick: () => setShowAddItemDialog(true),
            } : undefined}
          />
        )}

        {/* Add Item Dialog */}
        <Modal
          opened={showAddItemDialog}
          onClose={() => setShowAddItemDialog(false)}
          title="Add New Item"
          size="xl"
          styles={{ body: { maxHeight: '80vh', overflowY: 'auto' } }}
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Add an item to your wishlist
            </Text>

            <div className="flex gap-4">
              {/* Thumbnail Sidebar */}
              <div className="w-32 flex-shrink-0">
                <div
                  className={`relative flex h-32 w-full cursor-pointer items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                    isDraggingNewItem
                      ? 'border-primary bg-primary/10'
                      : 'border-muted-foreground/25 hover:border-primary/50'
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
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90 absolute top-1 right-1 rounded-full p-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setNewItem({ ...newItem, thumbnailUrl: '' });
                        }}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </>
                  ) : (
                    <div className="text-center">
                      <ImageIcon className="text-muted-foreground mx-auto mb-1 h-8 w-8" />
                      <p className="text-muted-foreground text-xs">Drop or click</p>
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
              </div>

              {/* Form Fields */}
              <div className="flex-1 space-y-3">
                <div>
                  <Label htmlFor="itemName">Item Name *</Label>
                  <Input
                    id="itemName"
                    value={newItem.name}
                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                    placeholder="e.g., Wireless Headphones"
                  />
                </div>
                <div>
                  <Label htmlFor="itemUrl">URL</Label>
                  <div className="flex gap-2">
                    <Input
                      id="itemUrl"
                      value={newItem.url}
                      onChange={(e) => setNewItem({ ...newItem, url: e.target.value })}
                      placeholder="https://..."
                      className="flex-1"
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
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="itemPrice">Price</Label>
                    <Input
                      id="itemPrice"
                      type="number"
                      step="0.01"
                      value={newItem.price}
                      onChange={(e) => setNewItem({ ...newItem, price: e.target.value })}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="itemQuantity">Quantity</Label>
                    <Input
                      id="itemQuantity"
                      type="number"
                      min="1"
                      value={newItem.quantity}
                      onChange={(e) => setNewItem({ ...newItem, quantity: e.target.value })}
                      placeholder="1"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label htmlFor="itemPriority">Priority</Label>
                    <Select
                      id="itemPriority"
                      value={newItem.priority}
                      onChange={(value) =>
                        setNewItem({ ...newItem, priority: value as 'LOW' | 'MEDIUM' | 'HIGH' })
                      }
                      data={[
                        { value: 'LOW', label: 'Low' },
                        { value: 'MEDIUM', label: 'Medium' },
                        { value: 'HIGH', label: 'High' },
                      ]}
                      comboboxProps={{ withinPortal: false }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="itemSize">Size</Label>
                    <Input
                      id="itemSize"
                      value={newItem.size}
                      onChange={(e) => setNewItem({ ...newItem, size: e.target.value })}
                      placeholder="e.g., XL"
                    />
                  </div>
                  <div>
                    <Label htmlFor="itemColor">Color</Label>
                    <Input
                      id="itemColor"
                      value={newItem.color}
                      onChange={(e) => setNewItem({ ...newItem, color: e.target.value })}
                      placeholder="e.g., Blue"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="itemNotes">Notes</Label>
                  <Textarea
                    id="itemNotes"
                    value={newItem.notes}
                    onChange={(e) => setNewItem({ ...newItem, notes: e.target.value })}
                    placeholder="Any additional details..."
                    rows={2}
                  />
                </div>
              </div>
            </div>

            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowAddItemDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleAddItem} disabled={!newItem.name.trim()}>
                Add Item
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
              />
              <p className="text-muted-foreground mt-1 text-xs">
                💡 This comment is only visible to members of your group. The list owner cannot see
                it.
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
          onClose={() => setSelectedItemForViewComments(null)}
          title="Comments"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Group comments about this item
            </Text>

            <div className="max-h-96 space-y-4 overflow-y-auto">
              {comments && comments.length > 0 ? (
                comments.map((comment: CommentData) => (
                  <div key={comment.id} className="border-b pb-3">
                    <div className="mb-1 flex items-start justify-between">
                      <span className="text-sm font-semibold">
                        {comment.user.displayName || comment.user.email}
                      </span>
                      <span className="text-muted-foreground text-xs">
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm">{comment.content}</p>
                  </div>
                ))
              ) : (
                <p className="text-muted-foreground py-4 text-center">No comments yet</p>
              )}
            </div>

            <Group justify="end" className="mt-4">
              <Button onClick={() => setSelectedItemForViewComments(null)}>Close</Button>
            </Group>
          </Stack>
        </Modal>

        {/* Reaction Picker Dialog */}
        <Modal
          opened={!!showReactionPicker}
          onClose={() => setShowReactionPicker(null)}
          title="Add Reaction"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Choose a reaction for this item
            </Text>

            <div className="flex justify-center gap-4 py-6">
              {availableReactions.map(({ emoji, icon: Icon, label }) => (
                <button
                  key={emoji}
                  onClick={() => showReactionPicker && handleAddReaction(showReactionPicker, emoji)}
                  className="text-muted-foreground hover:bg-accent focus:ring-ring flex flex-col items-center gap-2 rounded-lg p-4 transition-colors transition-transform hover:scale-110 focus:ring-2 focus:ring-offset-2 focus:outline-none"
                  disabled={addReaction.isPending}
                  title={label}
                >
                  <Icon className="h-8 w-8" />
                  <span className="text-xs">{label}</span>
                </button>
              ))}
            </div>

            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowReactionPicker(null)}>
                Cancel
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setSelectedItemForViewReactions(showReactionPicker);
                  setShowReactionPicker(null);
                }}
              >
                View All Reactions
              </Button>
            </Group>
          </Stack>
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
                          <p className="text-muted-foreground text-xs">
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
                <p className="text-muted-foreground py-4 text-center">No reactions yet</p>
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
          styles={{ body: { maxHeight: '80vh', overflowY: 'auto' } }}
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Update the details of this item
            </Text>

            <div className="flex gap-4">
              {/* Thumbnail Sidebar */}
              <div className="w-32 flex-shrink-0">
                <div
                  className={`relative flex h-32 w-full cursor-pointer items-center justify-center rounded-lg border-2 border-dashed transition-colors ${
                    isDraggingEditItem
                      ? 'border-primary bg-primary/10'
                      : 'border-muted-foreground/25 hover:border-primary/50'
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
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90 absolute top-1 right-1 rounded-full p-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditItemData({ ...editItemData, thumbnailUrl: '' });
                        }}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </>
                  ) : (
                    <div className="text-center">
                      <ImageIcon className="text-muted-foreground mx-auto mb-1 h-8 w-8" />
                      <p className="text-muted-foreground text-xs">Drop or click</p>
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
              </div>

              {/* Form Fields */}
              <div className="flex-1 space-y-3">
                <div>
                  <Label htmlFor="editItemName">Item Name *</Label>
                  <Input
                    id="editItemName"
                    value={editItemData.name}
                    onChange={(e) => setEditItemData({ ...editItemData, name: e.target.value })}
                    placeholder="e.g., Wireless Headphones"
                  />
                </div>
                <div>
                  <Label htmlFor="editItemUrl">URL</Label>
                  <div className="flex gap-2">
                    <Input
                      id="editItemUrl"
                      value={editItemData.url}
                      onChange={(e) => setEditItemData({ ...editItemData, url: e.target.value })}
                      placeholder="https://..."
                      className="flex-1"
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
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label htmlFor="editItemPrice">Price</Label>
                    <Input
                      id="editItemPrice"
                      type="number"
                      step="0.01"
                      value={editItemData.price}
                      onChange={(e) => setEditItemData({ ...editItemData, price: e.target.value })}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="editItemQuantity">Quantity</Label>
                    <Input
                      id="editItemQuantity"
                      type="number"
                      min="1"
                      value={editItemData.quantity}
                      onChange={(e) =>
                        setEditItemData({ ...editItemData, quantity: e.target.value })
                      }
                      placeholder="1"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label htmlFor="editItemPriority">Priority</Label>
                    <Select
                      id="editItemPriority"
                      value={editItemData.priority}
                      onChange={(value) =>
                        setEditItemData({
                          ...editItemData,
                          priority: value as 'LOW' | 'MEDIUM' | 'HIGH',
                        })
                      }
                      data={[
                        { value: 'LOW', label: 'Low' },
                        { value: 'MEDIUM', label: 'Medium' },
                        { value: 'HIGH', label: 'High' },
                      ]}
                      comboboxProps={{ withinPortal: false }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="editItemSize">Size</Label>
                    <Input
                      id="editItemSize"
                      value={editItemData.size}
                      onChange={(e) => setEditItemData({ ...editItemData, size: e.target.value })}
                      placeholder="e.g., XL"
                    />
                  </div>
                  <div>
                    <Label htmlFor="editItemColor">Color</Label>
                    <Input
                      id="editItemColor"
                      value={editItemData.color}
                      onChange={(e) => setEditItemData({ ...editItemData, color: e.target.value })}
                      placeholder="e.g., Blue"
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="editItemNotes">Notes</Label>
                  <Textarea
                    id="editItemNotes"
                    value={editItemData.notes}
                    onChange={(e) => setEditItemData({ ...editItemData, notes: e.target.value })}
                    placeholder="Any additional details..."
                    rows={2}
                  />
                </div>
              </div>
            </div>

            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowEditItemDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleEditItem}
                disabled={!editItemData.name.trim() || updateItem.isPending}
              >
                Save Changes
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
              {Array.isArray(itemToDelete?.dibs) && itemToDelete.dibs.length > 0 && (
                <p className="text-destructive mt-2 text-sm">
                  ⚠️ This item has been claimed by someone. Deleting it will remove their claim.
                </p>
              )}
            </div>

            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleDeleteItem}
                disabled={deleteItem.isPending}
              >
                Delete Item
              </Button>
            </Group>
          </Stack>
        </Modal>
      </div>
    </AppLayout>
  );
}
