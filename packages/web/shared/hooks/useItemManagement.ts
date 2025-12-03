'use client';

import { useState, useCallback, useMemo } from 'react';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';

export interface ItemFormData {
  name: string;
  notes: string;
  url: string;
  price: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  quantity: string;
  thumbnailUrl: string;
  size: string;
  color: string;
  colorHex: string;
  shipDirectlyToOwner: boolean;
}

const DEFAULT_FORM_DATA: ItemFormData = {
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
};

export interface WishlistItemForManagement {
  id: string;
  name: string;
  notes?: string | null;
  url?: string | null;
  price?: number | string | null;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  quantity: number;
  thumbnailUrl?: string | null;
  size?: string | null;
  color?: string | null;
  colorHex?: string | null;
  shipDirectlyToOwner?: boolean;
  dibs?: Array<{
    type?: string;
    status?: string;
    user?: { email?: string };
  }>;
}

export interface RevealedDibber {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  quantity: number;
  type: string;
}

export interface UseItemManagementOptions {
  wishlistId: string;
  onItemsChanged?: () => void;
}

export interface UseItemManagementReturn {
  // Add item
  showAddDialog: boolean;
  openAddDialog: () => void;
  closeAddDialog: () => void;
  newItemData: ItemFormData;
  setNewItemData: (data: Partial<ItemFormData>) => void;
  resetNewItemData: () => void;
  handleAddItem: () => Promise<void>;

  // Edit item
  showEditDialog: boolean;
  editingItem: WishlistItemForManagement | null;
  editItemData: ItemFormData;
  openEditDialog: (item: WishlistItemForManagement) => void;
  closeEditDialog: () => void;
  setEditItemData: (data: Partial<ItemFormData>) => void;
  handleEditItem: () => Promise<void>;

  // Delete item
  showDeleteDialog: boolean;
  itemToDelete: WishlistItemForManagement | null;
  openDeleteDialog: (item: WishlistItemForManagement) => void;
  closeDeleteDialog: () => void;
  handleDeleteItem: () => Promise<void>;

  // Dib acknowledgment (for editing/deleting items with active dibs)
  dibAcknowledged: boolean;
  setDibAcknowledged: (ack: boolean) => void;
  deleteAcknowledged: boolean;
  setDeleteAcknowledged: (ack: boolean) => void;
  hasSensitiveChanges: boolean;
  itemToDeleteHasPurchasedDib: boolean;

  // Reveal dibbers
  showRevealConfirm: boolean;
  openRevealConfirm: () => void;
  closeRevealConfirm: () => void;
  revealedDibbers: RevealedDibber[];
  dibbersRevealed: boolean;
  handleRevealDibbers: () => Promise<void>;

  // Metadata fetching
  isFetchingMetadata: boolean;
  fetchMetadataForNewItem: () => Promise<void>;
  fetchMetadataForEditItem: () => Promise<void>;

  // Image upload
  isDraggingNewItem: boolean;
  isDraggingEditItem: boolean;
  setIsDraggingNewItem: (dragging: boolean) => void;
  setIsDraggingEditItem: (dragging: boolean) => void;
  uploadImageForNewItem: (file: File) => Promise<void>;
  uploadImageForEditItem: (file: File) => Promise<void>;

  // Loading states
  isCreating: boolean;
  isUpdating: boolean;
  isDeleting: boolean;
  isUploadingImage: boolean;
}

