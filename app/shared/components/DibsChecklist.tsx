'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Check, ChevronDown, Copy, Download, Eye, EyeOff, ExternalLink, Package, Settings, ShoppingCart, Undo2, Users } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow, format } from 'date-fns';
import Link from 'next/link';
import { RoughNotation } from 'react-rough-notation';
import { formatCurrency } from '@/lib/utils/currency';
import { Tooltip } from '@/shared/ui/tooltip';
import { GroupDibSettingsDialog } from './GroupDibDialog';
import { useDibsSync } from '@/lib/hooks/useDibsSync';
import { usePopupWindow } from '@/lib/hooks/usePopupWindow';
import { useShouldShowPopupButton } from '@/lib/utils/device';

interface UndoToast {
  dibId: string;
  itemName: string;
  action: 'purchased' | 'unpurchased' | 'settled' | 'unsettled';
  timeoutId: NodeJS.Timeout;
}

interface PendingPurchase {
  dibId: string;
  itemName: string;
  isGroupDib: boolean;
  isGroupDibParticipant: boolean;
}

interface PendingShopLink {
  url: string;
  recipientName: string;
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
}

// Helper to check if a dib is a group dib
const isGroupDib = (dibType?: string | null): boolean => {
  return dibType === 'GROUP_INITIATOR' || dibType === 'GROUP_PARTICIPANT';
};

// Helper to check if a dib is "completed" (crossed out in the list)
// For group dib participants: settled with the initiator
// For initiators and individual dibs: item purchased
const isDibCompleted = (dib: {
  dibType?: string | null;
  purchased: boolean;
  participantSettled?: boolean;
}): boolean => {
  if (dib.dibType === 'GROUP_PARTICIPANT') {
    return dib.participantSettled ?? false;
  }
  return dib.purchased;
};

// Get effective price for a dib - uses contribution amount for group dibs
const getDibPrice = (dib: {
  dibType?: string | null;
  contributionAmount?: number | null;
  quantity: number;
  item?: { price: number | null } | null;
  giftIdea?: { price: number | null } | null;
}): number => {
  // For group dibs, use contribution amount
  if (isGroupDib(dib.dibType) && dib.contributionAmount != null) {
    return dib.contributionAmount;
  }
  // For regular dibs, use item/giftIdea price * quantity
  const price = dib.item?.price ?? dib.giftIdea?.price ?? 0;
  return price * dib.quantity;
};

