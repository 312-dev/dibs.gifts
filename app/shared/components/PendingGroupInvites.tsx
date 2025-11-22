'use client';

import React from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { Button, Card, Avatar } from '@/shared/ui';
import { notifications } from '@/shared/lib/toast';
import { Check, X, Users } from 'lucide-react';

interface PendingGroupInvitesProps {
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

export function PendingGroupInvites({
  variant = 'banner',
  maxItems,
  onInviteAction,
}: PendingGroupInvitesProps) {
  const utils = trpc.useUtils();
  const { data: pendingInvites, isLoading } = trpc.group.listPendingInvitesForUser.useQuery();

  const acceptInvite = trpc.group.acceptEmailInvite.useMutation({
    onSuccess: (data) => {
      notifications.success(`You've joined ${data.group.name}!`);
      utils.group.listPendingInvitesForUser.invalidate();
      utils.group.list.invalidate();
      utils.notification.getUnreadCount.invalidate();
      onInviteAction?.();
    },
    onError: (error) => {
      notifications.error('Failed to accept invite', error);
    },
  });

  const declineInvite = trpc.group.declineEmailInvite.useMutation({
    onSuccess: () => {
      notifications.success('Invite declined');
      utils.group.listPendingInvitesForUser.invalidate();
      utils.notification.getUnreadCount.invalidate();
      onInviteAction?.();
    },
    onError: (error) => {
      notifications.error('Failed to decline invite', error);
    },
  });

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
                onClick={() => acceptInvite.mutate({ inviteId: invite.id })}
                disabled={acceptInvite.isPending || declineInvite.isPending}
              >
                <Check className="h-3 w-3 text-success" />
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="btn-circle btn-xs"
                onClick={() => declineInvite.mutate({ inviteId: invite.id })}
                disabled={acceptInvite.isPending || declineInvite.isPending}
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
      </div>
    );
  }

  // Banner variant
  return (
    <Card className="bg-primary/5 border-primary/20 mb-6">
      <div className="p-4">
        <div className="flex items-center gap-2 mb-3">
          <Users className="h-5 w-5 text-primary" />
          <h3 className="font-semibold text-base-content">
            Group Invites ({pendingInvites.length})
          </h3>
        </div>
        <div className="space-y-3">
          {displayedInvites.map((invite) => (
            <div
              key={invite.id}
              className="flex items-center gap-4 p-3 rounded-lg bg-base-100 border border-base-300"
            >
              <Avatar
                src={invite.groupAvatar}
                alt={invite.groupName}
                fallback={invite.groupName.charAt(0)}
                size="default"
              />
              <div className="flex-1 min-w-0">
                <p className="font-medium text-base-content">{invite.groupName}</p>
                <p className="text-sm text-base-content/60">
                  Invited by {invite.invitedBy}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => declineInvite.mutate({ inviteId: invite.id })}
                  disabled={acceptInvite.isPending || declineInvite.isPending}
                >
                  Decline
                </Button>
                <Button
                  size="sm"
                  onClick={() => acceptInvite.mutate({ inviteId: invite.id })}
                  disabled={acceptInvite.isPending || declineInvite.isPending}
                >
                  Accept
                </Button>
              </div>
            </div>
          ))}
          {remainingCount > 0 && (
            <div className="text-center">
              <Link href="/groups" className="text-sm text-primary hover:underline">
                View all {pendingInvites.length} invites
              </Link>
            </div>
          )}
        </div>
      </div>
    </Card>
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
