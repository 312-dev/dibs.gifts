'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { X, Users, AlertTriangle, Info, Settings } from 'lucide-react';
import { trpc } from '../../lib/trpc/client';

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
  groupMemberCount,
  onSuccess,
}: StartGroupDibDialogProps) {
  const [targetParticipants, setTargetParticipants] = useState(2);
  const [preset, setPreset] = useState<'even' | 'cover_more'>('even');
  const [allowFlexibleContributions, setAllowFlexibleContributions] = useState(false);
  const [hasDeadline, setHasDeadline] = useState(false);
  const [deadline, setDeadline] = useState('');

  // Reset form when dialog opens
  useEffect(() => {
    if (isOpen) {
      setTargetParticipants(2);
      setPreset('even');
      setAllowFlexibleContributions(false);
      setHasDeadline(false);
      setDeadline('');
    }
  }, [isOpen]);

  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const startGroupDib = trpc.dib.startGroupDib.useMutation();

  const price = Number(itemPrice) || 0;
  const baseShare = price > 0 ? price / targetParticipants : 0;
  const initiatorShare = preset === 'cover_more' ? baseShare * 1.5 : baseShare;
  const showMemberWarning = targetParticipants > groupMemberCount;

  const handleSubmit = async () => {
    try {
      await startGroupDib.mutateAsync({
        itemId,
        targetParticipants,
        preset,
        allowFlexibleContributions,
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

            {/* Participant count */}
            <div>
              <label className="label">
                <span className="label-text font-medium">How many people will split this?</span>
              </label>
              <input
                type="range"
                min="2"
                max="20"
                value={targetParticipants}
                onChange={(e) => setTargetParticipants(Number(e.target.value))}
                className="range range-primary w-full"
              />
              <div className="flex justify-between text-sm mt-1">
                <span>2</span>
                <span className="font-bold text-primary">{targetParticipants} people</span>
                <span>20</span>
              </div>
              {showMemberWarning && (
                <div className="alert alert-warning mt-2 py-2">
                  <AlertTriangle className="h-4 w-4" />
                  <span className="text-sm">
                    Your group only has {groupMemberCount} members
                  </span>
                </div>
              )}
            </div>

            {/* Split preset */}
            <div>
              <label className="label">
                <span className="label-text font-medium">How should we split it?</span>
              </label>
              <div className="flex gap-2">
                <button
                  onClick={() => setPreset('even')}
                  className={`flex-1 btn btn-sm ${preset === 'even' ? 'btn-primary' : 'btn-ghost border border-base-300'}`}
                >
                  Split evenly
                </button>
                <button
                  onClick={() => setPreset('cover_more')}
                  className={`flex-1 btn btn-sm ${preset === 'cover_more' ? 'btn-primary' : 'btn-ghost border border-base-300'}`}
                >
                  I'll cover more
                </button>
              </div>
            </div>

            {/* Cost breakdown */}
            {price > 0 && (
              <div className="bg-base-200 rounded-lg p-4 space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm">Your share:</span>
                  <span className="font-bold text-lg">${initiatorShare.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-base-content/70">
                  <span>Others each pay:</span>
                  <span>${(preset === 'cover_more' ? (price - initiatorShare) / (targetParticipants - 1) : baseShare).toFixed(2)}</span>
                </div>
                <div className="divider my-1"></div>
                <div className="flex items-start gap-2 text-xs text-warning">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>
                    If others don't join, you could pay up to ${price.toFixed(2)}
                  </span>
                </div>
              </div>
            )}

            {/* Options */}
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={allowFlexibleContributions}
                  onChange={(e) => setAllowFlexibleContributions(e.target.checked)}
                  className="checkbox checkbox-sm"
                />
                <div>
                  <span className="text-sm font-medium">Allow flexible contributions</span>
                  <p className="text-xs text-base-content/60">Let participants adjust their share</p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hasDeadline}
                  onChange={(e) => setHasDeadline(e.target.checked)}
                  className="checkbox checkbox-sm"
                />
                <div className="flex-1">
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

            {/* Info about spending distribution */}
            <div className="flex items-start gap-2 text-xs text-info bg-info/10 rounded-lg p-3">
              <Info className="h-4 w-4 shrink-0 mt-0.5" />
              <span>
                Your spending distribution will only show your intended portion, not the full price.
              </span>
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
  shareAmount: number | null;
  onSuccess: () => void;
}

export function JoinGroupDibDialog({
  isOpen,
  onClose,
  itemId,
  itemName,
  shareAmount,
  onSuccess,
}: JoinGroupDibDialogProps) {
  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const joinGroupDib = trpc.dib.joinGroupDib.useMutation();

  const handleJoin = async () => {
    try {
      await joinGroupDib.mutateAsync({ itemId });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to join group dib:', error);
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

            {shareAmount != null && Number(shareAmount) > 0 && (
              <div className="text-center py-4">
                <p className="text-sm text-base-content/70">Your share will be</p>
                <p className="text-3xl font-bold text-primary">${Number(shareAmount).toFixed(2)}</p>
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
                The group dib initiator will be notified that you left.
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
    targetParticipants?: number;
    currentParticipants: number;
    allowFlexibleContributions: boolean;
    deadline?: Date | null;
    participants: Array<{
      userId: string;
      displayName: string | null;
      avatarUrl: string | null;
      contributionAmount: number;
      participantSettled: boolean;
      isCurrentUser: boolean;
      type: string;
    }>;
    baseShare: number;
    unallocated: number;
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
  const [targetParticipants, setTargetParticipants] = useState(
    groupDibDetails?.targetParticipants ?? 2
  );
  const [allowFlexible, setAllowFlexible] = useState(
    groupDibDetails?.allowFlexibleContributions ?? false
  );
  const [showDisbandConfirm, setShowDisbandConfirm] = useState(false);

  const { contentRef, thumbRef, trackRef, hasOverflow } = useModalScrollbar(isOpen);
  const updateSettings = trpc.dib.updateGroupDibSettings.useMutation();
  const markSettled = trpc.dib.markParticipantSettled.useMutation();
  const disbandGroupDib = trpc.dib.disbandGroupDib.useMutation();

  const handleSave = async () => {
    try {
      await updateSettings.mutateAsync({
        itemId,
        targetParticipants,
        allowFlexibleContributions: allowFlexible,
      });
      onSuccess();
      onClose();
    } catch (error) {
      console.error('Failed to update settings:', error);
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

  const hasCustomContributions = groupDibDetails.participants.some(
    (p) => p.type !== 'GROUP_INITIATOR' && Math.abs(Number(p.contributionAmount) - Number(groupDibDetails.baseShare)) > 0.01
  );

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
              <Settings className="h-5 w-5" />
              Group Dib Settings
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
                {groupDibDetails.currentParticipants}/{groupDibDetails.targetParticipants ?? '∞'} participants
              </p>
            </div>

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
                      <div className="w-8 h-8 rounded-full bg-base-300 flex items-center justify-center text-sm">
                        {p.avatarUrl ? (
                          <img src={p.avatarUrl} alt="" className="w-full h-full rounded-full" />
                        ) : (
                          (p.displayName || '?').charAt(0).toUpperCase()
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-sm">
                          {p.displayName || 'Unknown'}
                          {p.isCurrentUser && <span className="text-xs text-primary ml-1">(you)</span>}
                          {p.type === 'GROUP_INITIATOR' && (
                            <span className="text-xs text-secondary ml-1">(organizer)</span>
                          )}
                        </p>
                        <p className="text-xs text-base-content/60">
                          ${Number(p.contributionAmount).toFixed(2)}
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
                  </div>
                ))}
              </div>
            </div>

            {/* Settings - only for initiator */}
            {isInitiator && (
              <>
                <div className="divider">Settings</div>

                {/* Target participants */}
                <div>
                  <label className="label">
                    <span className="label-text font-medium">Target participants</span>
                  </label>
                  <input
                    type="number"
                    min={groupDibDetails.currentParticipants}
                    max={20}
                    value={targetParticipants}
                    onChange={(e) => setTargetParticipants(Number(e.target.value))}
                    className="input input-bordered w-full"
                  />
                  <p className="text-xs text-base-content/60 mt-1">
                    Cannot be less than current participants ({groupDibDetails.currentParticipants})
                  </p>
                </div>

                {/* Flexible contributions */}
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={allowFlexible}
                    onChange={(e) => setAllowFlexible(e.target.checked)}
                    className="checkbox"
                    disabled={hasCustomContributions && allowFlexible}
                  />
                  <div>
                    <span className="font-medium">Allow flexible contributions</span>
                    {hasCustomContributions && allowFlexible && (
                      <p className="text-xs text-warning">
                        Cannot disable - participants have customized amounts
                      </p>
                    )}
                  </div>
                </label>
              </>
            )}

            {/* Summary */}
            <div className="bg-base-200 rounded-lg p-3 space-y-1">
              <div className="flex justify-between text-sm">
                <span>Total price:</span>
                <span>${Number(groupDibDetails.itemPrice).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Allocated:</span>
                <span>${(Number(groupDibDetails.itemPrice) - Number(groupDibDetails.unallocated)).toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-sm text-warning">
                <span>Unallocated:</span>
                <span>${Number(groupDibDetails.unallocated).toFixed(2)}</span>
              </div>
            </div>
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
            <div className="flex gap-2">
              <button onClick={onClose} className="btn btn-ghost">
                Close
              </button>
              {isInitiator && (
                <button
                  onClick={handleSave}
                  disabled={updateSettings.isPending}
                  className="btn btn-primary"
                >
                  {updateSettings.isPending ? (
                    <span className="loading loading-spinner loading-sm"></span>
                  ) : (
                    'Save Settings'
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
    </div>
  );
}
