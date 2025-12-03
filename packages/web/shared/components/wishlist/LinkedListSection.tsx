'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import {
  Link2,
  ChevronDown,
  ChevronUp,
  Unlink,
  ExternalLink,
} from 'lucide-react';
import { Badge, ConfirmModal, Tooltip } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { getWishlistDisplayName } from '@/lib/utils/wishlist-name';
import { WishlistItemCard, type WishlistItemData } from './WishlistItemCard';

interface LinkedItem extends WishlistItemData {
  hasNonMutualGroupDib: boolean;
}

interface LinkedListData {
  linkId: string;
  linkedWishlist: {
    id: string;
    name: string;
    type: 'BIRTHDAY' | 'CUSTOM' | 'EVENT';
    ownerId: string;
    ownerDisplayName?: string | null;
    ownerEmail?: string;
    eventName?: string | null;
  };
  items: LinkedItem[];
  createdAt: Date;
  isOwner: boolean;
  /** When true, identity information has been scrubbed from the linked list data for privacy */
  isPrivacyProtected?: boolean;
}

interface LinkedListSectionProps {
  /** The current wishlist being viewed */
  wishlistId: string;
  linkedListData: LinkedListData | null;
  sortBy: 'priority' | 'price-low' | 'price-high';
  hideClaimedItems: boolean;
  onUnlink?: () => void;
  /** Called when user wants to dib a linked item */
  onCallDibs?: (item: WishlistItemData) => void;
  /** Called when user wants to undo their dib on a linked item */
  onUndoDibs?: (item: WishlistItemData) => void;
  /** Called when user wants to start a group dib on a linked item */
  onStartGroupDib?: (item: WishlistItemData) => void;
  /** Called when user wants to join an existing group dib on a linked item */
  onJoinGroupDib?: (item: WishlistItemData) => void;
  /** Called when user clicks group dib settings */
  onGroupDibSettings?: (item: WishlistItemData) => void;
  /** Called when user wants to leave a group dib */
  onLeaveGroupDib?: (item: WishlistItemData) => void;
  /** Whether a dib action is currently in progress */
  isDibPending?: boolean;
}