export function useItemManagement({
  wishlistId,
  onItemsChanged,
}: UseItemManagementOptions): UseItemManagementReturn {
  const utils = trpc.useUtils();

  // Add item state
  const [showAddDialog, setShowAddDialog] = useState(false);
  const [newItemData, setNewItemDataState] = useState<ItemFormData>(DEFAULT_FORM_DATA);
  const [isDraggingNewItem, setIsDraggingNewItem] = useState(false);

  // Edit item state
  const [showEditDialog, setShowEditDialog] = useState(false);
  const [editingItem, setEditingItem] = useState<WishlistItemForManagement | null>(null);
  const [editItemData, setEditItemDataState] = useState<ItemFormData>(DEFAULT_FORM_DATA);
  const [isDraggingEditItem, setIsDraggingEditItem] = useState(false);
  const [dibAcknowledged, setDibAcknowledged] = useState(false);

  // Delete item state
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<WishlistItemForManagement | null>(null);
  const [deleteAcknowledged, setDeleteAcknowledged] = useState(false);

  // Reveal dibbers state
  const [showRevealConfirm, setShowRevealConfirm] = useState(false);
  const [revealedDibbers, setRevealedDibbers] = useState<RevealedDibber[]>([]);
  const [dibbersRevealed, setDibbersRevealed] = useState(false);

  // Metadata fetching state
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);

  // Mutations
  const createItem = trpc.item.create.useMutation({
    onSuccess: () => {
      utils.item.listByWishlist.invalidate({ wishlistId });
      onItemsChanged?.();
      notifications.success('Item added!');
    },
    onError: (error) => {
      notifications.error('Failed to add item', error);
    },
  });

  const updateItem = trpc.item.update.useMutation({
    onSuccess: () => {
      utils.item.listByWishlist.invalidate({ wishlistId });
      onItemsChanged?.();
      notifications.success('Item updated!');
    },
    onError: (error) => {
      notifications.error('Failed to update item', error);
    },
  });

  const deleteItemMutation = trpc.item.delete.useMutation({
    onSuccess: () => {
      utils.item.listByWishlist.invalidate({ wishlistId });
      onItemsChanged?.();
      notifications.success('Item deleted');
    },
    onError: (error) => {
      notifications.error('Failed to delete item', error);
    },
  });

  const uploadImage = trpc.item.uploadItemImage.useMutation();
  const revealDibbers = trpc.dib.revealDibbers.useMutation();

  // Computed: check if edit has sensitive changes
  const hasSensitiveChanges = useMemo(() => {
    if (!editingItem) return false;

    const originalQuantity = editingItem.quantity || 1;
    const newQuantity = parseInt(editItemData.quantity) || 1;
    const quantityDecreased = newQuantity < originalQuantity;

    const nameChanged = editItemData.name !== editingItem.name;
    const priceChanged = editItemData.price !== (editingItem.price?.toString() || '');
    const urlChanged = editItemData.url !== (editingItem.url || '');
    const notesChanged = editItemData.notes !== (editingItem.notes || '');
    const sizeChanged = editItemData.size !== (editingItem.size || '');
    const colorChanged = editItemData.color !== (editingItem.color || '');

    return nameChanged || priceChanged || urlChanged || notesChanged || quantityDecreased || sizeChanged || colorChanged;
  }, [editingItem, editItemData]);

  // Computed: check if item to delete has purchased dib
  const itemToDeleteHasPurchasedDib = useMemo(() => {
    if (!itemToDelete?.dibs) return false;
    return itemToDelete.dibs.some((dib) => dib.status === 'PURCHASED');
  }, [itemToDelete]);

  // Add item handlers
  const openAddDialog = useCallback(() => {
    setShowAddDialog(true);
  }, []);

  const closeAddDialog = useCallback(() => {
    setShowAddDialog(false);
    setNewItemDataState(DEFAULT_FORM_DATA);
    setIsDraggingNewItem(false);
  }, []);

  const setNewItemData = useCallback((data: Partial<ItemFormData>) => {
    setNewItemDataState((prev) => ({ ...prev, ...data }));
  }, []);

  const resetNewItemData = useCallback(() => {
    setNewItemDataState(DEFAULT_FORM_DATA);
  }, []);

  const handleAddItem = useCallback(async () => {
    if (!newItemData.name.trim()) {
      notifications.error('Please enter a name');
      return;
    }

    await createItem.mutateAsync({
      wishlistId,
      name: newItemData.name,
      notes: newItemData.notes || undefined,
      url: newItemData.url || undefined,
      price: newItemData.price ? parseFloat(newItemData.price) : undefined,
      priority: newItemData.priority,
      quantity: newItemData.quantity ? parseInt(newItemData.quantity) : 1,
      thumbnailUrl: newItemData.thumbnailUrl || undefined,
      size: newItemData.size || undefined,
      color: newItemData.color || undefined,
      colorHex: newItemData.colorHex || undefined,
      shipDirectlyToOwner: newItemData.shipDirectlyToOwner,
    });

    closeAddDialog();
  }, [newItemData, wishlistId, createItem, closeAddDialog]);

  // Edit item handlers
  const openEditDialog = useCallback((item: WishlistItemForManagement) => {
    setEditingItem(item);
    setEditItemDataState({
      name: item.name,
      notes: item.notes || '',
      url: item.url || '',
      price: item.price?.toString() || '',
      priority: item.priority,
      quantity: item.quantity.toString(),
      thumbnailUrl: item.thumbnailUrl || '',
      size: item.size || '',
      color: item.color || '',
      colorHex: item.colorHex || '',
      shipDirectlyToOwner: item.shipDirectlyToOwner || false,
    });
    setDibAcknowledged(false);
    setDibbersRevealed(false);
    setRevealedDibbers([]);
    setShowEditDialog(true);
  }, []);

  const closeEditDialog = useCallback(() => {
    setShowEditDialog(false);
    setEditingItem(null);
    setEditItemDataState(DEFAULT_FORM_DATA);
    setIsDraggingEditItem(false);
    setDibAcknowledged(false);
    setDibbersRevealed(false);
    setRevealedDibbers([]);
  }, []);

  const setEditItemData = useCallback((data: Partial<ItemFormData>) => {
    setEditItemDataState((prev) => ({ ...prev, ...data }));
  }, []);

  const handleEditItem = useCallback(async () => {
    if (!editingItem) return;

    await updateItem.mutateAsync({
      id: editingItem.id,
      name: editItemData.name,
      notes: editItemData.notes || undefined,
      url: editItemData.url || undefined,
      price: editItemData.price ? parseFloat(editItemData.price) : undefined,
      priority: editItemData.priority,
      quantity: editItemData.quantity ? parseInt(editItemData.quantity) : 1,
      thumbnailUrl: editItemData.thumbnailUrl || undefined,
      size: editItemData.size || undefined,
      color: editItemData.color || undefined,
      colorHex: editItemData.colorHex || undefined,
      shipDirectlyToOwner: editItemData.shipDirectlyToOwner,
    });

    closeEditDialog();
  }, [editingItem, editItemData, updateItem, closeEditDialog]);

  // Delete item handlers
  const openDeleteDialog = useCallback((item: WishlistItemForManagement) => {
    setItemToDelete(item);
    setDeleteAcknowledged(false);
    setShowDeleteDialog(true);
  }, []);

  const closeDeleteDialog = useCallback(() => {
    setShowDeleteDialog(false);
    setItemToDelete(null);
    setDeleteAcknowledged(false);
  }, []);

  const handleDeleteItem = useCallback(async () => {
    if (!itemToDelete) return;

    await deleteItemMutation.mutateAsync({ id: itemToDelete.id });
    closeDeleteDialog();
  }, [itemToDelete, deleteItemMutation, closeDeleteDialog]);

  // Reveal dibbers handlers
  const openRevealConfirm = useCallback(() => {
    setShowRevealConfirm(true);
  }, []);

  const closeRevealConfirm = useCallback(() => {
    setShowRevealConfirm(false);
  }, []);

  const handleRevealDibbers = useCallback(async () => {
    if (!editingItem) return;

    try {
      const result = await revealDibbers.mutateAsync({ itemId: editingItem.id });
      setRevealedDibbers(result.dibbers);
      setDibbersRevealed(true);
      setShowRevealConfirm(false);
    } catch (error) {
      notifications.error('Failed to reveal dibbers', error);
    }
  }, [editingItem, revealDibbers]);

  // Consolidated metadata fetching handler
  // Step 1: Expand shortened URLs (a.co, bit.ly, etc.) and update the input field
  // Step 2: Fetch OpenGraph metadata using the expanded URL
  const fetchMetadata = useCallback(
    async (mode: 'new' | 'edit') => {
      const data = mode === 'new' ? newItemData : editItemData;
      const setData = mode === 'new' ? setNewItemData : setEditItemData;

      if (!data.url) {
        notifications.error('Please enter a URL first');
        return;
      }

      setIsFetchingMetadata(true);
      try {
        // Step 1: Expand shortened URL if needed
        let urlToFetch = data.url;
        try {
          const expandResult = await utils.item.expandUrl.fetch({ url: data.url });
          if (expandResult.expanded) {
            // Update the URL field with the expanded URL so user can see what's being fetched
            urlToFetch = expandResult.url;
            setData({ url: expandResult.url });
          }
        } catch {
          // If expansion fails, continue with the original URL
          console.warn('[useItemManagement] URL expansion failed, continuing with original URL');
        }

        // Step 2: Fetch OpenGraph metadata using the (potentially expanded) URL
        const result = await utils.item.fetchMetadata.fetch({ url: urlToFetch });
        if (result.success && result.data) {
          const updates: Partial<ItemFormData> = {};
          if (!data.name && result.data.title) updates.name = result.data.title;
          if (!data.price && result.data.price !== undefined) updates.price = String(result.data.price);
          if (!data.thumbnailUrl && result.data.image) updates.thumbnailUrl = result.data.image;
          setData(updates);
        }
      } catch (error) {
        notifications.error('Failed to fetch metadata', error);
      } finally {
        setIsFetchingMetadata(false);
      }
    },
    [newItemData, editItemData, utils, setNewItemData, setEditItemData]
  );

  // Convenience wrappers for backward compatibility
  const fetchMetadataForNewItem = useCallback(() => fetchMetadata('new'), [fetchMetadata]);
  const fetchMetadataForEditItem = useCallback(() => fetchMetadata('edit'), [fetchMetadata]);

  // Helper: Convert file to base64 data URL
  const fileToDataUrl = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }, []);

  // Consolidated image upload handler
  const uploadItemImage = useCallback(
    async (file: File, mode: 'new' | 'edit') => {
      const setData = mode === 'new' ? setNewItemData : setEditItemData;

      try {
        const dataUrl = await fileToDataUrl(file);
        const result = await uploadImage.mutateAsync({
          imageData: dataUrl,
          filename: file.name,
        });
        setData({ thumbnailUrl: result.url });
        notifications.success('Image uploaded!');
      } catch (error) {
        notifications.error('Failed to upload image', error);
      }
    },
    [fileToDataUrl, uploadImage, setNewItemData, setEditItemData]
  );

  // Convenience wrappers for backward compatibility
  const uploadImageForNewItem = useCallback((file: File) => uploadItemImage(file, 'new'), [uploadItemImage]);
  const uploadImageForEditItem = useCallback((file: File) => uploadItemImage(file, 'edit'), [uploadItemImage]);

  return {
    // Add item
    showAddDialog,
    openAddDialog,
    closeAddDialog,
    newItemData,
    setNewItemData,
    resetNewItemData,
    handleAddItem,

    // Edit item
    showEditDialog,
    editingItem,
    editItemData,
    openEditDialog,
    closeEditDialog,
    setEditItemData,
    handleEditItem,

    // Delete item
    showDeleteDialog,
    itemToDelete,
    openDeleteDialog,
    closeDeleteDialog,
    handleDeleteItem,

    // Dib acknowledgment
    dibAcknowledged,
    setDibAcknowledged,
    deleteAcknowledged,
    setDeleteAcknowledged,
    hasSensitiveChanges,
    itemToDeleteHasPurchasedDib,

    // Reveal dibbers
    showRevealConfirm,
    openRevealConfirm,
    closeRevealConfirm,
    revealedDibbers,
    dibbersRevealed,
    handleRevealDibbers,

    // Metadata fetching
    isFetchingMetadata,
    fetchMetadataForNewItem,
    fetchMetadataForEditItem,

    // Image upload
    isDraggingNewItem,
    isDraggingEditItem,
    setIsDraggingNewItem,
    setIsDraggingEditItem,
    uploadImageForNewItem,
    uploadImageForEditItem,

    // Loading states
    isCreating: createItem.isPending,
    isUpdating: updateItem.isPending,
    isDeleting: deleteItemMutation.isPending,
    isUploadingImage: uploadImage.isPending,
  };
}
