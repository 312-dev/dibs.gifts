'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { format, formatDistanceToNow, isPast, isFuture } from 'date-fns';
import { WishlistType, WishlistStatus } from '@/shared/types/wishlist-types';
import {
  Calendar,
  ArrowLeft,
  Shield,
  Users2,
  ListChecks,
  CheckCircle,
  XCircle,
  Play,
  Pause,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
  Settings,
  Clock,
  Gift,
} from 'lucide-react';
import { notifications } from '@/shared/lib/toast';
import { ElevationModal } from '../../_components/ElevationModal';
import { useElevation, isReauthRequired } from '../../_hooks/useElevation';

type ActionType = 'deactivate' | 'reactivate' | 'delete';

export default function AdminEventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const eventId = params.id as string;

  const [activeAction, setActiveAction] = useState<ActionType | null>(null);
  const [reason, setReason] = useState('');
  const [wishlistsPage, setWishlistsPage] = useState(0);

  const {
    showElevationModal,
    onElevated,
    onElevationCancelled,
    withElevation,
  } = useElevation();

  const utils = trpc.useUtils();
  const pageSize = 10;

  const { data: event, isLoading, error } = trpc.admin.getEvent.useQuery({ eventId });

  const { data: wishlists, isLoading: wishlistsLoading } = trpc.admin.getEventWishlists.useQuery({
    eventId,
    cursor: wishlistsPage * pageSize,
    limit: pageSize,
  });

  const deactivateMutation = trpc.admin.deactivateEvent.useMutation({
    onSuccess: () => {
      notifications.success('Event deactivated');
      setActiveAction(null);
      setReason('');
      utils.admin.getEvent.invalidate({ eventId });
    },
    onError: (error) => {
      if (isReauthRequired(error)) {
        withElevation(() => {
          if (reason.trim()) {
            deactivateMutation.mutate({ eventId, reason: reason.trim() });
          }
        });
        return;
      }
      notifications.error('Failed to deactivate event', error.message);
    },
  });

  const reactivateMutation = trpc.admin.reactivateEvent.useMutation({
    onSuccess: () => {
      notifications.success('Event reactivated');
      setActiveAction(null);
      setReason('');
      utils.admin.getEvent.invalidate({ eventId });
    },
    onError: (error) => {
      if (isReauthRequired(error)) {
        withElevation(() => {
          if (reason.trim()) {
            reactivateMutation.mutate({ eventId, reason: reason.trim() });
          }
        });
        return;
      }
      notifications.error('Failed to reactivate event', error.message);
    },
  });

  const deleteMutation = trpc.admin.deleteEvent.useMutation({
    onSuccess: () => {
      notifications.success('Event deleted');
      router.push('/admin/events');
    },
    onError: (error) => {
      if (isReauthRequired(error)) {
        withElevation(() => {
          if (reason.trim()) {
            deleteMutation.mutate({ eventId, reason: reason.trim() });
          }
        });
        return;
      }
      notifications.error('Failed to delete event', error.message);
    },
  });

  const isPending = deactivateMutation.isPending || reactivateMutation.isPending || deleteMutation.isPending;

  const executeAction = (action: ActionType) => {
    if (!reason.trim()) return;
    switch (action) {
      case 'deactivate':
        deactivateMutation.mutate({ eventId, reason: reason.trim() });
        break;
      case 'reactivate':
        reactivateMutation.mutate({ eventId, reason: reason.trim() });
        break;
      case 'delete':
        deleteMutation.mutate({ eventId, reason: reason.trim() });
        break;
    }
  };

  const closeModal = () => {
    setActiveAction(null);
    setReason('');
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="skeleton h-64" />
          <div className="skeleton h-64" />
        </div>
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="text-center py-12">
        <Calendar className="h-12 w-12 mx-auto mb-4 text-base-content/30" />
        <p className="text-base-content/60">Event not found</p>
        <button className="btn btn-ghost mt-4" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Go back
        </button>
      </div>
    );
  }

  const eventDate = new Date(event.startDate);
  const isUpcoming = isFuture(eventDate);
  const isPastEvent = isPast(eventDate);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/events" className="btn btn-ghost btn-sm btn-square">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="avatar placeholder">
            <div className="bg-primary/10 text-primary rounded-full w-12 h-12 flex items-center justify-center">
              {event.icon ? (
                <span className="text-2xl">{event.icon}</span>
              ) : (
                <Calendar className="h-6 w-6" />
              )}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold">{event.name}</h2>
              {event.deletedAt ? (
                <span className="badge badge-error">Deleted</span>
              ) : event.isActive ? (
                <span className="badge badge-success">Active</span>
              ) : (
                <span className="badge badge-warning">Inactive</span>
              )}
            </div>
            <div className="flex items-center gap-2 text-base-content/60">
              <span>in</span>
              <Link
                href={`/admin/groups/${event.group.id}`}
                className="text-primary hover:underline"
              >
                {event.group.name}
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Event Info */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body pb-0">
            <h3 className="font-semibold">Event Information</h3>
          </div>
          <div className="card-body space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-base-content/60">Event ID</p>
                <p className="font-mono text-sm truncate" title={event.id}>{event.id}</p>
              </div>
              <div>
                <p className="text-sm text-base-content/60">Event Date</p>
                <p className="text-sm flex items-center gap-1">
                  {isUpcoming ? (
                    <Clock className="h-3.5 w-3.5 text-info" />
                  ) : (
                    <CheckCircle className="h-3.5 w-3.5 text-success" />
                  )}
                  {format(eventDate, 'MMM d, yyyy')}
                  <span className="text-base-content/50 ml-1">
                    ({formatDistanceToNow(eventDate, { addSuffix: true })})
                  </span>
                </p>
              </div>
              {event.endDate && (
                <div>
                  <p className="text-sm text-base-content/60">End Date</p>
                  <p className="text-sm">{format(new Date(event.endDate), 'MMM d, yyyy')}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-base-content/60">Created</p>
                <p className="text-sm">
                  {format(new Date(event.createdAt), 'MMM d, yyyy')}
                </p>
              </div>
            </div>

            {event.description && (
              <div className="pt-4 border-t border-base-200">
                <p className="text-sm text-base-content/60 mb-1">Description</p>
                <p className="text-sm">{event.description}</p>
              </div>
            )}

            {/* Creator */}
            {event.createdBy && (
              <div className="pt-4 border-t border-base-200">
                <p className="text-sm text-base-content/60 mb-2">Created By</p>
                <div className="flex items-center gap-3">
                  <div className="avatar placeholder">
                    <div className="bg-base-200 text-base-content/50 rounded-full w-8 h-8">
                      <span className="text-xs">{event.createdBy.displayName[0]}</span>
                    </div>
                  </div>
                  <div>
                    <div className="font-medium text-sm">{event.createdBy.displayName}</div>
                    <div className="text-xs text-base-content/60 font-mono">
                      {event.createdBy.maskedEmail}
                    </div>
                  </div>
                  <Link href={`/admin/users/${event.createdBy.id}`} className="btn btn-ghost btn-xs ml-auto">
                    <Eye className="h-3.5 w-3.5" />
                    View
                  </Link>
                </div>
              </div>
            )}

            {/* Stats */}
            <div className="pt-4 border-t border-base-200">
              <p className="text-sm text-base-content/60 mb-2">Statistics</p>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-base-200/50 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <Users2 className="h-4 w-4" />
                    <span className="text-lg font-bold">{event.participantCount}</span>
                  </div>
                  <p className="text-xs text-base-content/60">Participants</p>
                </div>
                <div className="bg-base-200/50 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <ListChecks className="h-4 w-4" />
                    <span className="text-lg font-bold">{event.wishlistCount}</span>
                  </div>
                  <p className="text-xs text-base-content/60">Wishlists</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Settings & Actions */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body pb-0">
            <h3 className="font-semibold flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Settings & Actions
            </h3>
          </div>
          <div className="card-body space-y-4">
            {/* Event Settings */}
            <div>
              <p className="text-sm text-base-content/60 mb-2">Event Settings</p>
              <div className="flex flex-wrap gap-2">
                <span className="badge badge-sm badge-ghost">
                  Mode: {event.membershipMode.replace(/_/g, ' ')}
                </span>
                <span className="badge badge-sm badge-ghost">
                  Lists: {event.listMode.replace(/_/g, ' ')}
                </span>
                {event.confettiStyle !== 'none' && (
                  <span className="badge badge-sm badge-info">
                    Confetti: {event.confettiStyle.replace(/-/g, ' ')}
                  </span>
                )}
              </div>
            </div>

            {/* Admin Actions */}
            {!event.deletedAt && (
              <div className="pt-4 border-t border-base-200">
                <p className="text-sm text-base-content/60 mb-2">Admin Actions</p>
                <div className="space-y-2">
                  {/* Activate/Deactivate */}
                  {event.isActive ? (
                    <button
                      onClick={() => setActiveAction('deactivate')}
                      className="w-full flex items-center gap-3 p-3 rounded-lg border border-base-300 hover:bg-base-200 transition-colors text-left"
                    >
                      <Pause className="h-5 w-5 text-warning" />
                      <div>
                        <p className="font-medium">Deactivate Event</p>
                        <p className="text-xs text-base-content/60">Hide the event from users</p>
                      </div>
                    </button>
                  ) : (
                    <button
                      onClick={() => setActiveAction('reactivate')}
                      className="w-full flex items-center gap-3 p-3 rounded-lg border border-base-300 hover:bg-base-200 transition-colors text-left"
                    >
                      <Play className="h-5 w-5 text-success" />
                      <div>
                        <p className="font-medium">Reactivate Event</p>
                        <p className="text-xs text-base-content/60">Make the event visible again</p>
                      </div>
                    </button>
                  )}

                  {/* Delete */}
                  <button
                    onClick={() => setActiveAction('delete')}
                    className="w-full flex items-center gap-3 p-3 rounded-lg border border-error/30 hover:bg-error/10 transition-colors text-left"
                  >
                    <Trash2 className="h-5 w-5 text-error" />
                    <div>
                      <p className="font-medium text-error">Delete Event</p>
                      <p className="text-xs text-base-content/60">Soft delete - can be viewed in audit logs</p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            {event.deletedAt && (
              <div className="pt-4 border-t border-base-200">
                <div className="alert alert-error">
                  <Trash2 className="h-4 w-4" />
                  <div>
                    <p className="font-medium">Event Deleted</p>
                    <p className="text-sm">
                      Deleted {formatDistanceToNow(new Date(event.deletedAt), { addSuffix: true })}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Wishlists */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body pb-0">
          <div className="flex items-center gap-2">
            <Gift className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Wishlists ({event.wishlistCount})</h3>
          </div>
        </div>
        <div className="card-body pt-4">
          {wishlistsLoading ? (
            <div className="space-y-2">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="skeleton h-12" />
              ))}
            </div>
          ) : wishlists?.items.length === 0 ? (
            <div className="text-center py-8 text-base-content/60">
              <Gift className="h-8 w-8 mx-auto mb-2 text-base-content/50" />
              <p>No wishlists for this event</p>
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="table table-zebra">
                  <thead>
                    <tr>
                      <th>Wishlist</th>
                      <th>Owner</th>
                      <th>Items</th>
                      <th>Status</th>
                      <th>Created</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {wishlists?.items.map((wishlist) => (
                      <tr key={wishlist.id} className="hover:bg-base-200/50">
                        <td>
                          <div className="font-medium">{wishlist.name}</div>
                          <div className="text-xs text-base-content/60 badge badge-ghost badge-xs">
                            {wishlist.type}
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="avatar placeholder">
                              <div className="bg-base-200 text-base-content/50 rounded-full w-6 h-6">
                                <span className="text-xs">{wishlist.owner.displayName[0]}</span>
                              </div>
                            </div>
                            <div>
                              <div className="text-sm font-medium">{wishlist.owner.displayName}</div>
                              <div className="text-xs text-base-content/60 font-mono">
                                {wishlist.owner.maskedEmail}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="font-medium">{wishlist.itemCount}</span>
                        </td>
                        <td>
                          <span className={`badge badge-sm ${wishlist.status === WishlistStatus.ACTIVE ? 'badge-success' : 'badge-ghost'}`}>
                            {wishlist.status}
                          </span>
                        </td>
                        <td>
                          <span className="text-sm text-base-content/70">
                            {formatDistanceToNow(new Date(wishlist.createdAt), { addSuffix: true })}
                          </span>
                        </td>
                        <td>
                          <div className="flex items-center gap-1">
                            <Link href={`/admin/wishlists/${wishlist.id}`}>
                              <button className="btn btn-ghost btn-xs">
                                <Eye className="h-3.5 w-3.5" />
                                View
                              </button>
                            </Link>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Wishlists Pagination */}
              {wishlists && wishlists.total > pageSize && (
                <div className="flex items-center justify-between mt-4 pt-4 border-t border-base-300">
                  <p className="text-sm text-base-content/60">
                    Showing {wishlistsPage * pageSize + 1} to {Math.min((wishlistsPage + 1) * pageSize, wishlists.total)} of {wishlists.total}
                  </p>
                  <div className="join">
                    <button
                      className="join-item btn btn-sm"
                      onClick={() => setWishlistsPage((p) => p - 1)}
                      disabled={wishlistsPage === 0}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      className="join-item btn btn-sm"
                      onClick={() => setWishlistsPage((p) => p + 1)}
                      disabled={!wishlists.nextCursor}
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
          </p>
        </div>
      </div>

      {/* Deactivate Modal */}
      {activeAction === 'deactivate' && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Deactivate Event</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-warning">
                <Pause className="h-4 w-4" />
                <span className="text-sm">
                  This will hide the event from all users. Wishlists will remain but won&apos;t be accessible.
                </span>
              </div>
              <div>
                <label className="label">
                  <span className="label-text">Reason *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why you're deactivating this event..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-warning"
                  onClick={() => executeAction('deactivate')}
                  disabled={!reason.trim() || isPending}
                >
                  {isPending ? 'Deactivating...' : 'Deactivate Event'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Reactivate Modal */}
      {activeAction === 'reactivate' && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Reactivate Event</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-info">
                <Play className="h-4 w-4" />
                <span className="text-sm">
                  This will make the event visible to users again.
                </span>
              </div>
              <div>
                <label className="label">
                  <span className="label-text">Reason *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why you're reactivating this event..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-success"
                  onClick={() => executeAction('reactivate')}
                  disabled={!reason.trim() || isPending}
                >
                  {isPending ? 'Reactivating...' : 'Reactivate Event'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Delete Modal */}
      {activeAction === 'delete' && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Delete Event</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-error">
                <Trash2 className="h-4 w-4" />
                <span className="text-sm">
                  This will soft-delete the event. It will no longer be visible to users but can be viewed in audit logs.
                </span>
              </div>
              <div>
                <label className="label">
                  <span className="label-text">Reason *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why you're deleting this event..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-error"
                  onClick={() => executeAction('delete')}
                  disabled={!reason.trim() || isPending}
                >
                  {isPending ? 'Deleting...' : 'Delete Event'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Elevation Modal */}
      <ElevationModal
        opened={showElevationModal}
        onClose={onElevationCancelled}
        onElevated={onElevated}
        title="Re-authenticate Required"
        description="This action requires you to confirm your identity before proceeding."
      />
    </div>
  );
}
