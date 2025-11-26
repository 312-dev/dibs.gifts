'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { Button, Card, Avatar, Badge } from '@/shared/ui';
import { notifications } from '@/shared/lib/toast';
import { useConfirmModal } from '@/shared/hooks/useConfirmModal';
import { Check, X, Users } from 'lucide-react';

interface PendingWishlistInvitesProps {
  /**
   * Layout variant for the invites display
   * - 'banner': Full-width banner shown at top of pages
   * - 'compact': Compact list for sidebars or cards
   */
  variant?: 'banner' | 'compact';
  /**
   * Maximum number of invites to show (default: all)
   */
  maxItems?: number;
  /**
   * Called when an invite is accepted or declined
   */
  onInviteAction?: () => void;
}

/**
 * Formats time since invitation in a human-readable format
 */
function formatTimeSince(date: Date | string): string {
  const invitedAt = new Date(date);
  const diffMs = Date.now() - invitedAt.getTime();
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

export function PendingWishlistInvites({
  variant = 'banner',
  maxItems,
  onInviteAction,
}: PendingWishlistInvitesProps) {
  const utils = trpc.useUtils();
  const { data: pendingInvites, isLoading } = trpc.wishlistCollaborator.listPendingInvitesForUser.useQuery();
  const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(null);
  const [decliningInviteId, setDecliningInviteId] = useState<string | null>(null);
  const { ConfirmModalComponent, openConfirmModal } = useConfirmModal();

  const acceptInvite = trpc.wishlistCollaborator.acceptInvite.useMutation({
    onSuccess: (data) => {
      notifications.success('You are now a collaborator!');
      utils.wishlistCollaborator.listPendingInvitesForUser.invalidate();
      utils.wishlist.getById.invalidate({ id: data.wishlistId });
      onInviteAction?.();
    },
    onError: (error) => {
      notifications.error('Failed to accept invite', error);
    },
    onSettled: () => {
      setAcceptingInviteId(null);
    },
  });

  const declineInvite = trpc.wishlistCollaborator.declineInvite.useMutation({
    onSuccess: () => {
      notifications.success('Invite declined');
      utils.wishlistCollaborator.listPendingInvitesForUser.invalidate();
      onInviteAction?.();
    },
    onError: (error) => {
      notifications.error('Failed to decline invite', error);
    },
    onSettled: () => {
      setDecliningInviteId(null);
    },
  });

  const handleAcceptInvite = (inviteId: string) => {
    setAcceptingInviteId(inviteId);
    acceptInvite.mutate({ inviteId });
  };

  const handleDeclineInvite = (inviteId: string, wishlistName: string) => {
    openConfirmModal({
      title: 'Decline Invite',
      message: `Are you sure you want to decline the invite to collaborate on "${wishlistName}"?`,
      confirmLabel: 'Decline',
      cancelLabel: 'Cancel',
      confirmVariant: 'destructive',
      onConfirm: () => {
        setDecliningInviteId(inviteId);
        declineInvite.mutate({ inviteId });
      },
    });
  };

  if (isLoading || !pendingInvites || pendingInvites.length === 0) {
    return null;
  }

  const displayedInvites = maxItems ? pendingInvites.slice(0, maxItems) : pendingInvites;
  const remainingCount = maxItems ? Math.max(0, pendingInvites.length - maxItems) : 0;

  if (variant === 'compact') {
    return (
      <div className="space-y-2">
        {displayedInvites.map((invite) => (
          <div
            key={invite.id}
            className="flex items-center gap-3 p-2 rounded-lg bg-base-200/50"
          >
            <Avatar
              src={invite.inviterAvatar || undefined}
              alt={invite.inviterName}
              fallback={invite.inviterName.charAt(0)}
              size="sm"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{invite.wishlistName}</p>
              <p className="text-xs text-base-content/60">From {invite.inviterName}</p>
            </div>
            <div className="flex gap-1">
              <Button
                size="sm"
                variant="ghost"
                className="btn-circle btn-xs"
                onClick={() => handleAcceptInvite(invite.id)}
                disabled={acceptingInviteId === invite.id || decliningInviteId === invite.id}
              >
                <Check className="h-3 w-3 text-success" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="btn-circle btn-xs"
                onClick={() => handleDeclineInvite(invite.id, invite.wishlistName)}
                disabled={acceptingInviteId === invite.id || decliningInviteId === invite.id}
              >
                <X className="h-3 w-3 text-error" />
              </Button>
            </div>
          </div>
        ))}
        {remainingCount > 0 && (
          <p className="text-xs text-primary">
            +{remainingCount} more invite{remainingCount > 1 ? 's' : ''}
          </p>
        )}
        {ConfirmModalComponent}
      </div>
    );
  }

  // Banner variant
  return (
    <>
      <div className="mb-8 rounded-xl border-2 border-secondary/30 bg-secondary/5 p-4">
        <div className="mb-4 flex items-center gap-2">
          <Users className="h-5 w-5 text-secondary" />
          <span className="text-sm font-black uppercase tracking-wide text-secondary">
            Collaboration Invites
          </span>
          <Badge className="bg-secondary/20 text-secondary border-secondary/30 font-semibold">
            {pendingInvites.length}
          </Badge>
        </div>
        <div className="space-y-3">
          {displayedInvites.map((invite) => {
            const isProcessing = acceptingInviteId === invite.id || decliningInviteId === invite.id;
            return (
              <Card
                key={invite.id}
                className={`card-border p-0 overflow-hidden bg-linear-to-r from-secondary/5 to-secondary/2 border-secondary/20 transition-all duration-300 ${
                  isProcessing ? 'opacity-50' : 'hover:shadow-md'
                }`}
                role="article"
                aria-label={`Invitation to collaborate on ${invite.wishlistName}`}
              >
                <div className="flex flex-col sm:flex-row items-stretch">
                  {/* Left section - Avatar and Wishlist Name */}
                  <div className="flex-1 px-6 py-5 flex items-center gap-4">
                    <Avatar
                      src={invite.inviterAvatar || undefined}
                      alt={invite.inviterName}
                      fallback={invite.inviterName.charAt(0).toUpperCase()}
                      className="h-14 w-14 shrink-0 border-2 border-secondary/20"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-black font-heading text-base-content mb-1">
                        {invite.wishlistName}
                      </h3>
                      <p className="text-sm text-base-content/60">
                        <span className="font-semibold text-base-content">{invite.inviterName}</span> wants you to collaborate
                      </p>
                    </div>
                  </div>

                  {/* Middle section - Time (Desktop only) */}
                  <div className="hidden md:flex items-center px-6 py-5 border-l border-secondary/10">
                    <span className="text-sm text-base-content/60">
                      {formatTimeSince(invite.createdAt)}
                    </span>
                  </div>

                  {/* Right section - Actions */}
                  <div className="flex items-center gap-2 px-6 py-5 shrink-0 border-l border-secondary/10">
                    <Button
                      size="sm"
                      className="font-semibold bg-secondary hover:bg-secondary/90"
                      onClick={() => handleAcceptInvite(invite.id)}
                      disabled={isProcessing}
                    >
                      {acceptingInviteId === invite.id ? (
                        <>
                          <span className="loading loading-spinner loading-sm"></span>
                          Accepting...
                        </>
                      ) : (
                        'Accept'
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDeclineInvite(invite.id, invite.wishlistName)}
                      disabled={isProcessing}
                      className="font-semibold"
                    >
                      Decline
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
          {remainingCount > 0 && (
            <div className="text-center pt-2">
              <span className="text-sm text-secondary font-semibold">
                +{remainingCount} more invite{remainingCount > 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>
      </div>
      {ConfirmModalComponent}
    </>
  );
}

/**
 * Hook to check if user has pending wishlist collaboration invites
 */
export function usePendingWishlistInvitesCount() {
  const { data: pendingInvites, isLoading } = trpc.wishlistCollaborator.listPendingInvitesForUser.useQuery();
  return {
    count: pendingInvites?.length ?? 0,
    isLoading,
    hasPendingInvites: (pendingInvites?.length ?? 0) > 0,
  };
}
