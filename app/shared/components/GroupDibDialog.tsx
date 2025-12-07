'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { X, Users, AlertTriangle, Info, Settings, ChevronDown, HelpCircle, DollarSign, Copy, Check } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { trpc } from '../../lib/trpc/client';
import { ContributionPieChart } from './group-dib';
import { notifications } from '../lib/toast';
import { useModalScrollbar } from '../hooks/useModalScrollbar';

interface StartGroupDibDialogProps {
  isOpen: boolean;
  onClose: () => void;
  itemId: string;
  itemName: string;
  itemPrice: number | null;
  groupMemberCount: number;
  onSuccess: () => void;
}

export function StartGroupDibDialog({
  isOpen,
  onClose,
  itemId,
  itemName,
  itemPrice,
  onSuccess,
}: StartGroupDibDialogProps) {
  const [hasDeadline, setHasDeadline] = useState(false);
  const [deadline, setDeadline] = useState('');

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setHasDeadline(false);
      setDeadline('');
    }
  }, [isOpen]);

  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const startGroupDib = trpc.dib.startGroupDib.useMutation();

  const price = Number(itemPrice) || 0;

  const handleSubmit = async () => {
    try {
      await startGroupDib.mutateAsync({
        itemId,
        deadline: hasDeadline && deadline ? new Date(deadline).toISOString() : undefined,
      });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to start group dib:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal modal-open px-4">
      <div className="modal-box relative max-h-[80vh] overflow-hidden p-0 max-w-md w-full">
        {/* Custom scrollbar track */}
        {hasOverflow && (
          <div
            ref={trackRef}
            className="absolute right-1 top-1 bottom-1 w-2 rounded-full bg-base-300 z-10 pointer-events-none"
            aria-hidden="true"
          >
            <div
              ref={thumbRef}
              className="absolute right-0 w-2 rounded-full bg-primary will-change-transform"
              style={{ top: 0 }}
            />
          </div>
        )}
        {/* Scrollable content */}
        <div ref={contentRef} className="overflow-y-auto max-h-[80vh] p-6 scrollbar-none">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Users className="h-5 w-5" />
              Start Group Dib
            </h2>
            <button onClick={onClose} className="btn btn-ghost btn-sm btn-circle">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4">
            {/* Item info */}
            <div className="bg-base-200 rounded-lg p-3">
              <p className="font-medium truncate">{itemName}</p>
              {price > 0 && (
                <p className="text-sm text-base-content/70">${price.toFixed(2)}</p>
              )}
            </div>

            {/* Pie chart preview (only for priced items) */}
            {price > 0 && (
              <div className="flex justify-center">
                <ContributionPieChart
                  totalPrice={price}
                  yourContribution={price}
                  othersTotal={0}
                  isInteractive={false}
                  size="sm"
                />
              </div>
            )}

            {/* Deadline option */}
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasDeadline}
                  onChange={(e) => setHasDeadline(e.target.checked)}
                  className="checkbox checkbox-sm"
                />
                <div>
                  <span className="text-sm font-medium">Set a deadline</span>
                  <p className="text-xs text-base-content/60">Get notified when deadline is reached</p>
                </div>
              </label>

              {hasDeadline && (
                <input
                  type="datetime-local"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="input input-bordered input-sm w-full"
                  min={new Date().toISOString().slice(0, 16)}
                />
              )}
            </div>

            {/* Info boxes */}
            <div className="space-y-2">
              <div className="flex items-start gap-2 text-xs text-info bg-info/10 rounded-lg p-3">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Others can join and the cost will be split dynamically. As more people join, each share decreases.
                </span>
              </div>

              {price > 0 && (
                <div className="flex items-start gap-2 text-xs text-warning bg-warning/10 rounded-lg p-3">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    If no one else joins, you'll be responsible for the full ${price.toFixed(2)}.
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-2 mt-6">
            <button onClick={onClose} className="btn btn-ghost">
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={startGroupDib.isPending}
              className="btn btn-primary"
            >
              {startGroupDib.isPending ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                'Start Group Dib'
              )}
            </button>
          </div>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}>
        <button>close</button>
      </div>
    </div>
  );
}