export function DibsChecklist({ mode = 'main' }: { mode?: 'main' | 'popup' } = {}) {
  const [showPurchased, setShowPurchased] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState('all');
  const [isPriceHovered, setIsPriceHovered] = useState(false);
  const [undoToast, setUndoToast] = useState<UndoToast | null>(null);
  const [pendingPurchase, setPendingPurchase] = useState<PendingPurchase | null>(null);
  const [pendingShopLink, setPendingShopLink] = useState<PendingShopLink | null>(null);
  const [copiedLine, setCopiedLine] = useState<string | null>(null);
  const [groupDibSettingsOpen, setGroupDibSettingsOpen] = useState(false);
  const [selectedGroupDibItemId, setSelectedGroupDibItemId] = useState<string | null>(null);
  const [selectedGroupDibItemName, setSelectedGroupDibItemName] = useState<string>('');
  const undoTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const copyTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const utils = trpc.useUtils();
  const { data: dibs, isLoading } = trpc.dib.getMyDibs.useQuery();
  const { data: groupDibPaymentTotals } = trpc.dib.getGroupDibPaymentTotals.useQuery();
  const { data: groupDibDetails } = trpc.dib.getGroupDibDetails.useQuery(
    { itemId: selectedGroupDibItemId! },
    { enabled: !!selectedGroupDibItemId && groupDibSettingsOpen }
  );

  // Sync hook for cross-window communication (both main and popup modes)
  const { broadcastChange } = useDibsSync(mode, utils);

  // Popup window management - always call hooks unconditionally
  const popupWindow = usePopupWindow();
  const shouldShowPopupButton = useShouldShowPopupButton();

  // Only use popup functionality in main mode
  const openPopup = mode === 'main' ? popupWindow.openPopup : () => {};
  const isPopupOpen = mode === 'main' ? popupWindow.isPopupOpen : false;
  const shouldShowPopup = mode === 'main' ? shouldShowPopupButton : false;

  const markPurchased = trpc.dib.markPurchased.useMutation({
    onMutate: async ({ dibId, purchased }) => {
      // Cancel outgoing refetches to prevent race condition
      await utils.dib.getMyDibs.cancel();

      // Snapshot the previous value
      const previousDibs = utils.dib.getMyDibs.getData();

      // Optimistically update the cache
      utils.dib.getMyDibs.setData(undefined, (old) => {
        if (!old) return old;
        return old.map((dib) =>
          dib.id === dibId
            ? { ...dib, purchased, purchasedAt: purchased ? new Date() : undefined }
            : dib
        );
      });

      return { previousDibs };
    },
    onError: (_err, _variables, context) => {
      // Rollback on error
      if (context?.previousDibs) {
        utils.dib.getMyDibs.setData(undefined, context.previousDibs);
      }
    },
    onSettled: () => {
      // Always refetch after error or success to ensure consistency
      utils.dib.getMyDibs.invalidate();
      utils.dib.getActiveDibsCount.invalidate();
      utils.dib.getGroupDibDetails.invalidate();
      utils.dib.getGroupDibPaymentTotals.invalidate();
      broadcastChange('PURCHASE_UPDATE');
    },
  });


  // Cleanup timeouts on unmount
  useEffect(() => {
    return () => {
      if (undoTimeoutRef.current) {
        clearTimeout(undoTimeoutRef.current);
      }
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  // Build events list from dibs data
  const events = useMemo(() => {
    if (!dibs) return [{ id: 'all', name: 'All Events' }];

    const eventSet = new Map<string, string>();
    dibs.forEach((dib) => {
      if (dib.event) {
        eventSet.set(dib.event.id, dib.event.name);
      }
    });

    return [
      { id: 'all', name: 'All Events' },
      ...Array.from(eventSet).map(([id, name]) => ({ id, name })),
    ];
  }, [dibs]);

  // Dibs filtered by event only (for calculating totals)
  // Also filter out dibs without items or gift ideas (e.g., if item was deleted)
  const eventFilteredDibs = useMemo(() => {
    if (!dibs) return [];
    return dibs.filter((dib) => {
      // Must have either item or giftIdea
      if (!dib.item && !dib.giftIdea) return false;
      return selectedEvent === 'all' || dib.event?.id === selectedEvent;
    });
  }, [dibs, selectedEvent]);

  // Dibs filtered by event AND visibility (for display)
  // Also sorted to show incomplete items first, then completed items at the bottom
  const filteredDibs = useMemo(() => {
    const filtered = eventFilteredDibs.filter((dib) => {
      // Use isDibCompleted to determine if dib should be hidden when showPurchased is false
      return showPurchased || !isDibCompleted(dib);
    });

    // Add original index to preserve order
    const withIndex = filtered.map((dib, index) => ({ dib, originalIndex: index }));

    // Sort: incomplete items first (maintaining original order), then completed items at bottom
    return withIndex.sort((a, b) => {
      const aCompleted = isDibCompleted(a.dib);
      const bCompleted = isDibCompleted(b.dib);
      // If both have same completed status, maintain original order
      if (aCompleted === bCompleted) {
        return a.originalIndex - b.originalIndex;
      }
      // Incomplete items come first
      return aCompleted ? 1 : -1;
    }).map(({ dib }) => dib);
  }, [eventFilteredDibs, showPurchased]);

  // Calculate totals from event-filtered dibs (not visibility-filtered)
  // This ensures hiding purchased items doesn't affect the total cost counter
  // Uses contribution amount for group dibs, full price for regular dibs
  const purchasedTotal = useMemo(() => {
    return eventFilteredDibs
      .filter((dib) => isDibCompleted(dib) && (dib.item || dib.giftIdea))
      .reduce((sum, dib) => sum + getDibPrice(dib), 0);
  }, [eventFilteredDibs]);

  const unpurchasedTotal = useMemo(() => {
    return eventFilteredDibs
      .filter((dib) => !isDibCompleted(dib) && (dib.item || dib.giftIdea))
      .reduce((sum, dib) => sum + getDibPrice(dib), 0);
  }, [eventFilteredDibs]);

  const grandTotal = purchasedTotal + unpurchasedTotal;

  const purchasedCount = useMemo(() => {
    return eventFilteredDibs.filter((dib) => isDibCompleted(dib)).length;
  }, [eventFilteredDibs]);

  const unpurchasedCount = useMemo(() => {
    return eventFilteredDibs.filter((dib) => !isDibCompleted(dib)).length;
  }, [eventFilteredDibs]);

  const executePurchase = useCallback(
    async (dibId: string, itemName: string, newPurchased: boolean, isGroupDibParticipant: boolean = false) => {
      // Clear any existing undo timeout
      if (undoTimeoutRef.current) {
        clearTimeout(undoTimeoutRef.current);
        setUndoToast(null);
      }

      try {
        await markPurchased.mutateAsync({ dibId, purchased: newPurchased });

        // Show undo toast
        const timeoutId = setTimeout(() => {
          setUndoToast(null);
        }, 5000);

        undoTimeoutRef.current = timeoutId;

        // Use "settled/unsettled" for group dib participants, "purchased/unpurchased" for others
        let action: UndoToast['action'];
        if (isGroupDibParticipant) {
          action = newPurchased ? 'settled' : 'unsettled';
        } else {
          action = newPurchased ? 'purchased' : 'unpurchased';
        }

        setUndoToast({
          dibId,
          itemName,
          action,
          timeoutId,
        });
      } catch {
        // Error handled by mutation
      }
    },
    [markPurchased]
  );

  const handleTogglePurchased = useCallback(
    async (dibId: string, itemName: string, currentPurchased: boolean, dibType?: string | null) => {
      const newPurchased = !currentPurchased;

      // If marking as purchased, show confirmation dialog
      if (newPurchased) {
        setPendingPurchase({
          dibId,
          itemName,
          isGroupDib: isGroupDib(dibType),
          isGroupDibParticipant: dibType === 'GROUP_PARTICIPANT',
        });
        return;
      }

      // If unmarking, just execute immediately
      const isParticipant = dibType === 'GROUP_PARTICIPANT';
      await executePurchase(dibId, itemName, newPurchased, isParticipant);
    },
    [executePurchase]
  );

  const handleConfirmPurchase = useCallback(async () => {
    if (!pendingPurchase) return;
    await executePurchase(pendingPurchase.dibId, pendingPurchase.itemName, true, pendingPurchase.isGroupDibParticipant);
    setPendingPurchase(null);
  }, [pendingPurchase, executePurchase]);

  const handleCancelPurchase = useCallback(() => {
    setPendingPurchase(null);
  }, []);

  const handleOpenGroupDibSettings = useCallback((itemId: string, itemName: string) => {
    setSelectedGroupDibItemId(itemId);
    setSelectedGroupDibItemName(itemName);
    setGroupDibSettingsOpen(true);
  }, []);

  const handleCloseGroupDibSettings = useCallback(() => {
    setGroupDibSettingsOpen(false);
    setSelectedGroupDibItemId(null);
  }, []);

  const handleGroupDibSettingsSuccess = useCallback(() => {
    utils.dib.getMyDibs.invalidate();
    utils.dib.getGroupDibDetails.invalidate();
    utils.dib.getGroupDibPaymentTotals.invalidate();
    broadcastChange('DATA_REFRESH');
  }, [utils, broadcastChange]);

  const handleShopClick = useCallback((
    e: React.MouseEvent,
    url: string,
    shipDirectlyToOwner: boolean,
    recipientName: string,
    shippingAddress: PendingShopLink['shippingAddress'] | null
  ) => {
    e.stopPropagation();
    if (shipDirectlyToOwner && shippingAddress) {
      // Show modal with shipping address before opening link
      setPendingShopLink({ url, recipientName, shippingAddress });
      setCopiedLine(null);
    } else {
      // Open link directly
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  }, []);

  const handleCopyAddressLine = useCallback((line: string) => {
    navigator.clipboard.writeText(line);
    setCopiedLine(line);
    // Clear any existing timeout and set a new one
    if (copyTimeoutRef.current) {
      clearTimeout(copyTimeoutRef.current);
    }
    // Reset after 2 seconds
    copyTimeoutRef.current = setTimeout(() => setCopiedLine(null), 2000);
  }, []);

  const handleConfirmShopLink = useCallback(() => {
    if (pendingShopLink) {
      window.open(pendingShopLink.url, '_blank', 'noopener,noreferrer');
      setPendingShopLink(null);
      setCopiedLine(null);
    }
  }, [pendingShopLink]);

  const handleCancelShopLink = useCallback(() => {
    setPendingShopLink(null);
    setCopiedLine(null);
  }, []);

  const handleUndo = useCallback(async () => {
    if (!undoToast) return;

    // Clear timeout
    clearTimeout(undoToast.timeoutId);
    undoTimeoutRef.current = null;
    const savedToast = undoToast;
    setUndoToast(null);

    // Revert: 'purchased'/'settled' -> false, 'unpurchased'/'unsettled' -> true
    const revertTo = savedToast.action === 'purchased' || savedToast.action === 'settled' ? false : true;

    try {
      await markPurchased.mutateAsync({ dibId: savedToast.dibId, purchased: revertTo });
      // Note: broadcastChange is already called in markPurchased.onSuccess
    } catch {
      // Error handled by mutation
    }
  }, [undoToast, markPurchased]);

  const handleExportCSV = useCallback(() => {
    if (!eventFilteredDibs || eventFilteredDibs.length === 0) return;

    // CSV header
    const headers = ['Item', 'For', 'Event', 'Price', 'Your Cost', 'Type', 'Status', 'Dibbed On'];

    // CSV rows
    const rows = eventFilteredDibs.map((dib) => {
      const itemName = dib.item?.name || dib.giftIdea?.name || 'Unknown Item';
      const forPerson = dib.wishlist.owner.displayName;
      const eventName = dib.event?.name || '';
      const itemPrice = dib.item?.price ?? dib.giftIdea?.price ?? 0;
      const effectivePrice = getDibPrice(dib);
      const dibType = isGroupDib(dib.dibType) ? 'Group Dib' : 'Individual';
      const status = dib.purchased ? 'Purchased' : 'Not Purchased';
      const dibbedOn = format(new Date(dib.createdAt), 'yyyy-MM-dd');

      // Escape quotes in values and wrap in quotes
      const escapeCSV = (value: string | number) => {
        const str = String(value);
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      return [
        escapeCSV(itemName),
        escapeCSV(forPerson),
        escapeCSV(eventName),
        itemPrice,
        effectivePrice,
        escapeCSV(dibType),
        escapeCSV(status),
        dibbedOn,
      ].join(',');
    });

    // Add totals row
    rows.push('');
    rows.push(`,,,,${purchasedTotal},Purchased Total,,`);
    rows.push(`,,,,${unpurchasedTotal},Unpurchased Total,,`);
    rows.push(`,,,,${grandTotal},Grand Total,,`);

    const csvContent = [headers.join(','), ...rows].join('\n');

    // Create and download file
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `dibs-list-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [eventFilteredDibs, purchasedTotal, unpurchasedTotal, grandTotal]);

  // Helper to determine if prices should be blurred
  // Don't blur if total is $0 or if hovered
  const shouldBlurPrice = !isPriceHovered && grandTotal > 0;


  if (isLoading) {
    return (
      <div className="card shadow-sm bg-base-200">
        {/* Header skeleton */}
        <div className="card-body pb-6">
          <div className="flex justify-between items-start">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <ShoppingCart className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="card-title text-2xl font-bold mb-1">My Dibs</h2>
                <p className="text-base-content/60 text-sm">Items you&apos;ve dibbed</p>
              </div>
            </div>
            <div className="text-right text-sm space-y-1">
              <div className="skeleton h-4 w-32"></div>
              <div className="skeleton h-4 w-36"></div>
              <div className="skeleton h-5 w-24 mt-2"></div>
            </div>
          </div>
        </div>

        {/* Skeleton items */}
        <div className="relative">
          <div
            className="absolute left-14 top-0 w-0.5 bg-gradient-to-b from-error/20 via-error/10 to-base-content/5"
            style={{ height: '288px' }}
          />
          {[1, 2, 3].map((i) => (
            <div key={i} className="relative h-24 flex items-center px-6 border-b border-base-content/5">
              <div className="absolute -left-0 w-14 flex items-center justify-center">
                <div className="skeleton h-5 w-5 rounded"></div>
              </div>
              <div className="ml-12 flex-1 min-w-0">
                <div className="skeleton h-7 w-48 mb-2"></div>
                <div className="skeleton h-3 w-64"></div>
              </div>
              <div className="ml-4 text-right">
                <div className="skeleton h-6 w-16"></div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "dibs-checklist-section relative bg-base-200",
      mode === 'main' && "card shadow-sm",
      mode === 'popup' && "flex flex-col h-full overflow-hidden"
    )}>
      {/* Purchase Confirmation Dialog */}
      {pendingPurchase && (
        <div className="modal modal-open px-4">
          <div className="modal-box max-w-sm w-full">
            <h3 className="font-bold text-lg">
              {pendingPurchase.isGroupDibParticipant ? 'Mark as Settled?' : 'Mark as Purchased?'}
            </h3>
            <p className="py-4 text-base-content/80">
              {pendingPurchase.isGroupDibParticipant ? (
                <>
                  Marking <strong>{pendingPurchase.itemName}</strong> as settled confirms you&apos;ve paid your share to the group dib organizer.
                </>
              ) : pendingPurchase.isGroupDib ? (
                <>
                  Marking <strong>{pendingPurchase.itemName}</strong> as purchased will notify all participants in this group dib.
                </>
              ) : (
                <>
                  Mark <strong>{pendingPurchase.itemName}</strong> as purchased?
                </>
              )}
            </p>
            <div className="modal-action">
              <button
                onClick={handleCancelPurchase}
                className="btn btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmPurchase}
                disabled={markPurchased.isPending}
                className="btn btn-primary"
              >
                {markPurchased.isPending ? (
                  <span className="loading loading-spinner loading-sm"></span>
                ) : pendingPurchase.isGroupDibParticipant ? (
                  'Mark Settled'
                ) : (
                  'Mark Purchased'
                )}
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={handleCancelPurchase}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Shipping Address Confirmation Dialog */}
      {pendingShopLink && (
        <div className="modal modal-open px-4">
          <div className="modal-box max-w-sm w-full">
            <h3 className="font-bold text-lg flex items-center gap-2">
              <Package className="h-5 w-5 text-warning" />
              Ship to {pendingShopLink.recipientName}
            </h3>
            <p className="text-sm text-base-content/70 mt-2">
              This item should be shipped directly to the recipient. Copy their address below:
            </p>
            {(() => {
              // Build full address for copy all
              const addressLines = [
                pendingShopLink.recipientName,
                pendingShopLink.shippingAddress.street,
                [
                  pendingShopLink.shippingAddress.city,
                  pendingShopLink.shippingAddress.state,
                  pendingShopLink.shippingAddress.zipCode,
                ].filter(Boolean).join(', '),
                pendingShopLink.shippingAddress.country &&
                  pendingShopLink.shippingAddress.country !== 'US' &&
                  pendingShopLink.shippingAddress.country !== 'USA'
                  ? pendingShopLink.shippingAddress.country
                  : null,
              ].filter(Boolean) as string[];
              const fullAddress = addressLines.join('\n');

              return (
                <>
                  <div className="mt-3 bg-base-200 rounded-lg p-2">
                    {addressLines.map((line, idx) => (
                      <button
                        key={idx}
                        onClick={() => handleCopyAddressLine(line)}
                        className="w-full text-left px-2 py-1 rounded hover:bg-base-content/10 transition-colors flex items-center justify-between group text-sm"
                      >
                        <span className={idx === 0 ? 'font-medium' : ''}>{line}</span>
                        {copiedLine === line ? (
                          <Check className="h-3.5 w-3.5 text-success" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-transparent group-hover:text-base-content/60 transition-colors" />
                        )}
                      </button>
                    ))}
                  </div>
                  <button
                    onClick={() => handleCopyAddressLine(fullAddress)}
                    className="btn btn-ghost btn-sm w-full mt-2 text-xs"
                  >
                    {copiedLine === fullAddress ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-success" />
                        Copied!
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy full address
                      </>
                    )}
                  </button>
                </>
              );
            })()}
            <div className="modal-action mt-3">
              <button
                onClick={handleCancelShopLink}
                className="btn btn-ghost btn-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmShopLink}
                className="btn btn-warning btn-sm"
              >
                <ExternalLink className="h-4 w-4" />
                Open Store
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={handleCancelShopLink}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Undo Toast */}
      {undoToast && (
        <div className="toast toast-bottom toast-center z-50">
          <div className="alert bg-base-200 shadow-lg">
            <span>
              Marked <strong>{undoToast.itemName}</strong> as {undoToast.action}
            </span>
            <button onClick={handleUndo} className="btn btn-sm btn-ghost gap-1">
              <Undo2 className="h-4 w-4" />
              Undo
            </button>
          </div>
        </div>
      )}

      {/* Header */}
      <div className={cn(
        mode === 'popup' ? "p-6 pb-6 shrink-0" : "card-body pb-6"
      )}>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <ShoppingCart className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="card-title text-2xl font-bold mb-1">My Dibs</h2>
              <p className="text-base-content/60 text-sm">Items you&apos;ve dibbed</p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex gap-2 items-center flex-wrap justify-end">
            {purchasedCount > 0 && (
              <button
                onClick={() => setShowPurchased(!showPurchased)}
                className="btn btn-sm btn-ghost gap-1.5"
                aria-label={showPurchased ? 'Hide purchased items' : 'Show purchased items'}
              >
                {showPurchased ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                <span className="text-xs hidden sm:inline">{showPurchased ? 'Hide' : 'Show'} Purchased</span>
              </button>
            )}
            {events.length > 1 && (
              <div className="dropdown dropdown-end">
                <button tabIndex={0} className="btn btn-sm btn-outline gap-1.5 py-2 h-auto min-h-8">
                  <span className="text-xs font-medium text-left">
                    {events.find((e) => e.id === selectedEvent)?.name || 'Filter'}
                  </span>
                  <ChevronDown className="h-3 w-3 shrink-0" />
                </button>
                <ul tabIndex={0} className="dropdown-content menu bg-base-200 rounded-box z-50 w-52 p-2 shadow border border-base-300">
                  {events.map((event) => (
                    <li key={event.id}>
                      <button
                        onClick={(e) => {
                          setSelectedEvent(event.id);
                          // Close dropdown by blurring the active element
                          (e.target as HTMLElement).closest('.dropdown')?.querySelector('button')?.blur();
                        }}
                        className={selectedEvent === event.id ? 'active' : ''}
                      >
                        {event.name}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {shouldShowPopup && (
              <Tooltip label="Open in popup window" position="bottom">
                <button
                  onClick={openPopup}
                  className="btn btn-sm btn-ghost gap-1.5"
                  aria-label="Open in popup window"
                >
                  <ExternalLink className={cn("h-4 w-4", isPopupOpen && "text-primary")} />
                  <span className="text-xs hidden sm:inline">Pop Out</span>
                </button>
              </Tooltip>
            )}
          </div>
        </div>
      </div>

      {/* Checklist - Lined Note Style */}
      <div className={cn(
        "relative",
        mode === 'popup' ? "flex-1 overflow-y-auto min-h-0" : ""
      )}>
        {/* Horizontal ruler line at top (meets vertical line) */}
        <div
          className="absolute left-0 right-0 top-0 h-0.5 bg-linear-to-r from-error/20 via-error/15 via-10% to-base-content/5"
        />
        {/* Vertical ruler line */}
        <div
          className="absolute left-10 sm:left-14 top-0 bottom-0 w-0.5 bg-linear-to-b from-error/20 via-error/10 via-95% to-base-content/5"
        />

        {/* Content */}
        <div className="relative z-10">
          {filteredDibs.length === 0 ? (
            <div className="relative">
              {/* Empty line rulings like a notepad */}
              <div className="border-b border-base-content/5 h-12" />
              <div className="border-b border-base-content/5 h-12 flex items-center pl-14 sm:pl-18">
                <p
                  className="text-base-content text-xl sm:text-2xl"
                  style={{ fontFamily: 'Caveat, cursive' }}
                >
                  {dibs && dibs.length > 0
                    ? 'No items match your filters!'
                    : "I haven't dibbed any items yet!"}
                </p>
              </div>
              <div className="h-12" />
            </div>
          ) : (
            filteredDibs.map((dib) => {
              const itemName = dib.item?.name || dib.giftIdea?.name || 'Unknown Item';
              const itemIsGroupDib = isGroupDib(dib.dibType);
              const isGroupDibInitiator = dib.dibType === 'GROUP_INITIATOR';
              const isGroupDibParticipant = dib.dibType === 'GROUP_PARTICIPANT';
              const isChecked = isDibCompleted(dib);
              const effectivePrice = getDibPrice(dib);
              const itemPrice = dib.item?.price ?? dib.giftIdea?.price ?? null;
              const itemUrl = dib.item?.url || dib.giftIdea?.url;
              const itemId = dib.item?.id || dib.giftIdea?.id;
              const shipDirectlyToOwner = dib.item?.shipDirectlyToOwner ?? false;
              const shippingAddress = dib.shippingAddress;
              const recipientName = dib.wishlist.owner.displayName;

              return (
                <div
                  key={dib.id}
                  className="relative min-h-16 py-2 flex items-center pl-14 pr-4 sm:pl-18 sm:pr-6 group hover:bg-base-content/5 transition-colors cursor-pointer border-b border-base-content/5"
                  onClick={() => handleTogglePurchased(dib.id, itemName, dib.purchased, dib.dibType)}
                >
                  {/* Checkbox centered in the left margin area */}
                  <div className="absolute left-0 w-10 sm:w-14 top-0 bottom-0 flex items-center justify-center pointer-events-none">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleTogglePurchased(dib.id, itemName, dib.purchased, dib.dibType)}
                      className="checkbox checkbox-sm checkbox-primary pointer-events-auto"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>

                  {/* Item details - full width on mobile, flex row on desktop */}
                  <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center sm:gap-4">
                    <div className="flex-1 min-w-0">
                      <div
                        className={cn(
                          'transition-colors duration-200 relative',
                          isChecked && 'text-base-content/50'
                        )}
                        style={{ fontFamily: 'Caveat, cursive' }}
                      >
                        <RoughNotation
                          type="strike-through"
                          show={isChecked}
                          color="currentColor"
                          strokeWidth={2}
                          padding={[0, 4]}
                          animationDuration={400}
                          iterations={1}
                          multiline={false}
                        >
                          <span className="text-xl sm:text-2xl font-semibold leading-snug line-clamp-1">
                            {itemName}
                          </span>
                        </RoughNotation>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
                        <Link
                          href={`/wishlists/${dib.wishlist.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs text-base-content/80 hover:text-base-content hover:underline inline-flex items-center gap-1"
                        >
                          {dib.wishlist.owner.avatarUrl && (
                            <img
                              src={dib.wishlist.owner.avatarUrl}
                              alt=""
                              className="h-4 w-4 rounded-full object-cover"
                            />
                          )}
                          {dib.wishlist.owner.displayName}&apos;s list
                          <ExternalLink className="h-3 w-3" />
                        </Link>
                        {dib.event && (
                          <>
                            <span className="text-base-content/60">·</span>
                            <Link
                              href={`/events/${dib.event.id}`}
                              onClick={(e) => e.stopPropagation()}
                              className="text-xs text-base-content/80 hover:text-base-content hover:underline inline-flex items-center gap-1"
                            >
                              {dib.event.icon && (
                                <span className="text-sm leading-none">{dib.event.icon}</span>
                              )}
                              {dib.event.name}
                            </Link>
                          </>
                        )}
                        <span className="text-base-content/60 hidden sm:inline">·</span>
                        <span
                          className="text-xs text-base-content/70 hidden sm:inline"
                          title={format(new Date(dib.createdAt), 'PPP')}
                        >
                          dibbed {formatDistanceToNow(new Date(dib.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                    </div>

                    {/* Price and shop button - inline on desktop, part of flow on mobile */}
                    <div className="flex items-center gap-2 sm:text-right shrink-0 mt-1 sm:mt-0">
                      <div>
                        <span className="text-base sm:text-xl font-semibold text-base-content">
                          {formatCurrency(effectivePrice)}
                        </span>
                        {/* Show quantity for regular dibs, or "your share" for group dibs */}
                        {itemIsGroupDib && itemPrice != null && (
                          <span className="text-xs text-secondary ml-1 sm:ml-0 sm:block">your share</span>
                        )}
                        {!itemIsGroupDib && dib.quantity > 1 && (
                          <span className="text-xs text-base-content/60 ml-1 sm:ml-0 sm:block">x{dib.quantity}</span>
                        )}
                      </div>
                      {isGroupDibInitiator && itemId && (
                        <Tooltip label="Group dib settings" position="bottom">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenGroupDibSettings(itemId, itemName);
                            }}
                            className="btn btn-outline btn-sm text-secondary"
                          >
                            <Users className="h-4 w-4" />
                          </button>
                        </Tooltip>
                      )}
                      {isGroupDibParticipant && itemId && (
                        <Tooltip label="Group dib settings" position="bottom">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenGroupDibSettings(itemId, itemName);
                            }}
                            className="btn btn-outline btn-sm text-secondary"
                          >
                            <Settings className="h-4 w-4" />
                          </button>
                        </Tooltip>
                      )}
                      {itemUrl && (
                        <Tooltip
                          label={shipDirectlyToOwner && shippingAddress ? "Shop (special shipping)" : "Open product link"}
                          position="top"
                        >
                          <button
                            onClick={(e) => handleShopClick(e, itemUrl, shipDirectlyToOwner, recipientName, shippingAddress)}
                            className={cn(
                              "btn btn-outline btn-sm",
                              shipDirectlyToOwner && shippingAddress
                                ? "border-warning text-warning hover:border-warning hover:bg-base-content/10"
                                : "text-base-content"
                            )}
                          >
                            <ShoppingCart className="h-4 w-4" />
                          </button>
                        </Tooltip>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}

          {/* Footer stats - inside the relative content area */}
          {filteredDibs.length > 0 && (
            <div className="relative px-6 pt-4 pb-6">
              {/* Top border gradient matching ruler fade */}
              <div className="absolute top-0 left-0 right-0 h-0.5 bg-linear-to-r from-error/20 via-error/15 via-10% to-base-content/5" />
              {/* Vertical line continuation - starts solid at intersection, fades toward bottom */}
              <div className="absolute left-10 sm:left-14 top-0 bottom-0 w-0.5 bg-linear-to-b from-error/20 to-transparent" />
              <div className="flex justify-end">
                <div
                  className="text-right text-sm"
                  onMouseEnter={() => setIsPriceHovered(true)}
                  onMouseLeave={() => setIsPriceHovered(false)}
                >
                  <p className="text-base-content/60">
                    Purchased <span className="font-semibold text-base-content">({purchasedCount})</span>:{' '}
                    <span
                      style={{ filter: shouldBlurPrice ? 'blur(6px)' : 'none' }}
                      className="transition-all duration-200"
                    >
                      {formatCurrency(purchasedTotal)}
                    </span>
                  </p>
                  <p className="text-base-content/60">
                    Unpurchased <span className="font-semibold text-base-content">({unpurchasedCount})</span>:{' '}
                    <span
                      style={{ filter: shouldBlurPrice ? 'blur(6px)' : 'none' }}
                      className="transition-all duration-200"
                    >
                      {formatCurrency(unpurchasedTotal)}
                    </span>
                  </p>
                  <p className="text-base font-bold text-base-content border-t border-base-content/20 mt-2 pt-2">
                    Total:{' '}
                    <span
                      style={{ filter: shouldBlurPrice ? 'blur(6px)' : 'none' }}
                      className="transition-all duration-200"
                    >
                      {formatCurrency(grandTotal)}
                    </span>
                  </p>
                  {/* Group Dib Payment Totals */}
                  {groupDibPaymentTotals && (groupDibPaymentTotals.owed > 0 || groupDibPaymentTotals.owing > 0) && (
                    <div className="border-t border-base-content/20 mt-2 pt-2 space-y-0.5">
                      {groupDibPaymentTotals.owed > 0 && (
                        <p className="text-success">
                          <span className="text-base-content/60">Owed to you:</span>{' '}
                          <span
                            style={{ filter: shouldBlurPrice ? 'blur(6px)' : 'none' }}
                            className="font-semibold transition-all duration-200"
                          >
                            {formatCurrency(groupDibPaymentTotals.owed)}
                          </span>
                        </p>
                      )}
                      {groupDibPaymentTotals.owing > 0 && (
                        <p className="text-warning">
                          <span className="text-base-content/60">You owe:</span>{' '}
                          <span
                            style={{ filter: shouldBlurPrice ? 'blur(6px)' : 'none' }}
                            className="font-semibold transition-all duration-200"
                          >
                            {formatCurrency(groupDibPaymentTotals.owing)}
                          </span>
                        </p>
                      )}
                    </div>
                  )}
                  <button
                    onClick={handleExportCSV}
                    className="btn btn-sm btn-ghost gap-1.5 text-base-content/60 hover:text-base-content mt-2"
                  >
                    <Download className="h-4 w-4" />
                    <span className="text-xs">Export CSV</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Group Dib Settings Dialog */}
      {selectedGroupDibItemId && (
        <GroupDibSettingsDialog
          isOpen={groupDibSettingsOpen}
          onClose={handleCloseGroupDibSettings}
          itemId={selectedGroupDibItemId}
          itemName={selectedGroupDibItemName}
          groupDibDetails={groupDibDetails ? {
            currentParticipants: groupDibDetails.currentParticipants,
            deadline: groupDibDetails.deadline ?? null,
            recipient: groupDibDetails.recipient,
            participants: groupDibDetails.participants.map((p) => ({
              userId: p.userId,
              displayName: p.displayName ?? null,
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
          } : null}
          isInitiator={groupDibDetails?.isInitiator ?? true}
          onSuccess={handleGroupDibSettingsSuccess}
        />
      )}
    </div>
  );
}