export function LinkedListSection({
  wishlistId,
  linkedListData,
  sortBy,
  hideClaimedItems,
  onUnlink,
  onCallDibs,
  onUndoDibs,
  onStartGroupDib,
  onJoinGroupDib,
  onGroupDibSettings,
  onLeaveGroupDib,
  isDibPending = false,
}: LinkedListSectionProps) {
  const { data: session } = useSession();
  const [isExpanded, setIsExpanded] = useState(true);
  const [showUnlinkConfirm, setShowUnlinkConfirm] = useState(false);
  const utils = trpc.useUtils();

  const unlinkMutation = trpc.wishlistLink.unlinkWishlist.useMutation({
    onSuccess: () => {
      notifications.success('List unlinked successfully');
      utils.wishlistLink.getLinkedList.invalidate({ wishlistId });
      onUnlink?.();
    },
    onError: (error: { message: string }) => {
      notifications.error(error.message);
    },
  });

  if (!linkedListData) {
    return null;
  }

  const { linkedWishlist, items, isOwner } = linkedListData;

  // Check if current user owns the linked wishlist (they can't dib their own items)
  const isLinkedWishlistOwner = linkedWishlist.ownerEmail === session?.user?.email;

  // With symmetric links, owner of either wishlist can unlink
  // isOwner here means the user owns the current wishlist being viewed
  const canUnlink = isOwner;

  // Get display name for the linked list
  // Owner sees "My Birthday" etc, viewers see the owner's name
  // When privacy protected, just show the list name without owner info
  const linkedListDisplayName = linkedListData.isPrivacyProtected
    ? linkedWishlist.name
    : getWishlistDisplayName(
        {
          name: linkedWishlist.name,
          type: linkedWishlist.type,
          ownerDisplayName: linkedWishlist.ownerDisplayName,
          ownerEmail: linkedWishlist.ownerEmail,
        },
        { isOwnWishlist: isOwner }
      );

  // Sort items based on parent's sort mode
  const sortedItems = [...items].sort((a, b) => {
    switch (sortBy) {
      case 'priority': {
        const priorityOrder = { HIGH: 0, MEDIUM: 1, LOW: 2 };
        const priorityDiff = priorityOrder[a.priority] - priorityOrder[b.priority];
        if (priorityDiff !== 0) return priorityDiff;
        return a.sortOrder - b.sortOrder;
      }
      case 'price-low':
        return (parseFloat(a.price || '0') || 0) - (parseFloat(b.price || '0') || 0);
      case 'price-high':
        return (parseFloat(b.price || '0') || 0) - (parseFloat(a.price || '0') || 0);
      default:
        return 0;
    }
  });

  // Filter out claimed items if needed
  const visibleItems = hideClaimedItems ? sortedItems.filter((item) => !item.hasDibs) : sortedItems;

  const itemCount = visibleItems.length;
  const totalItemCount = items.length;

  return (
    <div className="mt-6">
      {/* Linked list divider header */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex-1 h-px bg-gradient-to-r from-transparent via-base-300 to-base-300" />
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-base-200">
          {canUnlink ? (
            <Tooltip label="Unlink list">
              <button
                onClick={() => setShowUnlinkConfirm(true)}
                className="group/link p-0.5 rounded hover:bg-error/20 text-base-content/60 hover:text-error transition-colors"
              >
                <Link2 className="h-3.5 w-3.5 group-hover/link:hidden" />
                <Unlink className="h-3.5 w-3.5 hidden group-hover/link:block" />
              </button>
            </Tooltip>
          ) : (
            <>
              <Link2 className="h-3.5 w-3.5 text-base-content/60" />
              <span className="text-sm text-base-content/60">Also in</span>
            </>
          )}
          <Link
            href={`/wishlists/${linkedWishlist.id}`}
            className="text-sm font-medium text-primary hover:underline flex items-center gap-1"
          >
            <span>{linkedListDisplayName}</span>
            <ExternalLink className="h-3 w-3" />
          </Link>
          <Badge variant="secondary" className="text-xs">
            {itemCount}
          </Badge>
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-0.5 rounded hover:bg-base-300 text-base-content/40 transition-colors"
          >
            {isExpanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
        <div className="flex-1 h-px bg-gradient-to-l from-transparent via-base-300 to-base-300" />
      </div>

      {/* Items - displayed like normal items */}
      {isExpanded && (
        <>
          {visibleItems.length === 0 ? (
            <div className="text-center py-6 text-base-content/50 text-sm">
              {hideClaimedItems && totalItemCount > 0
                ? 'All items from this linked list are dibbed'
                : 'No items in this linked list'}
            </div>
          ) : isLinkedWishlistOwner ? (
            /* Owner view: show items with hover overlay to go to actual list */
            <Link
              href={`/wishlists/${linkedWishlist.id}`}
              className="block relative group rounded-lg"
            >
              <div className="space-y-4 group-hover:opacity-30">
                {visibleItems.map((item) => (
                  <WishlistItemCard
                    key={item.id}
                    item={item}
                    canDib={false}
                  />
                ))}
              </div>
              {/* Hover overlay with diagonal stripes */}
              <div
                className="absolute inset-0 opacity-0 group-hover:opacity-100 flex items-center justify-center rounded-lg bg-base-300/60"
                style={{
                  backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(0,0,0,0.15) 10px, rgba(0,0,0,0.15) 20px)',
                }}
              >
                <span className="btn btn-neutral shadow-lg gap-2">
                  <ExternalLink className="h-4 w-4" />
                  Go to {linkedListDisplayName} to make changes
                </span>
              </div>
            </Link>
          ) : (
            /* Viewer view: show items with dib functionality */
            <div className="space-y-4">
              {visibleItems.map((item) => (
                <WishlistItemCard
                  key={item.id}
                  item={item}
                  canDib={true}
                  onCallDibs={onCallDibs}
                  onUndoDibs={onUndoDibs}
                  onStartGroupDib={onStartGroupDib}
                  onJoinGroupDib={onJoinGroupDib}
                  onGroupDibSettings={onGroupDibSettings}
                  onLeaveGroupDib={onLeaveGroupDib}
                  isDibPending={isDibPending}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* Unlink confirmation modal */}
      {canUnlink && (
        <ConfirmModal
          opened={showUnlinkConfirm}
          onClose={() => setShowUnlinkConfirm(false)}
          onConfirm={() => {
            unlinkMutation.mutate({ wishlistId });
            setShowUnlinkConfirm(false);
          }}
          title="Unlink List"
          message={`Are you sure you want to unlink "${linkedListDisplayName}"? The items will no longer appear on either wishlist.`}
          confirmLabel="Unlink"
          confirmVariant="destructive"
          loading={unlinkMutation.isPending}
        />
      )}
    </div>
  );
}