interface JoinGroupDibDialogProps {
  isOpen: boolean;
  onClose: () => void;
  itemId: string;
  itemName: string;
  /** Estimated share amount if joining with equal split */
  shareAmount: number | null;
  /** Item price */
  itemPrice?: number | null;
  /** Current total of other participants */
  othersTotal?: number;
  /** Current number of participants (including initiator) */
  currentParticipants?: number;
  onSuccess: () => void;
}

export function JoinGroupDibDialog({
  isOpen,
  onClose,
  itemId,
  itemName,
  shareAmount,
  itemPrice,
  othersTotal = 0,
  currentParticipants = 1,
  onSuccess,
}: JoinGroupDibDialogProps) {
  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const joinGroupDib = trpc.dib.joinGroupDib.useMutation();

  const price = Number(itemPrice) || 0;
  const estimatedShare = Number(shareAmount) || 0;

  // First joiner can adjust their share (when there's only the initiator)
  const isFirstJoiner = currentParticipants === 1;
  const [customContribution, setCustomContribution] = useState<number | null>(null);

  // Reset custom contribution when dialog opens
  useEffect(() => {
    if (isOpen) {
      setCustomContribution(null);
    }
  }, [isOpen]);

  // The contribution to display and submit
  // First joiner defaults to 50% (can adjust lower to make owner pay more)
  const displayContribution = customContribution ?? (isFirstJoiner ? price * 0.5 : estimatedShare);
  // When adjusting, the initiator gets the remainder
  const adjustedOthersTotal = customContribution !== null ? (price - customContribution) : othersTotal;

  const handleContributionChange = (amount: number) => {
    setCustomContribution(amount);
  };

  const handleJoin = async () => {
    try {
      await joinGroupDib.mutateAsync({
        itemId,
        // Only pass fixedContribution if user adjusted from default
        fixedContribution: customContribution !== null ? customContribution : undefined,
      });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to join group dib:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal modal-open px-4">
      <div className="modal-box relative max-h-[80vh] overflow-hidden p-0 max-w-md w-full">
        {/* Custom scrollbar track */}
        {hasOverflow && (
          <div
            ref={trackRef}
            className="absolute right-1 top-1 bottom-1 w-2 rounded-full bg-base-300 z-10 pointer-events-none"
            aria-hidden="true"
          >
            <div
              ref={thumbRef}
              className="absolute right-0 w-2 rounded-full bg-primary will-change-transform"
              style={{ top: 0 }}
            />
          </div>
        )}
        {/* Scrollable content */}
        <div ref={contentRef} className="overflow-y-auto max-h-[80vh] p-6 scrollbar-none">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Users className="h-5 w-5" />
              Join Group Dib
            </h2>
            <button onClick={onClose} className="btn btn-ghost btn-sm btn-circle">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4">
            <div className="bg-base-200 rounded-lg p-3">
              <p className="font-medium truncate">{itemName}</p>
            </div>

            {/* Pie chart showing breakdown - interactive for first joiner */}
            {price > 0 && (
              <div className="flex justify-center">
                <ContributionPieChart
                  totalPrice={price}
                  yourContribution={displayContribution}
                  othersTotal={adjustedOthersTotal}
                  onContributionChange={isFirstJoiner ? handleContributionChange : undefined}
                  isInteractive={isFirstJoiner}
                  size="sm"
                  minContribution={1}
                />
              </div>
            )}

            {/* Share info */}
            {displayContribution > 0 && (
              <div className="text-center py-2">
                <p className="text-sm text-base-content/70 mb-1">
                  {isFirstJoiner && customContribution === null
                    ? <>Your <span className="text-success font-medium">recommended</span> share is</>
                    : 'Your share will be'}
                </p>
                <div className="flex flex-col items-center">
                  <div className="flex items-center justify-center gap-3">
                    <p className="text-2xl font-bold text-primary tabular-nums">${displayContribution.toFixed(2)}</p>
                    <span className="text-lg text-base-content/40 self-end pb-0.5">/</span>
                  </div>
                  <p className="text-xl font-semibold tabular-nums">${price.toFixed(2)}</p>
                </div>
              </div>
            )}

            {/* Hint for first joiner */}
            {isFirstJoiner && price > 0 && (
              <div className="flex items-start gap-2 text-xs text-info bg-info/10 rounded-lg p-3">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>
                  Drag the handle to adjust how much you want to contribute. The organizer will cover the rest.
                </span>
              </div>
            )}

            <p className="text-sm text-base-content/70 text-center">
              By joining, you agree to contribute towards this gift.
            </p>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <button onClick={onClose} className="btn btn-ghost">
              Cancel
            </button>
            <button
              onClick={handleJoin}
              disabled={joinGroupDib.isPending}
              className="btn btn-primary"
            >
              {joinGroupDib.isPending ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                'Join Group Dib'
              )}
            </button>
          </div>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}>
        <button>close</button>
      </div>
    </div>
  );
}

