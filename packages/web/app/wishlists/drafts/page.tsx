'use client';

import { useState, useMemo } from 'react';
import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import { WishlistItemCard, type WishlistItemData } from '@/shared/components/wishlist/WishlistItemCard';
import {
  Card,
  CardContent,
  Skeleton,
  Button,
  Modal,
  Stack,
  Text,
  Group,
  Menu,
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileEdit, AlertCircle, ExternalLink, Trash2, MoreVertical, Pencil } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

export default function DraftsPage() {
  const router = useRouter();
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const { data: drafts, isLoading, isError, refetch } = trpc.item.getDrafts.useQuery();
  const utils = trpc.useUtils();

  // Delete dialog state
  const [itemToDelete, setItemToDelete] = useState<WishlistItemData | null>(null);

  const publishItem = trpc.item.publishDraft.useMutation({
    onSuccess: () => {
      notifications.success('Item published!');
      utils.item.getDrafts.invalidate();
    },
    onError: (error) => {
      notifications.error('Failed to publish item', error);
    },
  });

  const deleteItem = trpc.item.delete.useMutation({
    onSuccess: () => {
      notifications.success('Draft deleted');
      utils.item.getDrafts.invalidate();
      setItemToDelete(null);
    },
    onError: (error) => {
      notifications.error('Failed to delete draft', error);
    },
  });

  // Group drafts by wishlist
  const groupedDrafts = useMemo(() => {
    if (!drafts || drafts.length === 0) return [];

    const groups: Record<string, {
      wishlistId: string;
      wishlistName: string;
      items: typeof drafts;
    }> = {};

    for (const draft of drafts) {
      if (!groups[draft.wishlistId]) {
        groups[draft.wishlistId] = {
          wishlistId: draft.wishlistId,
          wishlistName: draft.wishlistName,
          items: [],
        };
      }
      groups[draft.wishlistId].items.push(draft);
    }

    // Sort groups alphabetically by wishlist name
    return Object.values(groups).sort((a, b) =>
      a.wishlistName.localeCompare(b.wishlistName)
    );
  }, [drafts]);

  // Handler for editing - navigate to wishlist with edit param
  const handleEdit = (item: WishlistItemData, wishlistId: string) => {
    router.push(`/wishlists/${wishlistId}?edit=${item.id}`);
  };

  // Handler for deleting - open confirmation dialog
  const handleDelete = (item: WishlistItemData) => {
    setItemToDelete(item);
  };

  // Confirm delete
  const handleConfirmDelete = () => {
    if (itemToDelete) {
      deleteItem.mutate({ id: itemToDelete.id, confirmedContact: true });
    }
  };

  // Early return must be after all hooks
  if (!session?.user) return null;

  return (
    <AppLayout user={session.user}>
      <PageContainer size="md">
        <PageHeader
          title="Drafts"
          description="Unpublished items on your wishlists"
          icon={FileEdit}
        />

        {isLoading ? (
          <div className="space-y-6">
            {[...Array(2)].map((_, i) => (
              <div key={i}>
                <Skeleton className="h-6 w-40 mb-3" />
                <div className="space-y-3">
                  {[...Array(2)].map((_, j) => (
                    <Card key={j}>
                      <CardContent className="py-4">
                        <div className="flex items-center gap-4">
                          <Skeleton className="h-24 w-24 rounded-lg" />
                          <div className="flex-1">
                            <Skeleton className="h-5 w-[200px] mb-2" />
                            <Skeleton className="h-4 w-[150px] mb-2" />
                            <Skeleton className="h-4 w-[100px]" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : isError ? (
          <Card className="border-2 border-dashed border-error/30">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="bg-error/10 mb-6 rounded-full p-5">
                <AlertCircle className="h-12 w-12 text-error" />
              </div>
              <p className="text-lg font-semibold text-base-content mb-2">Something went wrong</p>
              <p className="text-muted mb-6">We couldn&apos;t load your drafts. Please try again.</p>
              <Button onClick={() => refetch()} variant="outline">Try Again</Button>
            </CardContent>
          </Card>
        ) : groupedDrafts.length > 0 ? (
          <div className="space-y-8">
            {groupedDrafts.map((group) => (
              <div key={group.wishlistId}>
                {/* Wishlist section header */}
                <Link
                  href={`/wishlists/${group.wishlistId}`}
                  className="inline-flex items-center gap-2 mb-3 text-lg font-semibold text-base-content hover:text-primary transition-colors group"
                >
                  <span>{group.wishlistName}</span>
                  <ExternalLink className="h-4 w-4 opacity-0 group-hover:opacity-100 transition-opacity" />
                </Link>

                {/* Draft items using WishlistItemCard */}
                <div className="space-y-4">
                  {group.items.map((draft) => (
                    <div key={draft.id} className="relative">
                      {/* Draft ribbon badge - top left corner */}
                      <div className="absolute top-0 left-0 h-16 w-16 pointer-events-none z-10 overflow-hidden rounded-tl-2xl">
                        <div className="absolute transform -rotate-45 bg-warning text-warning-content text-center font-bold py-0.5 left-[-30px] top-3 w-24 text-[10px] shadow-[0_4px_6px_-1px_rgba(0,0,0,0.4)]">
                          draft
                        </div>
                      </div>
                      <WishlistItemCard
                        item={draft}
                        canDib={false}
                        canManageItem={false}
                        className="border-warning/50 [&>div]:pl-8 md:[&>div]:pl-6 max-[480px]:pb-14"
                      />
                      {/* Action buttons - stacked at bottom on narrow mobile, vertically centered on wider screens */}
                      <div className="absolute right-4 max-[480px]:left-4 max-[480px]:bottom-4 min-[481px]:top-1/2 min-[481px]:-translate-y-1/2 z-20 flex items-center justify-end gap-2">
                        <Button
                          size="sm"
                          onClick={() => publishItem.mutate({ id: draft.id })}
                          disabled={publishItem.isPending}
                        >
                          Publish
                        </Button>
                        <Menu shadow="md" position="bottom-end">
                          <Menu.Target>
                            <Button variant="ghost" size="sm" className="px-2" title="Item actions">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </Menu.Target>
                          <Menu.Dropdown className="min-w-[150px]">
                            <Menu.Item onClick={() => handleEdit(draft, group.wishlistId)}>
                              <div className="flex items-center gap-2">
                                <Pencil className="h-4 w-4" />
                                <span>Edit</span>
                              </div>
                            </Menu.Item>
                            <Menu.Divider />
                            <Menu.Item onClick={() => handleDelete(draft)} color="red">
                              <div className="flex items-center gap-2">
                                <Trash2 className="h-4 w-4" />
                                <span>Delete</span>
                              </div>
                            </Menu.Item>
                          </Menu.Dropdown>
                        </Menu>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="bg-base-200 mb-6 rounded-full p-5">
                <FileEdit className="h-12 w-12 text-base-content/50" />
              </div>
              <p className="text-lg font-semibold text-base-content mb-2">No active drafts remaining</p>
              <p className="text-muted max-w-md">
                All your wishlist items have been published. Drafts will appear here when you save items without publishing.
              </p>
            </CardContent>
          </Card>
        )}

        {/* Simple Delete Confirmation Dialog for drafts (no dibs to worry about) */}
        <Modal
          opened={!!itemToDelete}
          onClose={() => setItemToDelete(null)}
          title="Delete Draft"
          size="sm"
        >
          <Stack gap="md">
            <div className="flex items-center gap-3 p-3 rounded-lg bg-error/10">
              <Trash2 className="h-5 w-5 text-error shrink-0" />
              <Text size="sm">
                Are you sure you want to delete <strong>{itemToDelete?.name}</strong>? This action cannot be undone.
              </Text>
            </div>
            <Group justify="end" gap="sm">
              <Button
                variant="ghost"
                onClick={() => setItemToDelete(null)}
                disabled={deleteItem.isPending}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleConfirmDelete}
                disabled={deleteItem.isPending}
              >
                {deleteItem.isPending ? 'Deleting...' : 'Delete Draft'}
              </Button>
            </Group>
          </Stack>
        </Modal>
      </PageContainer>
    </AppLayout>
  );
}
