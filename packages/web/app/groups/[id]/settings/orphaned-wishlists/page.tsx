'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { AppLayout } from '@/shared/components/AppLayout';
import { trpc } from '@/lib/trpc/client';
import { Card, CardContent, CardHeader, CardTitle, Button, Text, Modal, Stack, Select, Skeleton } from '@/shared/ui';
import { Loader2, Trash2, UserPlus, AlertCircle, ArrowLeft } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

export default function OrphanedWishlistsPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;

  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [reassignModalOpen, setReassignModalOpen] = useState(false);
  const [selectedWishlistId, setSelectedWishlistId] = useState<string | null>(null);
  const [selectedUserId, setSelectedUserId] = useState('');

  const { data: group, isLoading: groupLoading } = trpc.group.getById.useQuery({ id: groupId });
  const { data: orphanedWishlists, isLoading, refetch } = trpc.group.listOrphanedWishlists.useQuery({ groupId });
  const { data: members } = trpc.group.listMembers.useQuery({ groupId });

  const deleteWishlist = trpc.group.deleteOrphanedWishlist.useMutation({
    onSuccess: () => {
      notifications.success('Wishlist deleted');
      setDeleteModalOpen(false);
      setSelectedWishlistId(null);
      refetch();
    },
    onError: (error) => {
      notifications.error('Failed to delete wishlist', error);
    },
  });

  const reassignWishlist = trpc.group.reassignOrphanedWishlist.useMutation({
    onSuccess: (data) => {
      notifications.success('Wishlist assigned', `"${data.wishlistName}" has been assigned`);
      setReassignModalOpen(false);
      setSelectedWishlistId(null);
      setSelectedUserId('');
      refetch();
    },
    onError: (error) => {
      notifications.error('Failed to reassign wishlist', error);
    },
  });

  const handleDelete = (wishlistId: string) => {
    setSelectedWishlistId(wishlistId);
    setDeleteModalOpen(true);
  };

  const handleReassign = (wishlistId: string) => {
    setSelectedWishlistId(wishlistId);
    setReassignModalOpen(true);
  };

  const confirmDelete = () => {
    if (!selectedWishlistId) return;
    deleteWishlist.mutate({ groupId, pendingWishlistId: selectedWishlistId });
  };

  const confirmReassign = () => {
    if (!selectedWishlistId || !selectedUserId) return;
    reassignWishlist.mutate({
      groupId,
      pendingWishlistId: selectedWishlistId,
      newOwnerId: selectedUserId,
    });
  };

  const selectedWishlist = orphanedWishlists?.find((w) => w.id === selectedWishlistId);

  if (!session) {
    return null;
  }

  if (isLoading || groupLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <Skeleton className="h-6 w-40 mb-4" />
          <Card>
            <CardHeader>
              <Skeleton className="h-8 w-48" />
              <Skeleton className="h-4 w-full max-w-96 mt-2" />
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-24 w-full" />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout user={session.user}>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-4">
          <Link
            href={`/groups/${groupId}/settings`}
            className="flex items-center gap-1.5 text-sm text-base-content/60 hover:text-base-content transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Group Settings
          </Link>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Orphaned Wishlists</CardTitle>
            <Text variant="muted" size="sm">
              These wishlists belong to users who are no longer members of this group. You can delete them or reassign
              them to active group members.
            </Text>
          </CardHeader>
          <CardContent>
            {!orphanedWishlists || orphanedWishlists.length === 0 ? (
              <div className="text-center py-12">
                <AlertCircle className="h-12 w-12 mx-auto text-base-content/30 mb-3" />
                <Text variant="muted">No orphaned wishlists found</Text>
              </div>
            ) : (
              <div className="space-y-3">
                {orphanedWishlists.map((wishlist) => (
                  <div
                    key={wishlist.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between p-4 border border-base-300 rounded-lg hover:bg-base-200/50 transition-colors gap-3"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-medium truncate">{wishlist.name}</div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-base-content/60 mt-1">
                        <span className="capitalize">{wishlist.type.toLowerCase()}</span>
                        {wishlist.eventName && (
                          <>
                            <span>•</span>
                            <span className="truncate">{wishlist.eventName}</span>
                          </>
                        )}
                      </div>
                      <div className="text-xs text-base-content/50 mt-1 wrap-break-word">
                        {wishlist.createdBy && `Created by ${wishlist.createdBy.displayName || wishlist.createdBy.email}`}
                        {wishlist.inviteEmail && ` • Invited: ${wishlist.inviteEmail}`}
                        {wishlist.orphanedAt && (
                          <>
                            {' '}
                            • Orphaned {new Date(wishlist.orphanedAt).toLocaleDateString()}
                          </>
                        )}
                      </div>
                      {wishlist.description && (
                        <div className="text-sm text-base-content/70 mt-2">{wishlist.description}</div>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReassign(wishlist.id)}
                      >
                        <UserPlus className="h-4 w-4 mr-1" />
                        Assign
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        color="error"
                        onClick={() => handleDelete(wishlist.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

      {/* Delete Confirmation Modal */}
      <Modal
        opened={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        title="Delete Wishlist"
      >
        <Stack gap="md">
          <Text>
            Are you sure you want to delete <strong>{selectedWishlist?.name}</strong>? This action cannot be undone.
          </Text>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteModalOpen(false)}>
              Cancel
            </Button>
            <Button
              color="error"
              onClick={confirmDelete}
              disabled={deleteWishlist.isPending}
            >
              {deleteWishlist.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Delete
            </Button>
          </div>
        </Stack>
      </Modal>

      {/* Reassign Modal */}
      <Modal
        opened={reassignModalOpen}
        onClose={() => setReassignModalOpen(false)}
        title="Assign Wishlist to Member"
      >
        <Stack gap="md">
          <Text>
            Assign <strong>{selectedWishlist?.name}</strong> to a group member. They will be notified.
          </Text>
          <Select
            value={selectedUserId}
            onChange={(e) => setSelectedUserId(e.target.value)}
          >
            <option value="" disabled>
              Select a member
            </option>
            {members?.map((member) => (
              <option key={member.user.id} value={member.user.id}>
                {member.user.displayName || member.user.email}
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setReassignModalOpen(false)}>
              Cancel
            </Button>
            <Button
              color="primary"
              onClick={confirmReassign}
              disabled={!selectedUserId || reassignWishlist.isPending}
            >
              {reassignWishlist.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Assign
            </Button>
          </div>
        </Stack>
      </Modal>
      </div>
    </AppLayout>
  );
}