interface LeaveGroupDibDialogProps {
  isOpen: boolean;
  onClose: () => void;
  itemId: string;
  itemName: string;
  onSuccess: () => void;
}

export function LeaveGroupDibDialog({
  isOpen,
  onClose,
  itemId,
  itemName,
  onSuccess,
}: LeaveGroupDibDialogProps) {
  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const leaveGroupDib = trpc.dib.leaveGroupDib.useMutation();

  const handleLeave = async () => {
    try {
      await leaveGroupDib.mutateAsync({ itemId });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to leave group dib:', error);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal modal-open px-4">
      <div className="modal-box relative max-h-[80vh] overflow-hidden p-0 max-w-sm w-full">
        {/* Custom scrollbar track */}
        {hasOverflow && (
          <div
            ref={trackRef}
            className="absolute right-1 top-1 bottom-1 w-2 rounded-full bg-base-300 z-10 pointer-events-none"
            aria-hidden="true"
          >
            <div
              ref={thumbRef}
              className="absolute right-0 w-2 rounded-full bg-primary will-change-transform"
              style={{ top: 0 }}
            />
          </div>
        )}
        {/* Scrollable content */}
        <div ref={contentRef} className="overflow-y-auto max-h-[80vh] p-6 scrollbar-none">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-warning">Leave Group Dib</h2>
            <button onClick={onClose} className="btn btn-ghost btn-sm btn-circle">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4">
            <p className="text-base-content/70">
              Are you sure you want to leave the group dib for <strong>{itemName}</strong>?
            </p>

            <div className="flex items-start gap-2 text-sm text-warning bg-warning/10 rounded-lg p-3">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                The remaining participants' shares will increase to cover your portion.
              </span>
            </div>
          </div>

          <div className="flex justify-end gap-2 mt-6">
            <button onClick={onClose} className="btn btn-ghost">
              Cancel
            </button>
            <button
              onClick={handleLeave}
              disabled={leaveGroupDib.isPending}
              className="btn btn-warning"
            >
              {leaveGroupDib.isPending ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                'Leave Group Dib'
              )}
            </button>
          </div>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}>
        <button>close</button>
      </div>
    </div>
  );
}

interface PaymentMethods {
  venmo?: string;
  paypal?: string;
  zelle?: string;
  cashapp?: string;
}

