'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { Button, Card, Avatar, Badge } from '@/shared/ui';
import { notifications } from '@/shared/lib/toast';
import { useConfirmModal } from '@/shared/hooks/useConfirmModal';
import { Check, X, Mail } from 'lucide-react';

interface PendingGroupInvitesProps {
  /**
   * Layout variant for the invites display
   * - 'banner': Full-width banner shown at top of pages (matches Groups page design)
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

export function PendingGroupInvites({
  variant = 'banner',
  maxItems,
  onInviteAction,
}: PendingGroupInvitesProps) {
  const utils = trpc.useUtils();
  const { data: pendingInvites, isLoading } = trpc.group.listPendingInvitesForUser.useQuery();
  const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(null);
  const [decliningInviteId, setDecliningInviteId] = useState<string | null>(null);
  const { ConfirmModalComponent, openConfirmModal } = useConfirmModal();

  const acceptInvite = trpc.group.acceptEmailInvite.useMutation({
    onSuccess: (data) => {
      if (data.alreadyMember) {
        notifications.success('Already a member', `You're already a member of ${data.group.name}`);
      } else {
        notifications.success('You have joined the group!', `Welcome to ${data.group.name}`);
      }
      utils.group.listPendingInvitesForUser.invalidate();
      utils.group.list.invalidate();
      utils.notification.getUnreadCount.invalidate();
      utils.notification.getRecentActivity.invalidate();
      utils.notification.list.invalidate();
      onInviteAction?.();
    },
    onError: (error) => {
      notifications.error('Failed to accept invite', error);
    },
    onSettled: () => {
      setAcceptingInviteId(null);
    },
  });

  const declineInvite = trpc.group.declineEmailInvite.useMutation({
    onSuccess: () => {
      notifications.success('Invite declined');
      utils.group.listPendingInvitesForUser.invalidate();
      utils.notification.getUnreadCount.invalidate();
      utils.notification.getRecentActivity.invalidate();
      utils.notification.list.invalidate();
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

  const handleDeclineInvite = (inviteId: string, groupName: string) => {
    openConfirmModal({
      title: 'Decline Invite',
      message: `Are you sure you want to decline the invite to "${groupName}"?`,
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
              src={invite.groupAvatar}
              alt={invite.groupName}
              fallback={invite.groupName.charAt(0)}
              size="sm"
            />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{invite.groupName}</p>
              <p className="text-xs text-base-content/60">From {invite.invitedBy}</p>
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
                onClick={() => handleDeclineInvite(invite.id, invite.groupName)}
                disabled={acceptingInviteId === invite.id || decliningInviteId === invite.id}
              >
                <X className="h-3 w-3 text-error" />
              </Button>
            </div>
          </div>
        ))}
        {remainingCount > 0 && (
          <Link href="/groups" className="text-xs text-primary hover:underline">
            +{remainingCount} more invite{remainingCount > 1 ? 's' : ''}
          </Link>
        )}
        {ConfirmModalComponent}
      </div>
    );
  }

  // Banner variant - matches Groups page design
  return (
    <>
      <div className="mb-8 rounded-xl border-2 border-primary/30 bg-primary/5 p-4">
        <div className="mb-4 flex items-center gap-2">
          <Mail className="h-5 w-5 text-primary" />
          <span className="text-sm font-black uppercase tracking-wide text-primary">
            Pending Invites
          </span>
          <Badge className="bg-primary/20 text-primary border-primary/30 font-semibold">
            {pendingInvites.length}
          </Badge>
        </div>
        <div className="space-y-3">
          {displayedInvites.map((invite) => {
            const isProcessing = acceptingInviteId === invite.id || decliningInviteId === invite.id;
            return (
              <Card
                key={invite.id}
                className={`card-border p-0 overflow-hidden bg-linear-to-r from-primary/5 to-primary/2 border-primary/20 transition-all duration-300 ${
                  isProcessing ? 'opacity-50' : 'hover:shadow-md'
                }`}
                role="article"
                aria-label={`Invitation to join ${invite.groupName}`}
              >
                <div className="flex flex-col sm:flex-row items-stretch">
                  {/* Left section - Avatar and Group Name */}
                  <div className="flex-1 px-6 py-5 flex items-center gap-4">
                    <Avatar
                      src={invite.groupAvatar || undefined}
                      alt={invite.groupName}
                      fallback={invite.groupName.charAt(0).toUpperCase()}
                      className="h-14 w-14 shrink-0 border-2 border-primary/20"
                    />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-lg font-black font-heading text-base-content mb-1">
                        {invite.groupName}
                      </h3>
                      <p className="text-sm text-base-content/60">
                        Invited by <span className="font-semibold text-base-content">{invite.invitedBy}</span>
                      </p>
                    </div>
                  </div>

                  {/* Middle section - Time (Desktop only) */}
                  <div className="hidden md:flex items-center px-6 py-5 border-l border-primary/10">
                    <span className="text-sm text-base-content/60">
                      {formatTimeSince(invite.invitedAt)}
                    </span>
                  </div>

                  {/* Right section - Actions */}
                  <div className="flex items-center gap-2 px-6 py-5 shrink-0 border-l border-primary/10">
                    <Button
                      size="sm"
                      className="font-semibold"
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
                      onClick={() => handleDeclineInvite(invite.id, invite.groupName)}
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
              <Link href="/groups" className="text-sm text-primary hover:underline font-semibold">
                View all {pendingInvites.length} invites
              </Link>
            </div>
          )}
        </div>
      </div>
      {ConfirmModalComponent}
    </>
  );
}

/**
 * Hook to check if user has pending group invites
 */
export function usePendingInvitesCount() {
  const { data: pendingInvites, isLoading } = trpc.group.listPendingInvitesForUser.useQuery();
  return {
    count: pendingInvites?.length ?? 0,
    isLoading,
    hasPendingInvites: (pendingInvites?.length ?? 0) > 0,
  };
}
