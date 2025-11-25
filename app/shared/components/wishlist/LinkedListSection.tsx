'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Link2,
  ChevronDown,
  ChevronUp,
  Unlink,
  ExternalLink,
  Lock,
  Users,
  ShoppingCart,
  Check,
  Gift,
} from 'lucide-react';
import { Button, Badge, Card, CardContent, Tooltip, ConfirmModal } from '@/shared/ui';
import { cn } from '@/lib/utils/cn';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { getWishlistDisplayName } from '@/lib/utils/wishlist-name';

interface LinkedItem {
  id: string;
  name: string;
  notes: string | null;
  url: string | null;
  price: string | null;
  quantity: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  sortOrder: number;
  thumbnailUrl: string | null;
  size: string | null;
  color: string | null;
  colorHex: string | null;
  createdAt: Date;
  dibs: Array<{
    id: string;
    type: 'INDIVIDUAL' | 'GROUP_INITIATOR' | 'GROUP_PARTICIPANT';
    quantity: number;
    purchased: boolean;
    userId: string;
    groupId: string | null;
  }>;
  hasDibs: boolean;
  hasNonMutualGroupDib: boolean;
  totalClaimed: number;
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
  };
  items: LinkedItem[];
  createdAt: Date;
  isOwner: boolean;
}

interface LinkedListSectionProps {
  parentWishlistId: string;
  linkedListData: LinkedListData | null;
  sortBy: 'priority' | 'price-low' | 'price-high';
  hideClaimedItems: boolean;
  onUnlink?: () => void;
}

