'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Users, AlertTriangle, Info, Settings, ChevronDown, HelpCircle } from 'lucide-react';
import { trpc } from '../../lib/trpc/client';
import { ContributionPieChart } from './group-dib';
import { notifications } from '../lib/toast';

// Custom scrollbar hook for modals
function useModalScrollbar(isOpen: boolean) {
  const contentRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);
  const rafRef = useRef<number | null>(null);

  const updateThumbPosition = useCallback(() => {
    const el = contentRef.current;
    const thumb = thumbRef.current;
    const track = trackRef.current;
    if (!el || !thumb || !track) return;

    const trackHeight = track.clientHeight;
    const thumbHeight = Math.max((el.clientHeight / el.scrollHeight) * trackHeight, 30);
    const scrollableHeight = el.scrollHeight - el.clientHeight;
    const scrollProgress = scrollableHeight > 0 ? el.scrollTop / scrollableHeight : 0;
    const thumbTop = scrollProgress * (trackHeight - thumbHeight);

    thumb.style.height = `${thumbHeight}px`;
    thumb.style.transform = `translateY(${thumbTop}px)`;
  }, []);

  const checkOverflow = useCallback(() => {
    const el = contentRef.current;
    if (!el) return;

    const overflow = el.scrollHeight > el.clientHeight;
    setHasOverflow(overflow);

    if (overflow) {
      requestAnimationFrame(updateThumbPosition);
    }
  }, [updateThumbPosition]);

  const handleScroll = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = requestAnimationFrame(updateThumbPosition);
  }, [updateThumbPosition]);

  useEffect(() => {
    if (!isOpen) return;

    const el = contentRef.current;
    if (!el) return;

    checkOverflow();
    el.addEventListener('scroll', handleScroll, { passive: true });

    const resizeObserver = new ResizeObserver(checkOverflow);
    resizeObserver.observe(el);

    return () => {
      el.removeEventListener('scroll', handleScroll);
      resizeObserver.disconnect();
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, [isOpen, checkOverflow, handleScroll]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  return { contentRef, thumbRef, trackRef, hasOverflow };
}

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
  onSuccess,
}: JoinGroupDibDialogProps) {
  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const joinGroupDib = trpc.dib.joinGroupDib.useMutation();

  const price = Number(itemPrice) || 0;
  const estimatedShare = Number(shareAmount) || 0;

  const handleJoin = async () => {
    try {
      await joinGroupDib.mutateAsync({
        itemId,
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

            {/* Pie chart showing breakdown */}
            {price > 0 && (
              <div className="flex justify-center">
                <ContributionPieChart
                  totalPrice={price}
                  yourContribution={estimatedShare}
                  othersTotal={othersTotal}
                  isInteractive={false}
                  size="sm"
                />
              </div>
            )}

            {/* Equal share info */}
            {estimatedShare > 0 && (
              <div className="text-center py-2">
                <p className="text-sm text-base-content/70 mb-1">Your share will be</p>
                <div className="flex flex-col items-center">
                  <div className="flex items-center justify-center gap-3">
                    <p className="text-2xl font-bold text-primary tabular-nums">${estimatedShare.toFixed(2)}</p>
                    <span className="text-lg text-base-content/40 self-end pb-0.5">/</span>
                  </div>
                  <p className="text-xl font-semibold tabular-nums">${price.toFixed(2)}</p>
                </div>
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

interface GroupDibSettingsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  itemId: string;
  itemName: string;
  groupDibDetails: {
    currentParticipants: number;
    deadline?: Date | null;
    participants: Array<{
      userId: string;
      displayName: string | null;
      avatarUrl: string | null;
      contributionAmount: number;
      participantPurchased: boolean;
      participantSettled: boolean;
      isCurrentUser: boolean;
      type: string;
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

  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const setContribution = trpc.dib.setContribution.useMutation();
  const markSettled = trpc.dib.markParticipantSettled.useMutation();
  const markPaid = trpc.dib.markParticipantPaid.useMutation();
  const disbandGroupDib = trpc.dib.disbandGroupDib.useMutation();
  const leaveGroupDib = trpc.dib.leaveGroupDib.useMutation();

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
      <div className="modal-box relative max-h-[80vh] overflow-visible p-0 max-w-lg w-full">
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

          <div className="space-y-4">
            {/* Item info */}
            <div className="bg-base-200 rounded-lg p-3 flex items-center justify-between">
              <p className="font-medium truncate">{itemName}</p>
              {price > 0 && (
                <div className="text-right">
                  <p className="text-lg font-bold">${price.toFixed(2)}</p>
                  <p className="text-xs text-base-content/50">total</p>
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
                              <div className="min-w-0">
                                <p className="font-medium text-xs flex items-center gap-1 truncate">
                                  {p.displayName || 'Unknown'}
                                  {p.isCurrentUser && <span className="text-primary">(you)</span>}
                                  {p.type === 'GROUP_INITIATOR' && (
                                    <span className="text-secondary">(org)</span>
                                  )}
                                </p>
                                <p className="text-xs text-base-content/60">
                                  ${Math.round(p.displayContribution)} <span className="text-base-content/40">({percentage}%)</span>
                                </p>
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
