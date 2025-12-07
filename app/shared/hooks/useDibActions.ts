'use client';

import { useState, useCallback } from 'react';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { hasSeenGroupDibOnboarding } from '@/shared/components/GroupDibOnboardingModal';

// Types for items with dibs
export interface DibInfo {
  id: string;
  type?: string;
  quantity?: number;
  user?: {
    email?: string;
    displayName?: string | null;
  };
  deadline?: Date;
  contributionAmount?: number;
  isContributionLocked?: boolean;
}

export interface WishlistItemWithDibs {
  id: string;
  name: string;
  price?: number | string | null;
  quantity: number;
  dibs?: DibInfo[];
  // Optional fields that may be present when used with full item data
  thumbnailUrl?: string | null;
  priority?: string;
  notes?: string | null;
  url?: string | null;
  size?: string | null;
  color?: string | null;
  // Item type fields for offlist ideas
  type?: 'ITEM' | 'GIFT_IDEA';
  visibleToGroup?: boolean;
}

export interface UseDibActionsOptions {
  onSuccess?: () => void;
  groupId?: string;
  currentUserEmail?: string;
}

export interface UseDibActionsReturn {
  // Mutations
  callDibs: (itemId: string, quantity?: number) => Promise<void>;
  undoDibs: (itemId: string) => Promise<void>;

  // Group dib dialog state
  selectedGroupDibItem: WishlistItemWithDibs | null;
  showStartGroupDibDialog: boolean;
  showJoinGroupDibDialog: boolean;
  showLeaveGroupDibDialog: boolean;
  showGroupDibSettingsDialog: boolean;

  // Group dib handlers
  openStartGroupDib: (item: WishlistItemWithDibs, buttonRect?: DOMRect) => void;
  openJoinGroupDib: (item: WishlistItemWithDibs, buttonRect?: DOMRect) => void;
  openLeaveGroupDib: (item: WishlistItemWithDibs) => void;
  openGroupDibSettings: (item: WishlistItemWithDibs) => void;
  closeGroupDibDialogs: () => void;
  handleGroupDibSuccess: () => void;

  // Quantity selector (for multi-quantity items)
  showQuantitySelector: boolean;
  quantitySelectorItem: WishlistItemWithDibs | null;
  selectedQuantity: number;
  setSelectedQuantity: (qty: number) => void;
  openQuantitySelector: (item: WishlistItemWithDibs) => void;
  closeQuantitySelector: () => void;
  confirmQuantityDib: () => Promise<void>;

  // Undo confirmation
  showUndoConfirm: boolean;
  pendingUndoItem: WishlistItemWithDibs | null;
  openUndoConfirm: (item: WishlistItemWithDibs) => void;
  confirmUndoDibs: () => Promise<void>;
  cancelUndoDibs: () => void;

  // Confetti
  showConfetti: boolean;
  confettiKey: number;
  confettiButtonRect: DOMRect | undefined;
  triggerConfetti: (buttonRect?: DOMRect) => void;

  // Onboarding
  showGroupDibOnboarding: boolean;
  handleOnboardingComplete: () => void;

  // Loading states
  isDibbing: boolean;
  isUndoing: boolean;

  // Helper functions (pure)
  helpers: {
    getItemDib: (item: WishlistItemWithDibs) => DibInfo | null;
    isItemDibbed: (item: WishlistItemWithDibs) => boolean;
    isItemFullyClaimed: (item: WishlistItemWithDibs) => boolean;
    isItemDibbedByCurrentUser: (item: WishlistItemWithDibs) => boolean;
    isItemOnlyDibbedByCurrentUser: (item: WishlistItemWithDibs) => boolean;
    isGroupDibEligible: (item: WishlistItemWithDibs) => boolean;
    hasGroupDib: (item: WishlistItemWithDibs) => boolean;
    getGroupDibInitiator: (item: WishlistItemWithDibs) => DibInfo | undefined;
    isUserInGroupDib: (item: WishlistItemWithDibs) => boolean;
    isUserGroupDibInitiator: (item: WishlistItemWithDibs) => boolean;
    getGroupDibParticipantCount: (item: WishlistItemWithDibs) => number;
    getUserShareAmount: (item: WishlistItemWithDibs) => number | null;
    getAvailableQuantity: (item: WishlistItemWithDibs) => number;
  };
}

