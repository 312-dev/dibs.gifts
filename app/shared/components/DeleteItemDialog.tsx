'use client';

import { useMemo } from 'react';
import { Modal, Stack, Text, Group, Button, Avatar } from '@/shared/ui';
import { AlertTriangle, Eye } from 'lucide-react';

export interface RevealedDibber {
  id: string;
  displayName: string;
  avatarUrl?: string | null;
  quantity: number;
  type: string;
}

export interface DeleteItemData {
  id: string;
  name: string;
  dibs?: Array<{
    type?: string;
    status?: string;
    purchased?: boolean;
    participantPurchased?: boolean;
    user?: { email?: string };
  }>;
}

export interface DeleteItemDialogProps {
  // Dialog visibility
  isOpen: boolean;
  onClose: () => void;

  // Item data
  item: DeleteItemData | null;

  // Acknowledgment state
  acknowledged: boolean;
  onAcknowledgedChange: (acknowledged: boolean) => void;

  // Reveal dibbers state
  dibbersRevealed: boolean;
  revealedDibbers: RevealedDibber[];
  showRevealConfirm: boolean;
  onOpenRevealConfirm: () => void;
  onCloseRevealConfirm: () => void;
  onRevealDibbers: () => Promise<void>;
  isRevealingDibbers: boolean;

  // Delete action
  onDelete: () => Promise<void>;
  isDeleting: boolean;
}

export function DeleteItemDialog({
  isOpen,
  onClose,
  item,
  acknowledged,
  onAcknowledgedChange,
  dibbersRevealed,
  revealedDibbers,
  showRevealConfirm,
  onOpenRevealConfirm,
  onCloseRevealConfirm,
  onRevealDibbers,
  isRevealingDibbers,
  onDelete,
  isDeleting,
}: DeleteItemDialogProps) {
  // Check if item has any purchased dibs
  const hasPurchasedDib = useMemo(() => {
    if (!item) return false;
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    return dibsArray.some((dib) => dib.purchased || dib.participantPurchased);
  }, [item]);

  // Check if item has any dibs at all
  const hasDibs = useMemo(() => {
    if (!item) return false;
    const dibsArray = Array.isArray(item.dibs) ? item.dibs : [];
    return dibsArray.length > 0;
  }, [item]);

  // Determine if delete button should be disabled
  const isDeleteDisabled = useMemo(() => {
    return (
      isDeleting ||
      hasPurchasedDib ||
      (hasDibs && !hasPurchasedDib && !acknowledged)
    );
  }, [isDeleting, hasPurchasedDib, hasDibs, acknowledged]);

  return (
    <>
      {/* Reveal Dibbers Confirmation Modal - higher z-index */}
      <Modal
        opened={showRevealConfirm}
        onClose={onCloseRevealConfirm}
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
            <Button variant="outline" onClick={onCloseRevealConfirm}>
              Cancel
            </Button>
            <Button
              onClick={onRevealDibbers}
              disabled={isRevealingDibbers}
              className="btn-warning"
            >
              {isRevealingDibbers ? 'Revealing...' : 'Yes, reveal'}
            </Button>
          </Group>
        </Stack>
      </Modal>

      {/* Delete Confirmation Dialog */}
      <Modal
        opened={isOpen}
        onClose={onClose}
        title="Delete Item"
      >
        <Stack gap="md">
          <Text size="sm" variant="muted">
            Are you sure you want to delete this item?
          </Text>

          <div className="py-4">
            <p className="text-sm">
              You are about to delete <strong>{item?.name}</strong>. This action cannot be
              undone.
            </p>

            {/* Show purchased error - blocks deletion entirely */}
            {hasDibs && hasPurchasedDib && (
              <div className="mt-4 rounded-lg border border-error/30 bg-error/10 p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-error flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="font-medium text-error">Cannot delete this item</p>
                    <p className="text-sm text-error/80 mt-1">
                      Someone has already purchased this item. Deleting it would cause
                      confusion and disappointment.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Show acknowledgment flow for dibbed but not purchased items */}
            {hasDibs && !hasPurchasedDib && !acknowledged && (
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
                      {!dibbersRevealed ? (
                        <>
                          <div className="flex items-center gap-2 blur-sm select-none pointer-events-none">
                            <div className="h-8 w-8 rounded-full bg-base-300" />
                            <span className="text-sm">Hidden Member Name</span>
                          </div>
                          <button
                            onClick={onOpenRevealConfirm}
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
                                <span className="text-xs text-base-content/60">
                                  (qty: {dibber.quantity})
                                </span>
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
                          checked={acknowledged}
                          onChange={(e) => onAcknowledgedChange(e.target.checked)}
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
            <Button variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={onDelete}
              disabled={isDeleteDisabled}
            >
              Delete Item
            </Button>
          </Group>
        </Stack>
      </Modal>
    </>
  );
}