export function LinkedListSection({
  parentWishlistId,
  linkedListData,
  sortBy,
  hideClaimedItems,
  onUnlink,
}: LinkedListSectionProps) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showUnlinkConfirm, setShowUnlinkConfirm] = useState(false);
  const utils = trpc.useUtils();

  const unlinkMutation = trpc.wishlistLink.unlinkWishlist.useMutation({
    onSuccess: () => {
      notifications.success('List unlinked successfully');
      utils.wishlistLink.getLinkedList.invalidate({ wishlistId: parentWishlistId });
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

  // Get display name for the linked list
  // Owner sees "My Birthday" etc, viewers see the owner's name
  const linkedListDisplayName = getWishlistDisplayName(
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
    <div className="mt-8">
      {/* Divider with link icon */}
      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1 border-t border-dashed border-base-300" />
        <div className="flex items-center gap-2 text-base-content/50">
          <Link2 className="h-4 w-4" />
        </div>
        <div className="flex-1 border-t border-dashed border-base-300" />
      </div>

      {/* Linked list container */}
      <Card className="border-2 border-dashed border-base-300 bg-base-200/30">
        {/* Header */}
        <div
          className="flex items-center justify-between gap-2 p-4 cursor-pointer hover:bg-base-200/50 transition-colors rounded-t-lg"
          onClick={() => setIsExpanded(!isExpanded)}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Link2 className="h-4 w-4 text-base-content/60 shrink-0" />
            <Link
              href={`/wishlists/${linkedWishlist.id}`}
              className="font-medium text-primary hover:underline flex items-center gap-1 truncate"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="truncate">{linkedListDisplayName}</span>
              <ExternalLink className="h-3 w-3 shrink-0" />
            </Link>
            <Badge variant="secondary" className="text-xs shrink-0">
              {itemCount}
            </Badge>
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {isOwner && (
              <Button
                size="sm"
                variant="ghost"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowUnlinkConfirm(true);
                }}
                className="text-base-content/60 hover:text-error"
              >
                <Unlink className="h-4 w-4" />
              </Button>
            )}
            <Button size="sm" variant="ghost">
              {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>
          </div>
        </div>

        {/* Items */}
        {isExpanded && (
          <CardContent className="pt-0 pb-4">
            {visibleItems.length === 0 ? (
              <div className="text-center py-8 text-base-content/50">
                {hideClaimedItems && totalItemCount > 0
                  ? 'All items from this linked list are dibbed'
                  : 'No items in this linked list'}
              </div>
            ) : (
              <div className="space-y-3">
                {visibleItems.map((item) => (
                  <LinkedItemCard
                    key={item.id}
                    item={item}
                    linkedWishlistId={linkedWishlist.id}
                    linkedWishlistName={linkedListDisplayName}
                  />
                ))}
              </div>
            )}
          </CardContent>
        )}
      </Card>

      {/* Unlink confirmation modal */}
      <ConfirmModal
        opened={showUnlinkConfirm}
        onClose={() => setShowUnlinkConfirm(false)}
        onConfirm={() => {
          unlinkMutation.mutate({ parentWishlistId });
          setShowUnlinkConfirm(false);
        }}
        title="Unlink List"
        message={`Are you sure you want to unlink "${linkedListDisplayName}"? The items will no longer appear on this wishlist.`}
        confirmLabel="Unlink"
        confirmVariant="destructive"
        loading={unlinkMutation.isPending}
      />
    </div>
  );
}

// Individual linked item card
function LinkedItemCard({
  item,
  linkedWishlistId,
  linkedWishlistName,
}: {
  item: LinkedItem;
  linkedWishlistId: string;
  linkedWishlistName: string;
}) {
  const hasGroupDib = item.dibs.some((d) => d.type === 'GROUP_INITIATOR' || d.type === 'GROUP_PARTICIPANT');
  const isFullyClaimed = item.totalClaimed >= item.quantity;

  return (
    <div
      id={`item-${item.id}`}
      className={cn(
        'flex gap-4 p-3 rounded-lg bg-base-100 border border-base-300 transition-all',
        isFullyClaimed && 'opacity-60'
      )}
    >
      {/* Thumbnail */}
      <div className="flex-shrink-0 w-16 h-16 rounded-md bg-base-200 overflow-hidden">
        {item.thumbnailUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={item.thumbnailUrl} alt={item.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <Gift className="h-6 w-6 text-base-content/30" />
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            {item.url ? (
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-sm hover:text-primary hover:underline line-clamp-1"
              >
                {item.name}
              </a>
            ) : (
              <span className="font-medium text-sm line-clamp-1">{item.name}</span>
            )}

            {/* Price and quantity */}
            <div className="flex items-center gap-2 mt-1">
              {item.price && (
                <Badge variant="success" className="text-xs">
                  ${parseFloat(item.price).toFixed(2)}
                </Badge>
              )}
              {item.quantity > 1 && (
                <span className="text-xs text-base-content/50">Qty: {item.quantity}</span>
              )}
              {(item.size || item.color) && (
                <span className="text-xs text-base-content/50">
                  {[item.size, item.color].filter(Boolean).join(' / ')}
                </span>
              )}
            </div>
          </div>

          {/* Dib status indicators */}
          <div className="flex items-center gap-1 flex-shrink-0">
            {item.hasDibs && (
              <>
                {isFullyClaimed ? (
                  <Tooltip label="Fully claimed">
                    <div className="flex items-center gap-1 text-success">
                      <Check className="h-4 w-4" />
                    </div>
                  </Tooltip>
                ) : (
                  <Tooltip label={`${item.totalClaimed} of ${item.quantity} claimed`}>
                    <div className="flex items-center gap-1 text-warning">
                      <ShoppingCart className="h-4 w-4" />
                      <span className="text-xs">
                        {item.totalClaimed}/{item.quantity}
                      </span>
                    </div>
                  </Tooltip>
                )}

                {hasGroupDib && (
                  <Tooltip label="Group dib in progress">
                    <Users className="h-4 w-4 text-info" />
                  </Tooltip>
                )}

                {item.hasNonMutualGroupDib && (
                  <Tooltip label="Group dib managed by another group">
                    <Lock className="h-3 w-3 text-base-content/40" />
                  </Tooltip>
                )}
              </>
            )}
          </div>
        </div>

        {/* Notes preview */}
        {item.notes && <p className="text-xs text-base-content/60 mt-1 line-clamp-1">{item.notes}</p>}

        {/* Source indicator */}
        <div className="flex items-center gap-1 mt-2 text-xs text-base-content/40">
          <Link2 className="h-3 w-3" />
          <span>From {linkedWishlistName}</span>
        </div>
      </div>
    </div>
  );
}