export function useDibActions({
  onSuccess,
  currentUserEmail,
}: UseDibActionsOptions): UseDibActionsReturn {
  // Dialog state
  const [selectedGroupDibItem, setSelectedGroupDibItem] = useState<WishlistItemWithDibs | null>(null);
  const [showStartGroupDibDialog, setShowStartGroupDibDialog] = useState(false);
  const [showJoinGroupDibDialog, setShowJoinGroupDibDialog] = useState(false);
  const [showLeaveGroupDibDialog, setShowLeaveGroupDibDialog] = useState(false);
  const [showGroupDibSettingsDialog, setShowGroupDibSettingsDialog] = useState(false);

  // Quantity selector state
  const [showQuantitySelector, setShowQuantitySelector] = useState(false);
  const [quantitySelectorItem, setQuantitySelectorItem] = useState<WishlistItemWithDibs | null>(null);
  const [selectedQuantity, setSelectedQuantity] = useState(1);

  // Undo confirmation state
  const [showUndoConfirm, setShowUndoConfirm] = useState(false);
  const [pendingUndoItem, setPendingUndoItem] = useState<WishlistItemWithDibs | null>(null);

  // Confetti state
  const [showConfetti, setShowConfetti] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [confettiButtonRect, setConfettiButtonRect] = useState<DOMRect | undefined>(undefined);

  // Store button rect for group dib dialogs (for confetti on success)
  const [pendingGroupDibButtonRect, setPendingGroupDibButtonRect] = useState<DOMRect | undefined>(undefined);

  // Onboarding state
  const [showGroupDibOnboarding, setShowGroupDibOnboarding] = useState(false);
  const [pendingOnboardingAction, setPendingOnboardingAction] = useState<{
    type: 'start' | 'join';
    item: WishlistItemWithDibs;
    buttonRect?: DOMRect;
  } | null>(null);

  // Mutations
  const callDibsMutation = trpc.dib.callDibs.useMutation({
    onSuccess: () => {
      onSuccess?.();
    },
    onError: (error) => {
      notifications.error('Failed to call dibs', error);
    },
  });

  const undoDibsMutation = trpc.dib.undoDibs.useMutation({
    onSuccess: () => {
      onSuccess?.();
      notifications.success('Dibs removed');
    },
    onError: (error) => {
      notifications.error('Failed to undo dibs', error);
    },
  });

  // Pure helper functions (don't depend on state)
  const getItemDib = useCallback((item: WishlistItemWithDibs): DibInfo | null => {
    return item.dibs && Array.isArray(item.dibs) && item.dibs.length > 0 ? item.dibs[0] : null;
  }, []);

  const isItemDibbed = useCallback((item: WishlistItemWithDibs): boolean => {
    return getItemDib(item) !== null;
  }, [getItemDib]);

  const isItemFullyClaimed = useCallback((item: WishlistItemWithDibs): boolean => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    if (dibsArray.length === 0) return false;
    const claimedQuantity = dibsArray.reduce((sum: number, dib) => sum + (dib.quantity || 1), 0);
    return claimedQuantity >= item.quantity;
  }, []);

  const isItemDibbedByCurrentUser = useCallback((item: WishlistItemWithDibs): boolean => {
    const dib = getItemDib(item);
    return !!(dib && dib.user && dib.user.email === currentUserEmail);
  }, [getItemDib, currentUserEmail]);

  const isItemOnlyDibbedByCurrentUser = useCallback((item: WishlistItemWithDibs): boolean => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    if (dibsArray.length === 0) return false;
    return dibsArray.every((dib) => dib.user?.email === currentUserEmail);
  }, [currentUserEmail]);

  const isGroupDibEligible = useCallback((item: WishlistItemWithDibs): boolean => {
    // All items are now eligible for group dibs (no minimum price)
    return true;
  }, []);

  const hasGroupDib = useCallback((item: WishlistItemWithDibs): boolean => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    return dibsArray.some(
      (dib) => dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT'
    );
  }, []);

  const getGroupDibInitiator = useCallback((item: WishlistItemWithDibs): DibInfo | undefined => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    return dibsArray.find((dib) => dib.type === 'GROUP_INITIATOR');
  }, []);

  const isUserInGroupDib = useCallback((item: WishlistItemWithDibs): boolean => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    return dibsArray.some(
      (dib) =>
        (dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT') &&
        dib.user?.email === currentUserEmail
    );
  }, [currentUserEmail]);

  const isUserGroupDibInitiator = useCallback((item: WishlistItemWithDibs): boolean => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    return dibsArray.some(
      (dib) => dib.type === 'GROUP_INITIATOR' && dib.user?.email === currentUserEmail
    );
  }, [currentUserEmail]);

  const getGroupDibParticipantCount = useCallback((item: WishlistItemWithDibs): number => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    return dibsArray.filter(
      (dib) => dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT'
    ).length;
  }, []);

  const getUserShareAmount = useCallback((item: WishlistItemWithDibs): number | null => {
    const initiator = getGroupDibInitiator(item);
    if (!initiator || !item.price) return null;

    const price = Number(item.price);
    if (price <= 0) return null;

    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    const groupDibs = dibsArray.filter(
      (dib) => dib.type === 'GROUP_INITIATOR' || dib.type === 'GROUP_PARTICIPANT'
    );

    if (groupDibs.length === 0) return null;

    // Calculate what share would be if user joins as equal-split participant
    // Sum all locked (fixed) contributions
    const lockedTotal = groupDibs
      .filter((d) => d.isContributionLocked)
      .reduce((sum, d) => sum + (d.contributionAmount ? Number(d.contributionAmount) : 0), 0);

    // Count current dynamic (unlocked) participants + 1 for the new joiner
    const currentDynamicCount = groupDibs.filter((d) => !d.isContributionLocked).length;
    const dynamicCountAfterJoin = currentDynamicCount + 1;

    // Calculate equal share from remaining pool
    const pool = Math.max(0, price - lockedTotal);
    return pool / dynamicCountAfterJoin;
  }, [getGroupDibInitiator]);

  const getAvailableQuantity = useCallback((item: WishlistItemWithDibs): number => {
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    const claimedQuantity = dibsArray.reduce((sum: number, dib) => sum + (dib.quantity || 1), 0);
    return Math.max(0, item.quantity - claimedQuantity);
  }, []);

  // Action handlers
  const callDibs = useCallback(async (itemId: string, quantity?: number) => {
    await callDibsMutation.mutateAsync({ itemId, quantity });
    notifications.success('Got it! This item is now dibbed.');
  }, [callDibsMutation]);

  const undoDibs = useCallback(async (itemId: string) => {
    await undoDibsMutation.mutateAsync({ itemId });
  }, [undoDibsMutation]);

  // Group dib dialog handlers
  const openStartGroupDib = useCallback((item: WishlistItemWithDibs, buttonRect?: DOMRect) => {
    // Check if user has seen onboarding
    if (!hasSeenGroupDibOnboarding()) {
      setPendingOnboardingAction({ type: 'start', item, buttonRect });
      setShowGroupDibOnboarding(true);
      return;
    }
    setSelectedGroupDibItem(item);
    setPendingGroupDibButtonRect(buttonRect);
    setShowStartGroupDibDialog(true);
  }, []);

  const openJoinGroupDib = useCallback((item: WishlistItemWithDibs, buttonRect?: DOMRect) => {
    // Check if user has seen onboarding
    if (!hasSeenGroupDibOnboarding()) {
      setPendingOnboardingAction({ type: 'join', item, buttonRect });
      setShowGroupDibOnboarding(true);
      return;
    }
    setSelectedGroupDibItem(item);
    setPendingGroupDibButtonRect(buttonRect);
    setShowJoinGroupDibDialog(true);
  }, []);

  const openLeaveGroupDib = useCallback((item: WishlistItemWithDibs) => {
    setSelectedGroupDibItem(item);
    setShowLeaveGroupDibDialog(true);
  }, []);

  const openGroupDibSettings = useCallback((item: WishlistItemWithDibs) => {
    setSelectedGroupDibItem(item);
    setShowGroupDibSettingsDialog(true);
  }, []);

  const closeGroupDibDialogs = useCallback(() => {
    setShowStartGroupDibDialog(false);
    setShowJoinGroupDibDialog(false);
    setShowLeaveGroupDibDialog(false);
    setShowGroupDibSettingsDialog(false);
    setSelectedGroupDibItem(null);
  }, []);

  // Onboarding completion handler - resumes the pending action
  const handleOnboardingComplete = useCallback(() => {
    setShowGroupDibOnboarding(false);
    if (pendingOnboardingAction) {
      const { type, item, buttonRect } = pendingOnboardingAction;
      setPendingOnboardingAction(null);
      // Proceed to the actual dialog
      if (type === 'start') {
        setSelectedGroupDibItem(item);
        setPendingGroupDibButtonRect(buttonRect);
        setShowStartGroupDibDialog(true);
      } else {
        setSelectedGroupDibItem(item);
        setPendingGroupDibButtonRect(buttonRect);
        setShowJoinGroupDibDialog(true);
      }
    }
  }, [pendingOnboardingAction]);

  // Note: handleGroupDibSuccess is defined below after triggerConfetti

  // Quantity selector handlers
  const openQuantitySelector = useCallback((item: WishlistItemWithDibs) => {
    setQuantitySelectorItem(item);
    setSelectedQuantity(1);
    setShowQuantitySelector(true);
  }, []);

  const closeQuantitySelector = useCallback(() => {
    setShowQuantitySelector(false);
    setQuantitySelectorItem(null);
    setSelectedQuantity(1);
  }, []);

  const confirmQuantityDib = useCallback(async () => {
    if (!quantitySelectorItem) return;
    await callDibs(quantitySelectorItem.id, selectedQuantity);
    closeQuantitySelector();
  }, [quantitySelectorItem, selectedQuantity, callDibs, closeQuantitySelector]);

  // Undo confirmation handlers
  const openUndoConfirm = useCallback((item: WishlistItemWithDibs) => {
    setPendingUndoItem(item);
    setShowUndoConfirm(true);
  }, []);

  const confirmUndoDibs = useCallback(async () => {
    if (!pendingUndoItem) return;
    await undoDibs(pendingUndoItem.id);
    setShowUndoConfirm(false);
    setPendingUndoItem(null);
  }, [pendingUndoItem, undoDibs]);

  const cancelUndoDibs = useCallback(() => {
    setShowUndoConfirm(false);
    setPendingUndoItem(null);
  }, []);

  // Confetti handler
  const triggerConfetti = useCallback((buttonRect?: DOMRect) => {
    setConfettiButtonRect(buttonRect);
    setShowConfetti(true);
    setConfettiKey((k) => k + 1);
    // Auto-hide after animation
    setTimeout(() => setShowConfetti(false), 3000);
  }, []);

  // Group dib success handler - triggers confetti for start/join
  const handleGroupDibSuccess = useCallback(() => {
    // Trigger confetti for start and join (not for leave or settings)
    const shouldTriggerConfetti = showStartGroupDibDialog || showJoinGroupDibDialog;
    const buttonRect = pendingGroupDibButtonRect;
    closeGroupDibDialogs();
    setPendingGroupDibButtonRect(undefined);
    onSuccess?.();
    if (shouldTriggerConfetti) {
      triggerConfetti(buttonRect);
    }
  }, [closeGroupDibDialogs, onSuccess, showStartGroupDibDialog, showJoinGroupDibDialog, pendingGroupDibButtonRect, triggerConfetti]);

  return {
    // Mutations
    callDibs,
    undoDibs,

    // Group dib dialog state
    selectedGroupDibItem,
    showStartGroupDibDialog,
    showJoinGroupDibDialog,
    showLeaveGroupDibDialog,
    showGroupDibSettingsDialog,

    // Group dib handlers
    openStartGroupDib,
    openJoinGroupDib,
    openLeaveGroupDib,
    openGroupDibSettings,
    closeGroupDibDialogs,
    handleGroupDibSuccess,

    // Quantity selector
    showQuantitySelector,
    quantitySelectorItem,
    selectedQuantity,
    setSelectedQuantity,
    openQuantitySelector,
    closeQuantitySelector,
    confirmQuantityDib,

    // Undo confirmation
    showUndoConfirm,
    pendingUndoItem,
    openUndoConfirm,
    confirmUndoDibs,
    cancelUndoDibs,

    // Confetti
    showConfetti,
    confettiKey,
    confettiButtonRect,
    triggerConfetti,

    // Onboarding
    showGroupDibOnboarding,
    handleOnboardingComplete,

    // Loading states
    isDibbing: callDibsMutation.isPending,
    isUndoing: undoDibsMutation.isPending,

    // Helper functions
    helpers: {
      getItemDib,
      isItemDibbed,
      isItemFullyClaimed,
      isItemDibbedByCurrentUser,
      isItemOnlyDibbedByCurrentUser,
      isGroupDibEligible,
      hasGroupDib,
      getGroupDibInitiator,
      isUserInGroupDib,
      isUserGroupDibInitiator,
      getGroupDibParticipantCount,
      getUserShareAmount,
      getAvailableQuantity,
    },
  };
}
