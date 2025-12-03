'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { format, formatDistanceToNow } from 'date-fns';
import {
  Gift,
  ArrowLeft,
  Shield,
  User,
  Calendar,
  Users2,
  Eye,
  Trash2,
  ChevronLeft,
  ChevronRight,
  X,
  AlertTriangle,
  ExternalLink,
  ShoppingCart,
  Lightbulb,
} from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

export default function AdminWishlistDetailPage() {
  const params = useParams();
  const router = useRouter();
  const wishlistId = params.id as string;

  const [itemsPage, setItemsPage] = useState(0);
  const [deleteItemId, setDeleteItemId] = useState<string | null>(null);
  const [deleteConfirmed, setDeleteConfirmed] = useState(false);

  const utils = trpc.useUtils();
  const pageSize = 20;

  const { data: wishlist, isLoading, error } = trpc.admin.getWishlist.useQuery({ wishlistId });

  const { data: items, isLoading: itemsLoading } = trpc.admin.getWishlistItems.useQuery({
    wishlistId,
    cursor: itemsPage * pageSize,
    limit: pageSize,
  });

  const checkDeleteQuery = trpc.item.checkDelete.useQuery(
    { id: deleteItemId ?? '' },
    { enabled: !!deleteItemId }
  );

  const deleteMutation = trpc.item.delete.useMutation({
    onSuccess: () => {
      notifications.success('Item deleted');
      setDeleteItemId(null);
      setDeleteConfirmed(false);
      utils.admin.getWishlistItems.invalidate({ wishlistId });
      utils.admin.getWishlist.invalidate({ wishlistId });
    },
    onError: (error) => {
      notifications.error('Failed to delete item', error.message);
    },
  });

  const handleDelete = () => {
    if (!deleteItemId) return;
    deleteMutation.mutate({
      id: deleteItemId,
      confirmedContact: deleteConfirmed,
    });
  };

  const closeDeleteModal = () => {
    setDeleteItemId(null);
    setDeleteConfirmed(false);
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <div className="skeleton h-10 w-10" />
          <div>
            <div className="skeleton h-6 w-48 mb-2" />
            <div className="skeleton h-4 w-32" />
          </div>
        </div>
        <div className="skeleton h-64" />
      </div>
    );
  }

  if (error || !wishlist) {
    return (
      <div className="text-center py-12">
        <Gift className="h-12 w-12 mx-auto mb-4 text-base-content/30" />
        <p className="text-base-content/60">Wishlist not found</p>
        <button className="btn btn-ghost mt-4" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Go back
        </button>
      </div>
    );
  }

  const deleteItem = items?.items.find((i) => i.id === deleteItemId);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <button onClick={() => router.back()} className="btn btn-ghost btn-sm btn-square">
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="avatar placeholder">
            <div className="bg-primary/10 text-primary rounded-full w-12 h-12 flex items-center justify-center">
              <Gift className="h-6 w-6" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold">{wishlist.name}</h2>
              <span className={`badge badge-sm ${wishlist.status === 'ACTIVE' ? 'badge-success' : 'badge-ghost'}`}>
                {wishlist.status}
              </span>
              <span className="badge badge-sm badge-ghost">{wishlist.type}</span>
            </div>
            <div className="flex items-center gap-2 text-base-content/60 text-sm">
              {wishlist.event && (
                <>
                  <Link
                    href={`/admin/events/${wishlist.event.id}`}
                    className="text-primary hover:underline flex items-center gap-1"
                  >
                    {wishlist.event.icon && <span>{wishlist.event.icon}</span>}
                    {wishlist.event.name}
                  </Link>
                  <span>in</span>
                </>
              )}
              {wishlist.group && (
                <Link
                  href={`/admin/groups/${wishlist.group.id}`}
                  className="text-primary hover:underline"
                >
                  {wishlist.group.name}
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Wishlist Info */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-base-content/60">Owner</p>
              <div className="flex items-center gap-2 mt-1">
                <div className="avatar placeholder">
                  <div className="bg-base-200 text-base-content/50 rounded-full w-6 h-6">
                    <User className="h-3 w-3" />
                  </div>
                </div>
                <div>
                  <Link href={`/admin/users/${wishlist.owner.id}`} className="text-sm font-medium hover:underline">
                    {wishlist.owner.displayName}
                  </Link>
                  <p className="text-xs text-base-content/60 font-mono">{wishlist.owner.maskedEmail}</p>
                </div>
              </div>
            </div>
            <div>
              <p className="text-sm text-base-content/60">Items</p>
              <p className="text-lg font-bold">{wishlist.itemCount}</p>
            </div>
            <div>
              <p className="text-sm text-base-content/60">Created</p>
              <p className="text-sm">
                {format(new Date(wishlist.createdAt), 'MMM d, yyyy')}
                <span className="text-base-content/50 ml-1 text-xs">
                  ({formatDistanceToNow(new Date(wishlist.createdAt), { addSuffix: true })})
                </span>
              </p>
            </div>
            <div>
              <p className="text-sm text-base-content/60">Can Edit Items</p>
              <span className={`badge badge-sm ${wishlist.canEditItems ? 'badge-success' : 'badge-ghost'}`}>
                {wishlist.canEditItems ? 'Yes' : 'No'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Items Table */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body pb-0">
          <div className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Items ({items?.total ?? 0})</h3>
          </div>
        </div>
        <div className="card-body pt-4">
          {itemsLoading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="skeleton h-12" />
              ))}
            </div>
          ) : items?.items.length === 0 ? (
            <div className="text-center py-8 text-base-content/60">
              <ShoppingCart className="h-8 w-8 mx-auto mb-2 text-base-content/50" />
              <p>No items in this wishlist</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <thead>
                    <tr>
                      <th>Item</th>
                      <th>Price</th>
                      <th>Priority</th>
                      <th>Dibs</th>
                      <th>Created</th>
                      {wishlist.canEditItems && <th>Actions</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {items?.items.map((item) => (
                      <tr key={item.id} className="hover:bg-base-200/50">
                        <td>
                          <div className="flex items-center gap-3">
                            {item.thumbnailUrl ? (
                              <div className="avatar">
                                <div className="w-10 h-10 rounded">
                                  <img src={item.thumbnailUrl} alt={item.name} />
                                </div>
                              </div>
                            ) : (
                              <div className="avatar placeholder">
                                <div className="bg-base-200 text-base-content/50 rounded w-10 h-10 flex items-center justify-center">
                                  {item.type === 'GIFT_IDEA' ? (
                                    <Lightbulb className="h-4 w-4" />
                                  ) : (
                                    <Gift className="h-4 w-4" />
                                  )}
                                </div>
                              </div>
                            )}
                            <div>
                              <div className="font-medium flex items-center gap-2">
                                {item.name}
                                {item.type === 'GIFT_IDEA' && (
                                  <span className="badge badge-xs badge-info">Gift Idea</span>
                                )}
                              </div>
                              {item.url && (
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-xs text-primary hover:underline flex items-center gap-1"
                                >
                                  <ExternalLink className="h-3 w-3" />
                                  View link
                                </a>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          {item.price ? (
                            <span className="font-medium">${Number(item.price).toFixed(2)}</span>
                          ) : (
                            <span className="text-base-content/50">-</span>
                          )}
                        </td>
                        <td>
                          <span className={`badge badge-sm ${
                            item.priority === 'HIGH' ? 'badge-error' :
                            item.priority === 'MEDIUM' ? 'badge-warning' :
                            'badge-ghost'
                          }`}>
                            {item.priority}
                          </span>
                        </td>
                        <td>
                          {item.dibCount > 0 ? (
                            <div className="flex items-center gap-2">
                              <span className={`badge badge-sm ${item.hasPurchasedDib ? 'badge-success' : 'badge-info'}`}>
                                {item.dibCount} dib{item.dibCount !== 1 ? 's' : ''}
                              </span>
                              {item.hasPurchasedDib && (
                                <span className="text-xs text-success">Purchased</span>
                              )}
                            </div>
                          ) : (
                            <span className="text-base-content/50">None</span>
                          )}
                        </td>
                        <td>
                          <span className="text-sm text-base-content/70">
                            {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                          </span>
                        </td>
                        {wishlist.canEditItems && (
                          <td>
                            <button
                              onClick={() => setDeleteItemId(item.id)}
                              className="btn btn-ghost btn-xs text-error hover:bg-error/10"
                              title={item.hasPurchasedDib ? 'Cannot delete - item has been purchased' : 'Delete item'}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Items Pagination */}
              {items && items.total > pageSize && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-base-300">
                  <p className="text-sm text-base-content/60">
                    Showing {itemsPage * pageSize + 1} to {Math.min((itemsPage + 1) * pageSize, items.total)} of {items.total}
                  </p>
                  <div className="join">
                    <button
                      className="join-item btn btn-sm"
                      onClick={() => setItemsPage((p) => p - 1)}
                      disabled={itemsPage === 0}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      className="join-item btn btn-sm"
                      onClick={() => setItemsPage((p) => p + 1)}
                      disabled={!items.nextCursor}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Privacy notice */}
      <div className="alert alert-info">
        <Shield className="h-5 w-5" />
        <div>
          <p className="font-medium">Privacy Protection</p>
          <p className="text-sm">
            All actions are logged in the audit trail. User emails are masked.
            {wishlist.canEditItems
              ? ' You have EDIT_ITEMS permission for this group.'
              : ' You do not have permission to edit items.'}
          </p>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteItemId && deleteItem && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Delete Item</h3>
              <button onClick={closeDeleteModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <p className="text-sm">
                Are you sure you want to delete <strong>{deleteItem.name}</strong>?
              </p>

              {checkDeleteQuery.isLoading ? (
                <div className="flex items-center justify-center py-4">
                  <span className="loading loading-spinner loading-sm" />
                </div>
              ) : checkDeleteQuery.data?.isPurchased ? (
                <div className="alert alert-error">
                  <AlertTriangle className="h-4 w-4" />
                  <div>
                    <p className="font-medium">Cannot delete this item</p>
                    <p className="text-sm">
                      This item has been marked as purchased. Deleting it would cause confusion.
                    </p>
                  </div>
                </div>
              ) : checkDeleteQuery.data?.requiresConfirmation ? (
                <div className="space-y-3">
                  <div className="alert alert-warning">
                    <AlertTriangle className="h-4 w-4" />
                    <div>
                      <p className="font-medium">This item has active dibs</p>
                      <p className="text-sm">
                        Dibbed by: {checkDeleteQuery.data.dibberNames.join(', ')}
                      </p>
                    </div>
                  </div>
                  <label className="flex items-start gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={deleteConfirmed}
                      onChange={(e) => setDeleteConfirmed(e.target.checked)}
                      className="checkbox checkbox-sm checkbox-warning mt-0.5"
                    />
                    <span className="text-sm">
                      I confirm that the dibber(s) have been contacted and it&apos;s okay to delete this item
                    </span>
                  </label>
                </div>
              ) : (
                <div className="alert alert-info">
                  <Gift className="h-4 w-4" />
                  <span className="text-sm">This item has no dibs and can be safely deleted.</span>
                </div>
              )}

              <div className="flex justify-end gap-2 mt-4">
                <button className="btn btn-ghost" onClick={closeDeleteModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-error"
                  onClick={handleDelete}
                  disabled={
                    deleteMutation.isPending ||
                    checkDeleteQuery.isLoading ||
                    checkDeleteQuery.data?.isPurchased ||
                    (checkDeleteQuery.data?.requiresConfirmation && !deleteConfirmed)
                  }
                >
                  {deleteMutation.isPending ? 'Deleting...' : 'Delete Item'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeDeleteModal}>
            <button>close</button>
          </div>
        </div>
      )}
    </div>
  );
}
