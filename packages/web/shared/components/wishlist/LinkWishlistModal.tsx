'use client';

import { useState } from 'react';
import { Link2, Search, ChevronRight, Cake, FileText, Package, type LucideIcon } from 'lucide-react';
import { Modal, Button, Input, Empty } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { cn } from '@/lib/utils/cn';
import { getWishlistDisplayName } from '@/lib/utils/wishlist-name';

interface LinkWishlistModalProps {
  opened: boolean;
  onClose: () => void;
  /** The current wishlist initiating the link */
  wishlistId: string;
  onLinked?: () => void;
}

export function LinkWishlistModal({ opened, onClose, wishlistId, onLinked }: LinkWishlistModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedWishlistId, setSelectedWishlistId] = useState<string | null>(null);
  const utils = trpc.useUtils();

  const { data: availableWishlists, isLoading } = trpc.wishlistLink.getAvailableToLink.useQuery(
    { wishlistId },
    { enabled: opened }
  );

  const linkMutation = trpc.wishlistLink.linkWishlist.useMutation({
    onSuccess: () => {
      notifications.success('List linked successfully');
      utils.wishlistLink.getLinkedList.invalidate({ wishlistId });
      utils.wishlistLink.getAvailableToLink.invalidate({ wishlistId });
      onLinked?.();
      handleClose();
    },
    onError: (error: { message: string }) => {
      notifications.error(error.message);
    },
  });

  const handleClose = () => {
    setSearchQuery('');
    setSelectedWishlistId(null);
    onClose();
  };

  const handleLink = () => {
    if (!selectedWishlistId) return;
    linkMutation.mutate({
      wishlistAId: wishlistId,
      wishlistBId: selectedWishlistId,
    });
  };

  // Filter wishlists by search query
  const filteredWishlists = availableWishlists?.filter((w) =>
    w.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Get icon for wishlist type
  const getWishlistIcon = (type: string): LucideIcon => {
    switch (type) {
      case 'BIRTHDAY':
        return Cake;
      case 'CUSTOM':
      default:
        return FileText;
    }
  };

  return (
    <Modal opened={opened} onClose={handleClose} title="Link Another List" size="md">
      <div className="space-y-4">
        <p className="text-sm text-base-content/70">
          Choose a personal list to link. Items will appear at the bottom of this wishlist. When someone
          dibs an item, it&apos;s marked as dibbed on both lists.
        </p>

        {/* Search */}
        <Input
          placeholder="Search your lists..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          leftIcon={<Search className="h-4 w-4 text-base-content/40" />}
        />

        {/* Wishlists list */}
        <div className="max-h-64 overflow-y-auto rounded-lg border border-base-300 scrollbar-none">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="loading loading-spinner loading-md" />
            </div>
          ) : !filteredWishlists || filteredWishlists.length === 0 ? (
            <div className="p-8">
              <Empty
                icon={Package}
                title="No lists available"
                description={
                  searchQuery
                    ? 'No lists match your search'
                    : 'You have no personal lists that can be linked. Create a new list first, or the list may already be linked elsewhere.'
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-base-300">
              {filteredWishlists.map((wishlist) => (
                <button
                  key={wishlist.id}
                  onClick={() => setSelectedWishlistId(wishlist.id)}
                  className={cn(
                    'w-full flex items-center justify-between p-3 text-left hover:bg-base-200/50 transition-colors',
                    selectedWishlistId === wishlist.id && 'bg-primary/10 hover:bg-primary/15'
                  )}
                >
                  <div className="flex items-center gap-3">
                    {(() => {
                      const Icon = getWishlistIcon(wishlist.type);
                      return (
                        <div
                          className={cn(
                            'w-8 h-8 rounded-lg flex items-center justify-center',
                            selectedWishlistId === wishlist.id ? 'bg-primary/20' : 'bg-base-200'
                          )}
                        >
                          <Icon
                            className={cn(
                              'h-4 w-4',
                              selectedWishlistId === wishlist.id ? 'text-primary' : 'text-base-content/50'
                            )}
                          />
                        </div>
                      );
                    })()}
                    <div>
                      <div className="font-medium text-sm">
                        {wishlist.eventIcon && <span className="mr-1">{wishlist.eventIcon}</span>}
                        {wishlist.eventName || getWishlistDisplayName(
                          { name: wishlist.name, type: wishlist.type },
                          { isOwnWishlist: true }
                        )}
                      </div>
                      <div className="text-xs text-base-content/50">
                        {wishlist.itemCount} {wishlist.itemCount === 1 ? 'item' : 'items'}
                      </div>
                    </div>
                  </div>
                  {selectedWishlistId === wishlist.id && (
                    <ChevronRight className="h-4 w-4 text-primary" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleLink}
            disabled={!selectedWishlistId || linkMutation.isPending}
            className="gap-2"
          >
            {linkMutation.isPending ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              <Link2 className="h-4 w-4" />
            )}
            Link List
          </Button>
        </div>
      </div>
    </Modal>
  );
}