// Payment methods popover component with copy functionality - uses portal to escape modal overflow
function PaymentMethodsPopover({ paymentMethods }: { paymentMethods: PaymentMethods }) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [mounted, setMounted] = useState(false);
  const copyTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Need to wait for mount before using portal
  useEffect(() => {
    setMounted(true);
  }, []);

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  const handleCopy = async (value: string, field: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => setCopiedField(null), 2000);
    } catch {
      notifications.error('Failed to copy to clipboard');
    }
  };

  // Update position when opening and on scroll/resize
  useEffect(() => {
    const updatePosition = () => {
      if (isOpen && buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        const popoverWidth = 220;
        // Position to the left of the button, aligned with top
        let left = rect.left - popoverWidth - 8;
        // If not enough space on left, position to the right
        if (left < 8) {
          left = rect.right + 8;
        }
        // If still not enough space, center it
        if (left + popoverWidth > window.innerWidth - 8) {
          left = Math.max(8, (window.innerWidth - popoverWidth) / 2);
        }
        setPosition({
          top: rect.top,
          left,
        });
      }
    };

    updatePosition();

    if (isOpen) {
      window.addEventListener('scroll', updatePosition, true);
      window.addEventListener('resize', updatePosition);
    }
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [isOpen]);

  // Close popover when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        popoverRef.current &&
        !popoverRef.current.contains(target) &&
        buttonRef.current &&
        !buttonRef.current.contains(target)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const methods = [
    { key: 'venmo', label: 'Venmo', value: paymentMethods.venmo },
    { key: 'paypal', label: 'PayPal', value: paymentMethods.paypal },
    { key: 'zelle', label: 'Zelle', value: paymentMethods.zelle },
    { key: 'cashapp', label: 'Cash App', value: paymentMethods.cashapp },
  ].filter((m) => m.value);

  const popoverContent = isOpen && mounted ? (
    <div
      ref={popoverRef}
      className="fixed bg-neutral text-neutral-content shadow-2xl rounded-lg p-3 w-[220px] border border-neutral-focus"
      style={{
        top: position.top,
        left: position.left,
        zIndex: 99999,
      }}
    >
      <p className="font-medium text-xs mb-2 opacity-70">Payment Methods</p>
      <div className="space-y-1">
        {methods.map((method) => (
          <button
            key={method.key}
            type="button"
            onClick={() => handleCopy(method.value!, method.key)}
            className="w-full flex items-center justify-between gap-2 px-2 py-1.5 rounded hover:bg-base-content/10 transition-colors text-left group"
          >
            <div className="min-w-0 flex-1">
              <p className="text-[10px] uppercase tracking-wide opacity-50">{method.label}</p>
              <p className="text-sm font-medium truncate">{method.value}</p>
            </div>
            <div className="shrink-0 opacity-40 group-hover:opacity-70">
              {copiedField === method.key ? (
                <Check className="h-4 w-4 text-success" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </div>
          </button>
        ))}
      </div>
    </div>
  ) : null;

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="text-success cursor-pointer hover:text-success/80 transition-colors shrink-0"
        aria-label="View payment methods"
      >
        <DollarSign className="h-3 w-3" />
      </button>
      {mounted && createPortal(popoverContent, document.body)}
    </>
  );
}

interface GroupDibSettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  itemId: string;
  itemName: string;
  groupDibDetails: {
    currentParticipants: number;
    deadline?: Date | null;
    recipient?: {
      id: string;
      displayName: string | null;
      avatarUrl: string | null;
    };
    participants: Array<{
      userId: string;
      displayName: string | null;
      avatarUrl: string | null;
      contributionAmount: number;
      participantPurchased: boolean;
      participantSettled: boolean;
      isCurrentUser: boolean;
      type: string;
      paymentMethods?: PaymentMethods;
    }>;
    dynamicEqualShare: number;
    yourMinContribution: number;
    totalAllocated: number;
    remainingCapacity: number;
    yourContribution: number;
    othersTotal: number;
    itemPrice: number;
  } | null;
  isInitiator: boolean;
  onSuccess: () => void;
}

