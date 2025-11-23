'use client';

import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { ChevronDown, Eye, EyeOff, ExternalLink, Gift, Undo2, Users } from 'lucide-react';
import { cn } from '@/lib/utils/cn';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow, format } from 'date-fns';
import Link from 'next/link';

const formatCurrency = (amount: number | null): string => {
  if (amount === null) return '-';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};

interface UndoToast {
  dibId: string;
  itemName: string;
  action: 'purchased' | 'unpurchased';
  timeoutId: NodeJS.Timeout;
}

interface PendingPurchase {
  dibId: string;
  itemName: string;
}

// Helper to check if a dib is a group dib
const isGroupDib = (dibType?: string | null): boolean => {
  return dibType === 'GROUP_INITIATOR' || dibType === 'GROUP_PARTICIPANT';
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

export function DibsChecklist() {
  const [showPurchased, setShowPurchased] = useState(true);
  const [selectedEvent, setSelectedEvent] = useState('all');
  const [isDark, setIsDark] = useState<boolean | null>(null); // null until mounted
  const [isPriceHovered, setIsPriceHovered] = useState(false);
  const [undoToast, setUndoToast] = useState<UndoToast | null>(null);
  const [pendingPurchase, setPendingPurchase] = useState<PendingPurchase | null>(null);
  const undoTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const utils = trpc.useUtils();
  const { data: dibs, isLoading } = trpc.dib.getMyDibs.useQuery();
  const markPurchased = trpc.dib.markPurchased.useMutation({
    onSuccess: () => {
      utils.dib.getMyDibs.invalidate();
      utils.dib.getActiveDibsCount.invalidate();
    },
  });

  useEffect(() => {
    const checkTheme = () => {
      const dataTheme = document.documentElement.getAttribute('data-theme');
      const hasClass = document.documentElement.classList.contains('dark');
      return dataTheme === 'dark' || hasClass;
    };

    setIsDark(checkTheme());

    const observer = new MutationObserver(() => {
      setIsDark(checkTheme());
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class', 'data-theme'],
    });

    return () => observer.disconnect();
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (undoTimeoutRef.current) {
        clearTimeout(undoTimeoutRef.current);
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
  const filteredDibs = useMemo(() => {
    return eventFilteredDibs.filter((dib) => {
      return showPurchased || !dib.purchased;
    });
  }, [eventFilteredDibs, showPurchased]);

  // Calculate totals from event-filtered dibs (not visibility-filtered)
  // This ensures hiding purchased items doesn't affect the total cost counter
  // Uses contribution amount for group dibs, full price for regular dibs
  const purchasedTotal = useMemo(() => {
    return eventFilteredDibs
      .filter((dib) => dib.purchased && (dib.item || dib.giftIdea))
      .reduce((sum, dib) => sum + getDibPrice(dib), 0);
  }, [eventFilteredDibs]);

  const unpurchasedTotal = useMemo(() => {
    return eventFilteredDibs
      .filter((dib) => !dib.purchased && (dib.item || dib.giftIdea))
      .reduce((sum, dib) => sum + getDibPrice(dib), 0);
  }, [eventFilteredDibs]);

  const grandTotal = purchasedTotal + unpurchasedTotal;

  const purchasedCount = useMemo(() => {
    return eventFilteredDibs.filter((dib) => dib.purchased).length;
  }, [eventFilteredDibs]);

  const unpurchasedCount = useMemo(() => {
    return eventFilteredDibs.filter((dib) => !dib.purchased).length;
  }, [eventFilteredDibs]);

  const executePurchase = useCallback(
    async (dibId: string, itemName: string, newPurchased: boolean) => {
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

        setUndoToast({
          dibId,
          itemName,
          action: newPurchased ? 'purchased' : 'unpurchased',
          timeoutId,
        });
      } catch {
        // Error handled by mutation
      }
    },
    [markPurchased]
  );

  const handleTogglePurchased = useCallback(
    async (dibId: string, itemName: string, currentPurchased: boolean) => {
      const newPurchased = !currentPurchased;

      // If marking as purchased, show confirmation dialog
      if (newPurchased) {
        setPendingPurchase({ dibId, itemName });
        return;
      }

      // If unmarking, just execute immediately
      await executePurchase(dibId, itemName, newPurchased);
    },
    [executePurchase]
  );

  const handleConfirmPurchase = useCallback(async () => {
    if (!pendingPurchase) return;
    await executePurchase(pendingPurchase.dibId, pendingPurchase.itemName, true);
    setPendingPurchase(null);
  }, [pendingPurchase, executePurchase]);

  const handleCancelPurchase = useCallback(() => {
    setPendingPurchase(null);
  }, []);

  const handleUndo = useCallback(async () => {
    if (!undoToast) return;

    // Clear timeout
    clearTimeout(undoToast.timeoutId);
    undoTimeoutRef.current = null;
    const savedToast = undoToast;
    setUndoToast(null);

    const revertTo = savedToast.action === 'purchased' ? false : true;

    try {
      await markPurchased.mutateAsync({ dibId: savedToast.dibId, purchased: revertTo });
    } catch {
      // Error handled by mutation
    }
  }, [undoToast, markPurchased]);

  const strikethroughStyle = `
    @keyframes strikethrough {
      from {
        background-size: 0 2px;
      }
      to {
        background-size: 100% 2px;
      }
    }
    .strikethrough-animated {
      display: inline-block;
      width: fit-content;
      background-image: linear-gradient(to right, currentColor, currentColor);
      background-repeat: no-repeat;
      background-position: 0 50%;
      background-size: 100% 2px;
      animation: strikethrough 0.6s ease-out forwards;
    }
  `;

  // Helper to determine if prices should be blurred
  // Don't blur if total is $0 or if hovered
  const shouldBlurPrice = !isPriceHovered && grandTotal > 0;

  // Helper for background gradient - returns undefined before client hydration to avoid mismatch
  const getBackgroundStyle = () => {
    if (isDark === null) return undefined; // SSR/pre-hydration - no inline style
    return isDark
      ? 'linear-gradient(135deg, #1a3a52 0%, #2d4563 50%, #1e3f57 100%)'
      : 'linear-gradient(135deg, #fafbfc 0%, #f5f7fa 50%, #fafbfc 100%)';
  };

  if (isLoading) {
    return (
      <div
        className="card shadow-sm overflow-hidden bg-base-200"
        style={{ background: getBackgroundStyle() }}
      >
        {/* Header skeleton */}
        <div className="card-body pb-6">
          <div className="flex justify-between items-start">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                <Gift className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="card-title text-2xl font-bold mb-1">My Dibs List</h2>
                <p className="text-base-content/60 text-sm">Items you&apos;ve claimed (dibs)</p>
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
            className="absolute left-14 top-0 w-0.5 bg-gradient-to-b from-error via-error/50 to-base-content/10"
            style={{ height: '288px' }}
          />
          {[1, 2, 3].map((i) => (
            <div key={i} className="relative h-24 flex items-center px-6 border-b border-base-content/10">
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
    <div
      className="card shadow-sm overflow-hidden relative bg-base-200"
      style={{ background: getBackgroundStyle() }}
    >
      <style>{strikethroughStyle}</style>

      {/* Purchase Confirmation Dialog */}
      {pendingPurchase && (
        <div className="modal modal-open">
          <div className="modal-box max-w-sm">
            <h3 className="font-bold text-lg">Mark as Purchased?</h3>
            <p className="py-4 text-base-content/80">
              Marking <strong>{pendingPurchase.itemName}</strong> as purchased will prevent anyone else from claiming this item.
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
      <div className="card-body pb-6">
        <div className="flex justify-between items-start">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
              <Gift className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="card-title text-2xl font-bold mb-1">My Dibs List</h2>
              <p className="text-base-content/60 text-sm">Items you&apos;ve claimed (dibs)</p>
            </div>
          </div>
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
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="px-6 pb-6 flex gap-4 items-center justify-between flex-wrap">
        <div className="flex gap-3 items-center">
          <button
            onClick={() => setShowPurchased(!showPurchased)}
            className="btn btn-sm btn-ghost gap-2"
            aria-label={showPurchased ? 'Hide purchased items' : 'Show purchased items'}
          >
            {showPurchased ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            <span className="text-xs">{showPurchased ? 'Hide' : 'Show'} Purchased</span>
          </button>
        </div>

        <div className="flex gap-3 items-center">
          {events.length > 1 && (
            <div className="dropdown dropdown-end">
              <button className="btn btn-sm btn-outline gap-2">
                <span className="text-xs font-medium">
                  {events.find((e) => e.id === selectedEvent)?.name || 'Filter'}
                </span>
                <ChevronDown className="h-3 w-3" />
              </button>
              <ul className="dropdown-content menu bg-base-100 rounded-box z-50 w-52 p-2 shadow">
                {events.map((event) => (
                  <li key={event.id}>
                    <button
                      onClick={() => setSelectedEvent(event.id)}
                      className={selectedEvent === event.id ? 'active' : ''}
                    >
                      {event.name}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Checklist - Lined Note Style */}
      <div className="relative">
        {/* Background lined pattern */}
        <div className="absolute inset-0 pointer-events-none">
          {Array.from({ length: filteredDibs.length }).map((_, i) => (
            <div key={i} className="h-24 border-b border-base-content/10" />
          ))}
        </div>

        {/* Vertical ruler line */}
        <div
          className="absolute left-14 top-0 w-0.5 bg-gradient-to-b from-error via-error/50 to-base-content/10"
          style={{ height: `${filteredDibs.length * 96}px` }}
        />

        {/* Content */}
        <div className="relative z-10">
          {filteredDibs.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <p className="text-base-content/50 text-sm">
                {dibs && dibs.length > 0
                  ? 'No items match your filters'
                  : "You haven't dibbed any items yet"}
              </p>
            </div>
          ) : (
            filteredDibs.map((dib) => {
              const isChecked = dib.purchased;
              const itemName = dib.item?.name || dib.giftIdea?.name || 'Unknown Item';
              const itemIsGroupDib = isGroupDib(dib.dibType);
              const effectivePrice = getDibPrice(dib);
              const itemPrice = dib.item?.price ?? dib.giftIdea?.price ?? null;

              return (
                <div
                  key={dib.id}
                  className="relative h-24 flex items-center px-6 group hover:bg-base-content/5 transition-colors cursor-pointer"
                  onClick={() => handleTogglePurchased(dib.id, itemName, dib.purchased)}
                >
                  {/* Checkbox on the ruler line */}
                  <div className="absolute -left-0 w-14 flex items-center justify-center pointer-events-none">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleTogglePurchased(dib.id, itemName, dib.purchased)}
                      className="checkbox checkbox-sm checkbox-primary pointer-events-auto"
                      onClick={(e) => e.stopPropagation()}
                    />
                  </div>

                  {/* Item details */}
                  <div className="ml-12 flex-1 min-w-0">
                    <div
                      className={cn(
                        'transition-colors duration-200',
                        isChecked && 'text-base-content/50 strikethrough-animated'
                      )}
                      style={{ fontFamily: 'Caveat, cursive' }}
                    >
                      <p className="text-2xl font-semibold leading-snug text-base-content flex items-center gap-2">
                        {itemName}
                        {itemIsGroupDib && (
                          <span className="inline-flex items-center gap-1 text-sm font-normal text-secondary bg-secondary/10 px-2 py-0.5 rounded-full" style={{ fontFamily: 'inherit' }}>
                            <Users className="h-3 w-3" />
                            group dib
                          </span>
                        )}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      <Link
                        href={`/wishlists/${dib.wishlist.id}`}
                        onClick={(e) => e.stopPropagation()}
                        className="text-xs text-primary-content/90 hover:text-primary-content hover:underline inline-flex items-center gap-1"
                      >
                        {dib.wishlist.owner.displayName}&apos;s list
                        <ExternalLink className="h-3 w-3" />
                      </Link>
                      {dib.event && (
                        <>
                          <span className="text-base-content/60">·</span>
                          <span className="text-xs text-base-content/80">{dib.event.name}</span>
                        </>
                      )}
                      <span className="text-base-content/60">·</span>
                      <span
                        className="text-xs text-base-content/70"
                        title={format(new Date(dib.createdAt), 'PPP')}
                      >
                        dibbed {formatDistanceToNow(new Date(dib.createdAt), { addSuffix: true })}
                      </span>
                    </div>
                  </div>

                  {/* Price on far right */}
                  <div className="ml-4 text-right">
                    <p className="text-xl font-semibold text-base-content">
                      {formatCurrency(effectivePrice)}
                    </p>
                    {/* Show quantity for regular dibs, or "your share" for group dibs */}
                    {itemIsGroupDib && itemPrice != null && (
                      <p className="text-xs text-secondary">your share</p>
                    )}
                    {!itemIsGroupDib && dib.quantity > 1 && (
                      <p className="text-xs text-base-content/60">x{dib.quantity}</p>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {/* Footer stats - inside the relative content area */}
          {filteredDibs.length > 0 && (
            <div className="px-6 pt-4 pb-6 border-t border-base-content/10 bg-base-100/50">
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
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
