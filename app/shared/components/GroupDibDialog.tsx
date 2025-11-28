'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Users, AlertTriangle, Info, Settings, Lock, Unlock } from 'lucide-react';
import { trpc } from '../../lib/trpc/client';
import { ContributionPieChart } from './group-dib';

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
  const [useFixedContribution, setUseFixedContribution] = useState(false);
  const [fixedAmount, setFixedAmount] = useState('');
  const [hasDeadline, setHasDeadline] = useState(false);
  const [deadline, setDeadline] = useState('');

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setUseFixedContribution(false);
      setFixedAmount('');
      setHasDeadline(false);
      setDeadline('');
    }
  }, [isOpen]);

  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const startGroupDib = trpc.dib.startGroupDib.useMutation();

  const price = Number(itemPrice) || 0;
  const parsedFixedAmount = parseFloat(fixedAmount) || 0;
  const yourContribution = useFixedContribution ? parsedFixedAmount : price;
  const available = price - yourContribution;

  const handleSubmit = async () => {
    try {
      await startGroupDib.mutateAsync({
        itemId,
        fixedContribution: useFixedContribution && parsedFixedAmount > 0 ? parsedFixedAmount : undefined,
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
                  yourContribution={yourContribution}
                  othersTotal={0}
                  isYourContributionLocked={useFixedContribution}
                  isInteractive={false}
                  size="sm"
                />
              </div>
            )}

            {/* Fixed contribution option (only for priced items) */}
            {price > 0 && (
              <div className="space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useFixedContribution}
                    onChange={(e) => {
                      setUseFixedContribution(e.target.checked);
                      if (!e.target.checked) {
                        setFixedAmount('');
                      }
                    }}
                    className="checkbox checkbox-sm"
                  />
                  <div>
                    <span className="text-sm font-medium flex items-center gap-1">
                      <Lock className="h-3.5 w-3.5" />
                      Lock my contribution
                    </span>
                    <p className="text-xs text-base-content/60">Set a fixed amount instead of equal split</p>
                  </div>
                </label>

                {useFixedContribution && (
                  <div className="join w-full">
                    <span className="join-item btn btn-disabled">$</span>
                    <input
                      type="number"
                      placeholder="Enter amount"
                      value={fixedAmount}
                      onChange={(e) => setFixedAmount(e.target.value)}
                      className="join-item input input-bordered flex-1"
                      min="1"
                      max={price}
                      step="0.01"
                    />
                  </div>
                )}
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
              disabled={startGroupDib.isPending || (useFixedContribution && (!parsedFixedAmount || parsedFixedAmount <= 0))}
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
  const [useFixedContribution, setUseFixedContribution] = useState(false);
  const [fixedAmount, setFixedAmount] = useState('');

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setUseFixedContribution(false);
      setFixedAmount('');
    }
  }, [isOpen]);

  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const joinGroupDib = trpc.dib.joinGroupDib.useMutation();

  const price = Number(itemPrice) || 0;
  const estimatedShare = Number(shareAmount) || 0;
  const parsedFixedAmount = parseFloat(fixedAmount) || 0;
  const yourContribution = useFixedContribution ? parsedFixedAmount : estimatedShare;
  const available = Math.max(0, price - yourContribution - othersTotal);

  // Minimum is the equal share
  const minContribution = estimatedShare;
  // Maximum is remaining capacity
  const maxContribution = price - othersTotal;

  const handleJoin = async () => {
    try {
      await joinGroupDib.mutateAsync({
        itemId,
        fixedContribution: useFixedContribution && parsedFixedAmount > 0 ? parsedFixedAmount : undefined,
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
              {price > 0 && (
                <p className="text-sm text-base-content/70">${price.toFixed(2)} total</p>
              )}
            </div>

            {/* Pie chart showing breakdown */}
            {price > 0 && (
              <div className="flex justify-center">
                <ContributionPieChart
                  totalPrice={price}
                  yourContribution={yourContribution}
                  othersTotal={othersTotal}
                  isYourContributionLocked={useFixedContribution}
                  isInteractive={false}
                  size="sm"
                />
              </div>
            )}

            {/* Equal share info */}
            {estimatedShare > 0 && !useFixedContribution && (
              <div className="text-center py-2">
                <p className="text-sm text-base-content/70">Your equal share will be</p>
                <p className="text-2xl font-bold text-primary">${estimatedShare.toFixed(2)}</p>
              </div>
            )}

            {/* Fixed contribution option (only for priced items) */}
            {price > 0 && (
              <div className="space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useFixedContribution}
                    onChange={(e) => {
                      setUseFixedContribution(e.target.checked);
                      if (e.target.checked) {
                        setFixedAmount(estimatedShare.toFixed(2));
                      }
                    }}
                    className="checkbox checkbox-sm"
                  />
                  <div>
                    <span className="text-sm font-medium flex items-center gap-1">
                      <Lock className="h-3.5 w-3.5" />
                      Lock my contribution
                    </span>
                    <p className="text-xs text-base-content/60">
                      Set a fixed amount (min ${minContribution.toFixed(2)})
                    </p>
                  </div>
                </label>

                {useFixedContribution && (
                  <div className="join w-full">
                    <span className="join-item btn btn-disabled">$</span>
                    <input
                      type="number"
                      placeholder="Enter amount"
                      value={fixedAmount}
                      onChange={(e) => setFixedAmount(e.target.value)}
                      className="join-item input input-bordered flex-1"
                      min={minContribution}
                      max={maxContribution}
                      step="0.01"
                    />
                  </div>
                )}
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
              disabled={
                joinGroupDib.isPending ||
                (useFixedContribution && (parsedFixedAmount < minContribution || parsedFixedAmount > maxContribution))
              }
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
      isContributionLocked: boolean;
      participantSettled: boolean;
      isCurrentUser: boolean;
      type: string;
    }>;
    dynamicEqualShare: number;
    lockedTotal: number;
    totalAllocated: number;
    remainingCapacity: number;
    isGroupFull: boolean;
    yourContribution: number;
    othersTotal: number;
    isYourContributionLocked: boolean;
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
  const [pendingContribution, setPendingContribution] = useState<{ amount: number; isLocked: boolean } | null>(null);

  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const setContribution = trpc.dib.setContribution.useMutation();
  const markSettled = trpc.dib.markParticipantSettled.useMutation();
  const disbandGroupDib = trpc.dib.disbandGroupDib.useMutation();

  const handleContributionChange = (amount: number, isLocked: boolean) => {
    setPendingContribution({ amount, isLocked });
  };

  const handleSaveContribution = async () => {
    if (!pendingContribution) return;

    try {
      await setContribution.mutateAsync({
        itemId,
        amount: pendingContribution.isLocked ? pendingContribution.amount : undefined,
        isLocked: pendingContribution.isLocked,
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

  const handleDisband = async () => {
    try {
      await disbandGroupDib.mutateAsync({ itemId });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to disband group dib:', error);
    }
  };

  if (!isOpen || !groupDibDetails) return null;

  const price = groupDibDetails.itemPrice;
  const yourContribution = pendingContribution?.amount ?? groupDibDetails.yourContribution;
  const isYourContributionLocked = pendingContribution?.isLocked ?? groupDibDetails.isYourContributionLocked;
  const hasPendingChanges = pendingContribution !== null;

  return (
    <div className="modal modal-open px-4">
      <div className="modal-box relative max-h-[80vh] overflow-hidden p-0 max-w-lg w-full">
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
              <Settings className="h-5 w-5" />
              Group Dib Details
            </h2>
            <button onClick={onClose} className="btn btn-ghost btn-sm btn-circle">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="space-y-4">
            {/* Item info */}
            <div className="bg-base-200 rounded-lg p-3">
              <p className="font-medium truncate">{itemName}</p>
              <p className="text-sm text-base-content/70">
                {groupDibDetails.currentParticipants} participant{groupDibDetails.currentParticipants !== 1 ? 's' : ''}
                {groupDibDetails.isGroupFull && <span className="text-success ml-2">(Full)</span>}
              </p>
            </div>

            {/* Interactive pie chart */}
            {price > 0 && (
              <div className="flex justify-center">
                <ContributionPieChart
                  totalPrice={price}
                  yourContribution={yourContribution}
                  othersTotal={groupDibDetails.othersTotal}
                  isYourContributionLocked={isYourContributionLocked}
                  onContributionChange={handleContributionChange}
                  isInteractive={true}
                  size="md"
                  minContribution={Math.max(1, groupDibDetails.dynamicEqualShare * 0.5)}
                />
              </div>
            )}

            {/* Save button for contribution changes */}
            {hasPendingChanges && (
              <div className="flex justify-center">
                <button
                  onClick={handleSaveContribution}
                  disabled={setContribution.isPending}
                  className="btn btn-primary btn-sm"
                >
                  {setContribution.isPending ? (
                    <span className="loading loading-spinner loading-xs"></span>
                  ) : (
                    'Save Contribution'
                  )}
                </button>
              </div>
            )}

            {/* Participants list */}
            <div>
              <h3 className="font-medium mb-2">Participants</h3>
              <div className="space-y-2">
                {groupDibDetails.participants.map((p) => (
                  <div
                    key={p.userId}
                    className="flex items-center justify-between bg-base-200 rounded-lg p-2"
                  >
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-base-300 flex items-center justify-center text-sm overflow-hidden">
                        {p.avatarUrl ? (
                          <img src={p.avatarUrl} alt="" className="w-full h-full object-cover" />
                        ) : (
                          (p.displayName || '?').charAt(0).toUpperCase()
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm flex items-center gap-1">
                          {p.displayName || 'Unknown'}
                          {p.isCurrentUser && <span className="text-xs text-primary">(you)</span>}
                          {p.type === 'GROUP_INITIATOR' && (
                            <span className="text-xs text-secondary">(organizer)</span>
                          )}
                        </p>
                        <p className="text-xs text-base-content/60 flex items-center gap-1">
                          ${Number(p.contributionAmount).toFixed(2)}
                          {p.isContributionLocked ? (
                            <span title="Fixed amount"><Lock className="h-3 w-3 text-primary" /></span>
                          ) : (
                            <span title="Equal split"><Unlock className="h-3 w-3 text-base-content/40" /></span>
                          )}
                        </p>
                      </div>
                    </div>
                    {isInitiator && !p.isCurrentUser && (
                      <label className="flex items-center gap-2 cursor-pointer">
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
                    {!isInitiator && p.participantSettled && (
                      <span className="badge badge-success badge-xs">Settled</span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Summary */}
            <div className="bg-base-200 rounded-lg p-3 space-y-1">
              <div className="flex justify-between text-sm">
                <span>Total price:</span>
                <span>${price.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Allocated:</span>
                <span>${groupDibDetails.totalAllocated.toFixed(2)}</span>
              </div>
              {groupDibDetails.remainingCapacity > 0 && (
                <div className="flex justify-between text-sm text-base-content/60">
                  <span>Remaining (for new joiners):</span>
                  <span>${groupDibDetails.remainingCapacity.toFixed(2)}</span>
                </div>
              )}
              {groupDibDetails.dynamicEqualShare > 0 && (
                <div className="flex justify-between text-sm text-info">
                  <span>Current equal share:</span>
                  <span>${groupDibDetails.dynamicEqualShare.toFixed(2)}</span>
                </div>
              )}
            </div>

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
              {isInitiator && (
                <button
                  onClick={() => setShowDisbandConfirm(true)}
                  className="btn btn-error btn-outline btn-sm"
                >
                  Disband
                </button>
              )}
            </div>
            <button onClick={onClose} className="btn btn-ghost">
              Close
            </button>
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
    </div>
  );
}