export function GroupDibSettingsDialog({
  isOpen,
  onClose,
  itemId,
  itemName,
  groupDibDetails,
  isInitiator,
  onSuccess,
}: GroupDibSettingsDialogProps) {
  const [showDisbandConfirm, setShowDisbandConfirm] = useState(false);
  const [showLeaveConfirm, setShowLeaveConfirm] = useState(false);
  const [pendingContribution, setPendingContribution] = useState<number | null>(null);
  const [isHowItWorksExpanded, setIsHowItWorksExpanded] = useState(false);
  const lastErrorRef = useRef<string | null>(null);
  const router = useRouter();

  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const setContribution = trpc.dib.setContribution.useMutation();
  const markSettled = trpc.dib.markParticipantSettled.useMutation();
  const markPaid = trpc.dib.markParticipantPaid.useMutation();
  const disbandGroupDib = trpc.dib.disbandGroupDib.useMutation();
  const leaveGroupDib = trpc.dib.leaveGroupDib.useMutation();

  // Get current user's payment methods to show banner if not set
  const { data: userPreferences } = trpc.user.getGroupDibPreferences.useQuery(undefined, {
    enabled: isOpen,
  });

  // Check if current user has any payment methods set
  const hasPaymentMethods = userPreferences?.paymentMethods && (
    userPreferences.paymentMethods.venmo ||
    userPreferences.paymentMethods.paypal ||
    userPreferences.paymentMethods.zelle ||
    userPreferences.paymentMethods.cashapp
  );

  const handleGoToPaymentSettings = () => {
    onClose();
    router.push('/account#group-dibs');
    // Use setTimeout to allow the page to load before scrolling
    setTimeout(() => {
      const element = document.getElementById('group-dibs');
      if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }, 100);
  };

  const handleContributionChange = (amount: number) => {
    setPendingContribution(amount);
  };

  const handleValidationError = useCallback((message: string | null) => {
    // Only show toast if error changed (to avoid spamming)
    if (message && message !== lastErrorRef.current) {
      notifications.error(message);
    }
    lastErrorRef.current = message;
  }, []);

  const handleSaveContribution = async () => {
    if (pendingContribution === null) return;

    try {
      await setContribution.mutateAsync({
        itemId,
        amount: pendingContribution,
      });
      setPendingContribution(null);
      onSuccess();
    } catch (error) {
      console.error('Failed to update contribution:', error);
    }
  };

  const handleToggleSettled = async (participantUserId: string, currentlySettled: boolean) => {
    try {
      await markSettled.mutateAsync({
        itemId,
        participantUserId,
        settled: !currentlySettled,
      });
      onSuccess();
    } catch (error) {
      console.error('Failed to toggle settled status:', error);
    }
  };

  const handleTogglePaid = async (currentlyPaid: boolean) => {
    try {
      await markPaid.mutateAsync({
        itemId,
        paid: !currentlyPaid,
      });
      onSuccess();
    } catch (error) {
      console.error('Failed to toggle paid status:', error);
    }
  };

  const handleDisband = async () => {
    try {
      await disbandGroupDib.mutateAsync({ itemId });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to disband group dib:', error);
    }
  };

  const handleLeave = async () => {
    try {
      await leaveGroupDib.mutateAsync({ itemId });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to leave group dib:', error);
    }
  };

  if (!isOpen || !groupDibDetails) return null;

  const price = groupDibDetails.itemPrice;
  const yourContribution = pendingContribution ?? groupDibDetails.yourContribution;
  const hasPendingChanges = pendingContribution !== null;

  // Calculate othersTotal - when pending, it's the remaining amount split among others
  const otherCount = groupDibDetails.currentParticipants - 1;
  const othersTotal = price - yourContribution;

  // Validation: check if pending contribution is valid
  // Min: user's calculated minimum (what they'd pay if unlocked)
  // Max: full price (you can cover everything if you want, reducing others' shares)
  const minContribution = groupDibDetails.yourMinContribution;
  const maxContribution = price;
  const isContributionValid = yourContribution >= minContribution && yourContribution <= maxContribution;

  return (
    <div className="modal modal-open px-4">
      <div className="modal-box relative max-h-[80vh] overflow-x-hidden overflow-y-visible p-0 max-w-lg w-full">
        {/* Custom scrollbar track */}
        {hasOverflow && (
          <div
            ref={trackRef}
            className="absolute right-1 top-1 bottom-1 w-2 rounded-full bg-base-300 z-10 pointer-events-none"
            aria-hidden="true"
          >
            <div
              ref={thumbRef}
              className="absolute right-0 w-2 rounded-full bg-primary will-change-transform"
              style={{ top: 0 }}
            />
          </div>
        )}
        {/* Scrollable content */}
        <div ref={contentRef} className="overflow-y-auto max-h-[80vh] p-4 sm:p-6 scrollbar-none">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Group Dib Details
            </h2>
            <button onClick={onClose} className="btn btn-ghost btn-sm btn-circle">
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Payment methods banner */}
          {!hasPaymentMethods && (
            <div className="flex items-start gap-2 text-sm bg-warning/10 text-warning rounded-lg p-3 mb-4">
              <DollarSign className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <span>Set up your payment handles so others know how to pay you. </span>
                <button
                  onClick={handleGoToPaymentSettings}
                  className="link link-warning font-medium"
                >
                  Go to settings
                </button>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {/* Item info */}
            <div className="bg-base-200 rounded-lg p-3 overflow-hidden">
              <div className="flex items-center justify-between gap-4">
                <p className="font-medium truncate min-w-0">{itemName}</p>
                {price > 0 && (
                  <div className="text-right shrink-0">
                    <p className="text-lg font-bold">${price.toFixed(2)}</p>
                    <p className="text-xs text-base-content/50">total</p>
                  </div>
                )}
              </div>
              {/* Recipient info */}
              {groupDibDetails.recipient && (
                <div className="flex items-center gap-2 mt-2 pt-2 border-t border-base-300">
                  <div className="w-5 h-5 rounded-full bg-base-300 flex items-center justify-center text-xs overflow-hidden shrink-0">
                    {groupDibDetails.recipient.avatarUrl ? (
                      <img src={groupDibDetails.recipient.avatarUrl} alt="" className="w-full h-full object-cover" />
                    ) : (
                      (groupDibDetails.recipient.displayName || '?').charAt(0).toUpperCase()
                    )}
                  </div>
                  <span className="text-xs text-base-content/60">
                    For <span className="font-medium text-base-content">{groupDibDetails.recipient.displayName || 'Unknown'}</span>
                  </span>
                </div>
              )}
            </div>

            {/* How this works - expandable card */}
            <div className="border border-base-300 rounded-xl overflow-hidden">
              <button
                onClick={() => setIsHowItWorksExpanded(!isHowItWorksExpanded)}
                className="w-full flex items-center justify-between p-3 hover:bg-base-200/50 transition-colors"
              >
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-base-content/40" />
                  <span className="text-sm text-base-content/70">How does this work?</span>
                </div>
                <ChevronDown
                  className={`h-4 w-4 text-base-content/40 transition-transform duration-200 ${
                    isHowItWorksExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
              <div
                className={`grid transition-all duration-200 ease-out ${
                  isHowItWorksExpanded ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
                }`}
              >
                <div className="overflow-hidden">
                  <div className="px-3 pb-3 pt-1 border-t border-base-300/50">
                    <div className="space-y-3">
                      <div className="flex gap-3 items-baseline">
                        <span className="text-xs font-semibold text-primary w-4 shrink-0">1.</span>
                        <p className="text-sm">
                          <span className="font-medium">Split evenly</span>
                          <span className="text-base-content/60"> — everyone starts with an equal share</span>
                        </p>
                      </div>
                      <div className="flex gap-3 items-baseline">
                        <span className="text-xs font-semibold text-primary w-4 shrink-0">2.</span>
                        <p className="text-sm">
                          <span className="font-medium">Chip in more</span>
                          <span className="text-base-content/60"> — drag the handle to increase your share</span>
                        </p>
                      </div>
                      <div className="flex gap-3 items-baseline">
                        <span className="text-xs font-semibold text-primary w-4 shrink-0">3.</span>
                        <p className="text-sm">
                          <span className="font-medium">Auto-adjust</span>
                          <span className="text-base-content/60"> — if someone leaves, shares scale up</span>
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Pie chart and participants side by side */}
            {price > 0 && (
              <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-start">
                {/* Interactive pie chart */}
                <div className="shrink-0 mx-auto sm:mx-0">
                  <ContributionPieChart
                    totalPrice={price}
                    yourContribution={yourContribution}
                    othersTotal={othersTotal}
                    onContributionChange={handleContributionChange}
                    onValidationError={handleValidationError}
                    isInteractive={groupDibDetails.currentParticipants > 1}
                    size="sm"
                    minContribution={minContribution}
                  />
                </div>

                {/* Participants list */}
                <div className="flex-1 min-w-0 w-full">
                  <h3 className="font-medium mb-2 text-sm">
                    Participants ({groupDibDetails.currentParticipants})
                  </h3>
                  <div className="grid grid-cols-1 [@media(min-width:400px)]:grid-cols-2 [@media(min-width:640px)]:grid-cols-1 gap-1.5">
                    {/* Calculate contributions and sort by amount descending */}
                    {groupDibDetails.participants
                      .map((p) => {
                        // Calculate display contribution based on pending changes
                        let displayContribution: number;
                        if (p.isCurrentUser) {
                          displayContribution = pendingContribution !== null
                            ? pendingContribution
                            : p.contributionAmount;
                        } else if (pendingContribution !== null) {
                          const otherCount = groupDibDetails.currentParticipants - 1;
                          const remainingForOthers = price - pendingContribution;
                          displayContribution = otherCount > 0 ? remainingForOthers / otherCount : 0;
                        } else {
                          displayContribution = p.contributionAmount;
                        }
                        return { ...p, displayContribution };
                      })
                      .sort((a, b) => b.displayContribution - a.displayContribution)
                      .map((p) => {
                        const percentage = price > 0 ? Math.round((p.displayContribution / price) * 100) : 0;
                        return (
                          <div
                            key={p.userId}
                            className="flex items-center justify-between bg-base-200 rounded-lg p-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-7 h-7 rounded-full bg-base-300 flex items-center justify-center text-xs overflow-hidden shrink-0">
                                {p.avatarUrl ? (
                                  <img src={p.avatarUrl} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  (p.displayName || '?').charAt(0).toUpperCase()
                                )}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="font-medium text-xs flex items-center gap-1">
                                  <span className="truncate">
                                    {p.displayName || 'Unknown'}
                                    {p.isCurrentUser && <span className="text-primary"> (you)</span>}
                                    {p.type === 'GROUP_INITIATOR' && (
                                      <span className="text-secondary"> (org)</span>
                                    )}
                                  </span>
                                  {/* Payment methods icon with popover */}
                                  {p.paymentMethods && (p.paymentMethods.venmo || p.paymentMethods.paypal || p.paymentMethods.zelle || p.paymentMethods.cashapp) && (
                                    <PaymentMethodsPopover paymentMethods={p.paymentMethods} />
                                  )}
                                </div>
                                <div className="text-xs text-base-content/60">
                                  ${Math.round(p.displayContribution)} <span className="text-base-content/40">({percentage}%)</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              {/* Participant can mark themselves as paid */}
                              {!isInitiator && p.isCurrentUser && (
                                <label className="flex items-center gap-1 cursor-pointer">
                                  <span className="text-xs">I paid</span>
                                  <input
                                    type="checkbox"
                                    checked={p.participantPurchased}
                                    onChange={() => handleTogglePaid(p.participantPurchased)}
                                    className="checkbox checkbox-xs checkbox-primary"
                                    disabled={markPaid.isPending}
                                  />
                                </label>
                              )}
                              {/* Initiator can mark participants as settled */}
                              {isInitiator && !p.isCurrentUser && (
                                <label className="flex items-center gap-1 cursor-pointer">
                                  <span className="text-xs">Settled</span>
                                  <input
                                    type="checkbox"
                                    checked={p.participantSettled}
                                    onChange={() => handleToggleSettled(p.userId, p.participantSettled)}
                                    className="checkbox checkbox-xs checkbox-success"
                                    disabled={markSettled.isPending}
                                  />
                                </label>
                              )}
                              {/* Show badges for participants to see their status */}
                              {!isInitiator && !p.isCurrentUser && p.participantPurchased && (
                                <span className="badge badge-primary badge-xs">Paid</span>
                              )}
                              {!isInitiator && p.participantSettled && (
                                <span className="badge badge-success badge-xs">Settled</span>
                              )}
                              {/* Show settled badge for initiator's own row */}
                              {isInitiator && p.isCurrentUser && p.participantSettled && (
                                <span className="badge badge-success badge-xs">Settled</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>
            )}

            {/* Deadline info */}
            {groupDibDetails.deadline && (
              <div className="flex items-center gap-2 text-sm text-base-content/70">
                <span>Deadline:</span>
                <span>{new Date(groupDibDetails.deadline).toLocaleDateString()}</span>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-between gap-2 mt-6">
            <div>
              {isInitiator ? (
                <button
                  onClick={() => setShowDisbandConfirm(true)}
                  className="btn btn-error btn-outline btn-sm"
                >
                  Disband
                </button>
              ) : (
                <button
                  onClick={() => setShowLeaveConfirm(true)}
                  className="btn btn-warning btn-outline btn-sm"
                >
                  Leave
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={onClose} className="btn btn-ghost">
                Cancel
              </button>
              {hasPendingChanges && (
                <button
                  onClick={handleSaveContribution}
                  disabled={setContribution.isPending || !isContributionValid}
                  className="btn btn-primary"
                >
                  {setContribution.isPending ? (
                    <span className="loading loading-spinner loading-sm"></span>
                  ) : (
                    'Save'
                  )}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}>
        <button>close</button>
      </div>

      {/* Disband Confirmation Modal */}
      {showDisbandConfirm && (
        <div className="modal modal-open z-60 px-4">
          <div className="modal-box max-w-sm w-full">
            <h3 className="font-bold text-lg text-error">Disband Group Dib?</h3>
            <p className="py-4 text-base-content/80">
              This will remove the group dib for <strong>{itemName}</strong> and notify all participants. This action cannot be undone.
            </p>
            <div className="modal-action">
              <button
                onClick={() => setShowDisbandConfirm(false)}
                className="btn btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={handleDisband}
                disabled={disbandGroupDib.isPending}
                className="btn btn-error"
              >
                {disbandGroupDib.isPending ? (
                  <span className="loading loading-spinner loading-sm"></span>
                ) : (
                  'Disband'
                )}
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setShowDisbandConfirm(false)}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Leave Confirmation Modal */}
      {showLeaveConfirm && (
        <div className="modal modal-open z-60 px-4">
          <div className="modal-box max-w-sm w-full">
            <h3 className="font-bold text-lg text-warning">Leave Group Dib?</h3>
            <p className="py-4 text-base-content/80">
              Are you sure you want to leave the group dib for <strong>{itemName}</strong>? The remaining participants' shares will increase to cover your portion.
            </p>
            <div className="modal-action">
              <button
                onClick={() => setShowLeaveConfirm(false)}
                className="btn btn-ghost"
              >
                Cancel
              </button>
              <button
                onClick={handleLeave}
                disabled={leaveGroupDib.isPending}
                className="btn btn-warning"
              >
                {leaveGroupDib.isPending ? (
                  <span className="loading loading-spinner loading-sm"></span>
                ) : (
                  'Leave'
                )}
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setShowLeaveConfirm(false)}>
            <button>close</button>
          </div>
        </div>
      )}
    </div>
  );
}
