'use client';

import { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow, format } from 'date-fns';
import {
  ArchiveRestore,
  Calendar,
  Gift,
  Trash2,
  User,
  Users,
  X,
  AlertTriangle,
} from 'lucide-react';
import { notifications } from '@/shared/lib/toast';
import { ElevationModal } from '../_components/ElevationModal';

export default function AdminRecoveryPage() {
  const [activeTab, setActiveTab] = useState<'users' | 'events'>('users');
  const [showElevationModal, setShowElevationModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  // Restore event modal
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [restoreReason, setRestoreReason] = useState('');

  const utils = trpc.useUtils();

  // Queries
  const { data: pendingDeletionUsers, isLoading: loadingUsers } =
    trpc.admin.getUsersPendingDeletion.useQuery({});

  const { data: deletedEvents, isLoading: loadingEvents } =
    trpc.admin.getDeletedEvents.useQuery({});

  // Mutations
  const cancelDeletionMutation = trpc.admin.cancelUserDeletion.useMutation({
    onSuccess: () => {
      notifications.success('User deletion cancelled');
      utils.admin.getUsersPendingDeletion.invalidate();
    },
    onError: handleMutationError,
  });

  const restoreEventMutation = trpc.admin.restoreEvent.useMutation({
    onSuccess: () => {
      notifications.success('Event restored');
      setSelectedEventId(null);
      setRestoreReason('');
      utils.admin.getDeletedEvents.invalidate();
    },
    onError: handleMutationError,
  });

  function handleMutationError(error: { message: string }) {
    if (error.message === 'REAUTH_REQUIRED') {
      setShowElevationModal(true);
    } else {
      notifications.error('Action failed', error.message);
    }
  }

  const isPending = cancelDeletionMutation.isPending || restoreEventMutation.isPending;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="p-2 rounded-lg bg-success/10">
          <ArchiveRestore className="h-6 w-6 text-success" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">GDPR Recovery Tools</h1>
          <p className="text-base-content/60">
            Recover deleted events and cancel pending user deletions
          </p>
        </div>
      </div>

      {/* Info Alert */}
      <div className="alert alert-info">
        <AlertTriangle className="h-5 w-5" />
        <div>
          <p className="font-medium">Data Recovery Policy</p>
          <p className="text-sm">
            In compliance with GDPR, users have the right to request restoration of their data during the deletion grace period.
            All recovery actions are logged in the audit trail.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="tabs tabs-boxed bg-base-200 p-1 w-fit">
        <button
          className={`tab ${activeTab === 'users' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('users')}
        >
          <User className="h-4 w-4 mr-2" />
          Pending Deletions ({pendingDeletionUsers?.total ?? 0})
        </button>
        <button
          className={`tab ${activeTab === 'events' ? 'tab-active' : ''}`}
          onClick={() => setActiveTab('events')}
        >
          <Calendar className="h-4 w-4 mr-2" />
          Deleted Events ({deletedEvents?.total ?? 0})
        </button>
      </div>

      {/* Users Pending Deletion Tab */}
      {activeTab === 'users' && (
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Trash2 className="h-5 w-5 text-error" />
              Users with Pending Deletion
            </h3>

            {loadingUsers ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-20 w-full" />
                ))}
              </div>
            ) : pendingDeletionUsers?.items.length === 0 ? (
              <div className="text-center py-8 text-base-content/60">
                <Users className="h-12 w-12 mx-auto mb-3 text-base-content/30" />
                <p>No users with pending deletions</p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingDeletionUsers?.items.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center justify-between p-4 bg-base-200 rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="avatar placeholder">
                        <div className="bg-error/20 text-error rounded-full w-10">
                          <span>{user.displayName?.[0]?.toUpperCase() || '?'}</span>
                        </div>
                      </div>
                      <div>
                        <Link
                          href={`/admin/users/${user.id}`}
                          className="font-medium hover:underline"
                        >
                          {user.displayName}
                        </Link>
                        <p className="text-sm text-base-content/60">{user.maskedEmail}</p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-base-content/50">
                          <span>{user.wishlistCount} wishlists</span>
                          <span>{user.dibCount} dibs</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        {user.daysUntilDeletion !== null && (
                          <span
                            className={`badge ${
                              user.daysUntilDeletion <= 3
                                ? 'badge-error'
                                : user.daysUntilDeletion <= 7
                                  ? 'badge-warning'
                                  : 'badge-info'
                            }`}
                          >
                            {user.daysUntilDeletion} day(s) remaining
                          </span>
                        )}
                        {user.deletionScheduledFor && (
                          <p className="text-xs text-base-content/50 mt-1">
                            Scheduled: {format(new Date(user.deletionScheduledFor), 'PPP')}
                          </p>
                        )}
                      </div>
                      <button
                        className="btn btn-sm btn-success btn-outline"
                        onClick={() => {
                          const reason = prompt('Enter reason for cancelling deletion:');
                          if (reason?.trim()) {
                            setPendingAction(() => () =>
                              cancelDeletionMutation.mutate({
                                userId: user.id,
                                reason: reason.trim(),
                              })
                            );
                            cancelDeletionMutation.mutate({
                              userId: user.id,
                              reason: reason.trim(),
                            });
                          }
                        }}
                        disabled={isPending}
                      >
                        <ArchiveRestore className="h-4 w-4 mr-1" />
                        Cancel Deletion
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Deleted Events Tab */}
      {activeTab === 'events' && (
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body">
            <h3 className="font-semibold mb-4 flex items-center gap-2">
              <Calendar className="h-5 w-5 text-warning" />
              Soft-Deleted Events
            </h3>

            {loadingEvents ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="skeleton h-20 w-full" />
                ))}
              </div>
            ) : deletedEvents?.items.length === 0 ? (
              <div className="text-center py-8 text-base-content/60">
                <Calendar className="h-12 w-12 mx-auto mb-3 text-base-content/30" />
                <p>No deleted events to recover</p>
              </div>
            ) : (
              <div className="space-y-3">
                {deletedEvents?.items.map((event) => (
                  <div
                    key={event.id}
                    className="flex items-center justify-between p-4 bg-base-200 rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="p-2 bg-warning/20 rounded-lg">
                        <Calendar className="h-5 w-5 text-warning" />
                      </div>
                      <div>
                        <Link
                          href={`/admin/events/${event.id}`}
                          className="font-medium hover:underline"
                        >
                          {event.name}
                        </Link>
                        <p className="text-sm text-base-content/60">
                          {event.group.name}
                        </p>
                        <div className="flex items-center gap-3 mt-1 text-xs text-base-content/50">
                          <span>
                            <Gift className="h-3 w-3 inline mr-1" />
                            {event.wishlistCount} wishlists
                          </span>
                          <span>
                            Date: {format(new Date(event.startDate), 'PP')}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xs text-base-content/50">
                          Deleted{' '}
                          {event.deletedAt
                            ? formatDistanceToNow(new Date(event.deletedAt), {
                                addSuffix: true,
                              })
                            : 'unknown'}
                        </p>
                      </div>
                      <button
                        className="btn btn-sm btn-success btn-outline"
                        onClick={() => setSelectedEventId(event.id)}
                        disabled={isPending}
                      >
                        <ArchiveRestore className="h-4 w-4 mr-1" />
                        Restore
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Restore Event Modal */}
      {selectedEventId && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Restore Deleted Event</h3>
              <button
                onClick={() => {
                  setSelectedEventId(null);
                  setRestoreReason('');
                }}
                className="btn btn-sm btn-circle btn-ghost"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-success">
                <ArchiveRestore className="h-4 w-4" />
                <span className="text-sm">
                  This will restore the event and make it active again. All associated wishlists will become visible.
                </span>
              </div>
              <div>
                <label className="label">
                  <span className="label-text">Reason for restoring *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={restoreReason}
                  onChange={(e) => setRestoreReason(e.target.value)}
                  placeholder="Explain why you're restoring this event..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  className="btn btn-ghost"
                  onClick={() => {
                    setSelectedEventId(null);
                    setRestoreReason('');
                  }}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-success"
                  onClick={() => {
                    if (restoreReason.trim()) {
                      setPendingAction(() => () =>
                        restoreEventMutation.mutate({
                          eventId: selectedEventId,
                          reason: restoreReason.trim(),
                        })
                      );
                      restoreEventMutation.mutate({
                        eventId: selectedEventId,
                        reason: restoreReason.trim(),
                      });
                    }
                  }}
                  disabled={!restoreReason.trim() || isPending}
                >
                  {isPending ? 'Restoring...' : 'Restore Event'}
                </button>
              </div>
            </div>
          </div>
          <div
            className="modal-backdrop"
            onClick={() => {
              setSelectedEventId(null);
              setRestoreReason('');
            }}
          >
            <button>close</button>
          </div>
        </div>
      )}

      {/* Elevation Modal */}
      <ElevationModal
        opened={showElevationModal}
        onClose={() => {
          setShowElevationModal(false);
          setPendingAction(null);
        }}
        onElevated={() => {
          setShowElevationModal(false);
          if (pendingAction) {
            pendingAction();
            setPendingAction(null);
          }
        }}
      />
    </div>
  );
}
