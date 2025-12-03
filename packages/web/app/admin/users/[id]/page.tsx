'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow, format } from 'date-fns';
import { SystemRole } from '@/shared/types/system-role';
import {
  User,
  ArrowLeft,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Ban,
  CheckCircle,
  Key,
  MapPin,
  CreditCard,
  LogOut,
  Trash2,
  Edit,
  Undo2,
  X,
  ArchiveRestore,
  List,
  Gift,
} from 'lucide-react';
import { notifications } from '@/shared/lib/toast';
import { ElevationModal } from '../../_components/ElevationModal';

const roleConfig: Record<SystemRole, { label: string; badge: string; icon: React.ReactNode }> = {
  [SystemRole.USER]: { label: 'User', badge: 'badge-ghost', icon: <User className="h-3 w-3" /> },
  [SystemRole.SUPPORT]: { label: 'Support', badge: 'badge-info', icon: <Shield className="h-3 w-3" /> },
  [SystemRole.ADMIN]: { label: 'Admin', badge: 'badge-warning', icon: <ShieldCheck className="h-3 w-3" /> },
  [SystemRole.SUPER_ADMIN]: { label: 'Super Admin', badge: 'badge-error', icon: <ShieldAlert className="h-3 w-3" /> },
};

type ActionType =
  | 'suspend'
  | 'unsuspend'
  | 'clearPassword'
  | 'clearAddress'
  | 'clearPayment'
  | 'terminateSessions'
  | 'cancelDeletion'
  | 'editName'
  | 'unarchiveWishlist';

export default function AdminUserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const userId = params.id as string;

  const [activeAction, setActiveAction] = useState<ActionType | null>(null);
  const [reason, setReason] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [showElevationModal, setShowElevationModal] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [selectedWishlistId, setSelectedWishlistId] = useState<string | null>(null);
  const [showRecoverySection, setShowRecoverySection] = useState(false);

  const utils = trpc.useUtils();

  const { data: user, isLoading, error } = trpc.admin.getUserDetails.useQuery({ userId });

  // Recovery data queries
  const { data: recoverySummary } = trpc.admin.getUserRecoverySummary.useQuery(
    { userId },
    { enabled: !!userId }
  );

  const { data: archivedWishlists, refetch: refetchArchivedWishlists } = trpc.admin.getUserArchivedWishlists.useQuery(
    { userId },
    { enabled: !!userId && showRecoverySection }
  );

  // Mutations
  const suspendMutation = trpc.admin.suspendUser.useMutation({
    onSuccess: () => {
      notifications.success('User suspended');
      setActiveAction(null);
      setReason('');
      utils.admin.getUserDetails.invalidate({ userId });
    },
    onError: handleMutationError('suspend'),
  });

  const unsuspendMutation = trpc.admin.unsuspendUser.useMutation({
    onSuccess: () => {
      notifications.success('User unsuspended');
      setActiveAction(null);
      utils.admin.getUserDetails.invalidate({ userId });
    },
    onError: handleMutationError('unsuspend'),
  });

  const clearPasswordMutation = trpc.admin.clearUserPassword.useMutation({
    onSuccess: () => {
      notifications.success('Password cleared');
      setActiveAction(null);
      setReason('');
      utils.admin.getUserDetails.invalidate({ userId });
    },
    onError: handleMutationError('clearPassword'),
  });

  const clearAddressMutation = trpc.admin.clearUserAddress.useMutation({
    onSuccess: () => {
      notifications.success('Address cleared');
      setActiveAction(null);
      setReason('');
      utils.admin.getUserDetails.invalidate({ userId });
    },
    onError: handleMutationError('clearAddress'),
  });

  const clearPaymentMutation = trpc.admin.clearUserPaymentMethods.useMutation({
    onSuccess: () => {
      notifications.success('Payment methods cleared');
      setActiveAction(null);
      setReason('');
      utils.admin.getUserDetails.invalidate({ userId });
    },
    onError: handleMutationError('clearPayment'),
  });

  const terminateSessionsMutation = trpc.admin.terminateUserSessions.useMutation({
    onSuccess: () => {
      notifications.success('All sessions terminated');
      setActiveAction(null);
      setReason('');
      utils.admin.getUserDetails.invalidate({ userId });
    },
    onError: handleMutationError('terminateSessions'),
  });

  const cancelDeletionMutation = trpc.admin.cancelUserDeletion.useMutation({
    onSuccess: () => {
      notifications.success('Deletion cancelled');
      setActiveAction(null);
      setReason('');
      utils.admin.getUserDetails.invalidate({ userId });
    },
    onError: handleMutationError('cancelDeletion'),
  });

  const updateNameMutation = trpc.admin.updateUserDisplayName.useMutation({
    onSuccess: () => {
      notifications.success('Display name updated');
      setActiveAction(null);
      setReason('');
      setNewDisplayName('');
      utils.admin.getUserDetails.invalidate({ userId });
    },
    onError: handleMutationError('editName'),
  });

  // GDPR Recovery mutations
  const unarchiveWishlistMutation = trpc.admin.unarchiveWishlist.useMutation({
    onSuccess: () => {
      notifications.success('Wishlist restored');
      setActiveAction(null);
      setReason('');
      setSelectedWishlistId(null);
      refetchArchivedWishlists();
      utils.admin.getUserRecoverySummary.invalidate({ userId });
    },
    onError: handleMutationError('unarchiveWishlist'),
  });

  function handleMutationError(action: ActionType) {
    return (error: { message: string }) => {
      if (error.message === 'REAUTH_REQUIRED') {
        setPendingAction(() => () => executeAction(action));
        setShowElevationModal(true);
      } else {
        notifications.error('Action failed', error.message);
      }
    };
  }

  function executeAction(action: ActionType) {
    switch (action) {
      case 'suspend':
        if (reason.trim()) {
          suspendMutation.mutate({ userId, reason: reason.trim() });
        }
        break;
      case 'unsuspend':
        unsuspendMutation.mutate({ userId });
        break;
      case 'clearPassword':
        if (reason.trim()) {
          clearPasswordMutation.mutate({ userId, reason: reason.trim() });
        }
        break;
      case 'clearAddress':
        if (reason.trim()) {
          clearAddressMutation.mutate({ userId, reason: reason.trim() });
        }
        break;
      case 'clearPayment':
        if (reason.trim()) {
          clearPaymentMutation.mutate({ userId, reason: reason.trim() });
        }
        break;
      case 'terminateSessions':
        if (reason.trim()) {
          terminateSessionsMutation.mutate({ userId, reason: reason.trim() });
        }
        break;
      case 'cancelDeletion':
        if (reason.trim()) {
          cancelDeletionMutation.mutate({ userId, reason: reason.trim() });
        }
        break;
      case 'editName':
        if (reason.trim() && newDisplayName.trim()) {
          updateNameMutation.mutate({ userId, displayName: newDisplayName.trim(), reason: reason.trim() });
        }
        break;
      case 'unarchiveWishlist':
        if (reason.trim() && selectedWishlistId) {
          unarchiveWishlistMutation.mutate({ wishlistId: selectedWishlistId, reason: reason.trim() });
        }
        break;
    }
  }

  const isPending =
    suspendMutation.isPending ||
    unsuspendMutation.isPending ||
    clearPasswordMutation.isPending ||
    clearAddressMutation.isPending ||
    clearPaymentMutation.isPending ||
    terminateSessionsMutation.isPending ||
    cancelDeletionMutation.isPending ||
    updateNameMutation.isPending ||
    unarchiveWishlistMutation.isPending;

  const closeModal = () => {
    setActiveAction(null);
    setReason('');
    setNewDisplayName('');
    setSelectedWishlistId(null);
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

  if (error || !user) {
    return (
      <div className="text-center py-12">
        <User className="h-12 w-12 mx-auto mb-4 text-base-content/30" />
        <p className="text-base-content/60">User not found</p>
        <button className="btn btn-ghost mt-4" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Go back
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/users" className="btn btn-ghost btn-sm btn-square">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="avatar placeholder">
            <div className="bg-base-200 text-base-content/50 rounded-full w-12 h-12">
              <span className="text-lg">{user.displayName?.[0] || '?'}</span>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold">{user.displayName}</h2>
              <span className={`badge ${roleConfig[user.systemRole].badge}`}>
                {roleConfig[user.systemRole].icon}
                {roleConfig[user.systemRole].label}
              </span>
              {user.status === 'suspended' && (
                <span className="badge badge-error">Suspended</span>
              )}
              {user.status === 'pending_deletion' && (
                <span className="badge badge-warning">Pending Deletion</span>
              )}
            </div>
            <p className="text-base-content/60 font-mono">{user.maskedEmail}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User Info */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body pb-0">
            <h3 className="font-semibold">User Information</h3>
          </div>
          <div className="card-body space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-base-content/60">User ID</p>
                <p className="font-mono text-sm truncate" title={user.id}>{user.id}</p>
              </div>
              <div>
                <p className="text-sm text-base-content/60">Joined</p>
                <p className="text-sm">
                  {format(new Date(user.createdAt), 'MMM d, yyyy')}
                  <span className="text-base-content/50 ml-1">
                    ({formatDistanceToNow(new Date(user.createdAt), { addSuffix: true })})
                  </span>
                </p>
              </div>
              <div>
                <p className="text-sm text-base-content/60">Email Verified</p>
                <p className="text-sm">
                  {user.emailVerified ? (
                    <span className="text-success flex items-center gap-1">
                      <CheckCircle className="h-4 w-4" /> Yes
                    </span>
                  ) : (
                    <span className="text-warning">No</span>
                  )}
                </p>
              </div>
              <div>
                <p className="text-sm text-base-content/60">Onboarding</p>
                <p className="text-sm">
                  {user.hasCompletedOnboarding ? 'Completed' : 'Incomplete'}
                </p>
              </div>
              {user.birthDate && (
                <div>
                  <p className="text-sm text-base-content/60">Birth Date</p>
                  <p className="text-sm">{format(new Date(user.birthDate), 'MMM d, yyyy')}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-base-content/60">Theme</p>
                <p className="text-sm capitalize">{user.themePreference}</p>
              </div>
            </div>

            {/* Status badges */}
            <div className="pt-4 border-t border-base-200">
              <p className="text-sm text-base-content/60 mb-2">Data Status</p>
              <div className="flex flex-wrap gap-2">
                <span className={`badge badge-sm ${user.hasPassword ? 'badge-success' : 'badge-ghost'}`}>
                  <Key className="h-3 w-3 mr-1" />
                  Password: {user.hasPassword ? 'Set' : 'None'}
                </span>
                <span className={`badge badge-sm ${user.hasAddress ? 'badge-success' : 'badge-ghost'}`}>
                  <MapPin className="h-3 w-3 mr-1" />
                  Address: {user.hasAddress ? 'Set' : 'None'}
                </span>
                <span className={`badge badge-sm ${user.hasPaymentMethods ? 'badge-success' : 'badge-ghost'}`}>
                  <CreditCard className="h-3 w-3 mr-1" />
                  Payment: {user.hasPaymentMethods ? `${user.stats.paymentMethodsCount} method(s)` : 'None'}
                </span>
              </div>
            </div>

            {/* Suspension info */}
            {user.suspendedAt && (
              <div className="pt-4 border-t border-base-200">
                <div className="alert alert-error">
                  <Ban className="h-4 w-4" />
                  <div>
                    <p className="font-medium">Account Suspended</p>
                    <p className="text-sm">
                      {formatDistanceToNow(new Date(user.suspendedAt), { addSuffix: true })}
                    </p>
                    {user.suspendedReason && (
                      <p className="text-sm mt-1">Reason: {user.suspendedReason}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Pending deletion info */}
            {user.deletionScheduledFor && (
              <div className="pt-4 border-t border-base-200">
                <div className="alert alert-warning">
                  <Trash2 className="h-4 w-4" />
                  <div>
                    <p className="font-medium">Pending Deletion</p>
                    <p className="text-sm">
                      Scheduled for {format(new Date(user.deletionScheduledFor), 'MMM d, yyyy')}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body pb-0">
            <h3 className="font-semibold">Admin Actions</h3>
          </div>
          <div className="card-body space-y-3">
            {/* Edit display name */}
            <button
              onClick={() => {
                setNewDisplayName(user.displayName);
                setActiveAction('editName');
              }}
              className="w-full flex items-center gap-3 p-3 rounded-lg border border-base-300 hover:bg-base-200 transition-colors text-left"
            >
              <Edit className="h-5 w-5 text-info" />
              <div>
                <p className="font-medium">Edit Display Name</p>
                <p className="text-xs text-base-content/60">Change the user&apos;s display name</p>
              </div>
            </button>

            {/* Suspend/Unsuspend */}
            {user.status === 'suspended' ? (
              <button
                onClick={() => setActiveAction('unsuspend')}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-base-300 hover:bg-base-200 transition-colors text-left"
              >
                <CheckCircle className="h-5 w-5 text-success" />
                <div>
                  <p className="font-medium">Unsuspend User</p>
                  <p className="text-xs text-base-content/60">Restore account access</p>
                </div>
              </button>
            ) : (
              <button
                onClick={() => setActiveAction('suspend')}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-base-300 hover:bg-base-200 transition-colors text-left"
              >
                <Ban className="h-5 w-5 text-error" />
                <div>
                  <p className="font-medium">Suspend User</p>
                  <p className="text-xs text-base-content/60">Block account access</p>
                </div>
              </button>
            )}

            {/* Clear password */}
            {user.hasPassword && (
              <button
                onClick={() => setActiveAction('clearPassword')}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-base-300 hover:bg-base-200 transition-colors text-left"
              >
                <Key className="h-5 w-5 text-warning" />
                <div>
                  <p className="font-medium">Clear Password</p>
                  <p className="text-xs text-base-content/60">User will need to use magic link</p>
                </div>
              </button>
            )}

            {/* Clear address */}
            {user.hasAddress && (
              <button
                onClick={() => setActiveAction('clearAddress')}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-base-300 hover:bg-base-200 transition-colors text-left"
              >
                <MapPin className="h-5 w-5 text-warning" />
                <div>
                  <p className="font-medium">Clear Address</p>
                  <p className="text-xs text-base-content/60">Remove shipping address</p>
                </div>
              </button>
            )}

            {/* Clear payment methods */}
            {user.hasPaymentMethods && (
              <button
                onClick={() => setActiveAction('clearPayment')}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-base-300 hover:bg-base-200 transition-colors text-left"
              >
                <CreditCard className="h-5 w-5 text-warning" />
                <div>
                  <p className="font-medium">Clear Payment Methods</p>
                  <p className="text-xs text-base-content/60">Remove all payment info</p>
                </div>
              </button>
            )}

            {/* Terminate sessions */}
            <button
              onClick={() => setActiveAction('terminateSessions')}
              className="w-full flex items-center gap-3 p-3 rounded-lg border border-base-300 hover:bg-base-200 transition-colors text-left"
            >
              <LogOut className="h-5 w-5 text-warning" />
              <div>
                <p className="font-medium">Terminate All Sessions</p>
                <p className="text-xs text-base-content/60">Force logout on all devices</p>
              </div>
            </button>

            {/* Cancel deletion */}
            {user.status === 'pending_deletion' && (
              <button
                onClick={() => setActiveAction('cancelDeletion')}
                className="w-full flex items-center gap-3 p-3 rounded-lg border border-base-300 hover:bg-base-200 transition-colors text-left"
              >
                <Undo2 className="h-5 w-5 text-success" />
                <div>
                  <p className="font-medium">Cancel Deletion</p>
                  <p className="text-xs text-base-content/60">Restore the account before deletion</p>
                </div>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* GDPR Recovery Tools Section */}
      {recoverySummary && (recoverySummary.recoveryOptions.archivedWishlists.canRecover || recoverySummary.recoveryOptions.pendingDeletion.canCancel) && (
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body pb-0">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ArchiveRestore className="h-5 w-5 text-success" />
                <h3 className="font-semibold">GDPR Recovery Tools</h3>
              </div>
              <button
                className="btn btn-sm btn-ghost"
                onClick={() => setShowRecoverySection(!showRecoverySection)}
              >
                {showRecoverySection ? 'Hide' : 'Show'} Options
              </button>
            </div>
          </div>
          <div className="card-body">
            {/* Summary badges */}
            <div className="flex flex-wrap gap-2 mb-4">
              {recoverySummary.recoveryOptions.archivedWishlists.count > 0 && (
                <span className="badge badge-warning">
                  <List className="h-3 w-3 mr-1" />
                  {recoverySummary.recoveryOptions.archivedWishlists.count} archived wishlist(s)
                </span>
              )}
              {recoverySummary.recoveryOptions.pendingDeletion.canCancel && (
                <span className="badge badge-error">
                  <Trash2 className="h-3 w-3 mr-1" />
                  Pending deletion
                </span>
              )}
            </div>

            {/* Data Overview */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
              <div className="stat bg-base-200 rounded-lg p-3">
                <div className="stat-title text-xs">Active Lists</div>
                <div className="stat-value text-lg">{recoverySummary.dataOverview.activeWishlists}</div>
              </div>
              <div className="stat bg-base-200 rounded-lg p-3">
                <div className="stat-title text-xs">Archived Lists</div>
                <div className="stat-value text-lg">{recoverySummary.dataOverview.archivedWishlists}</div>
              </div>
              <div className="stat bg-base-200 rounded-lg p-3">
                <div className="stat-title text-xs">Total Items</div>
                <div className="stat-value text-lg">{recoverySummary.dataOverview.totalItems}</div>
              </div>
              <div className="stat bg-base-200 rounded-lg p-3">
                <div className="stat-title text-xs">Total Dibs</div>
                <div className="stat-value text-lg">{recoverySummary.dataOverview.totalDibs}</div>
              </div>
            </div>

            {/* Archived Wishlists List */}
            {showRecoverySection && archivedWishlists && archivedWishlists.items.length > 0 && (
              <div className="space-y-3">
                <h4 className="text-sm font-medium text-base-content/70">Archived Wishlists</h4>
                <div className="space-y-2">
                  {archivedWishlists.items.map((wishlist) => (
                    <div
                      key={wishlist.id}
                      className="flex items-center justify-between p-3 bg-base-200 rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <Gift className="h-4 w-4 text-base-content/50" />
                        <div>
                          <p className="font-medium text-sm">{wishlist.name}</p>
                          <p className="text-xs text-base-content/60">
                            {wishlist.itemCount} item(s) &middot; Archived{' '}
                            {wishlist.archivedAt
                              ? formatDistanceToNow(new Date(wishlist.archivedAt), { addSuffix: true })
                              : 'unknown'}
                          </p>
                        </div>
                      </div>
                      <button
                        className="btn btn-sm btn-success btn-outline"
                        onClick={() => {
                          setSelectedWishlistId(wishlist.id);
                          setActiveAction('unarchiveWishlist');
                        }}
                      >
                        <ArchiveRestore className="h-3 w-3 mr-1" />
                        Restore
                      </button>
                    </div>
                  ))}
                </div>
                {archivedWishlists.total > archivedWishlists.items.length && (
                  <p className="text-xs text-base-content/50 text-center">
                    Showing {archivedWishlists.items.length} of {archivedWishlists.total} archived wishlists
                  </p>
                )}
              </div>
            )}

            {showRecoverySection && (!archivedWishlists || archivedWishlists.items.length === 0) && recoverySummary.recoveryOptions.archivedWishlists.count === 0 && (
              <p className="text-sm text-base-content/60 text-center py-4">
                No archived wishlists available for recovery.
              </p>
            )}
          </div>
        </div>
      )}

      {/* Privacy notice */}
      <div className="alert alert-info">
        <Shield className="h-5 w-5" />
        <div>
          <p className="font-medium">Privacy Protection</p>
          <p className="text-sm">
            All actions are logged in the audit trail. Sensitive data like email and address are masked.
          </p>
        </div>
      </div>

      {/* Suspend Modal */}
      {activeAction === 'suspend' && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Suspend User</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-warning">
                <Ban className="h-4 w-4" />
                <span className="text-sm">
                  This will prevent the user from logging in and using the platform.
                </span>
              </div>
              <div>
                <label className="label">
                  <span className="label-text">Reason for suspension *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why this user is being suspended..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-error"
                  onClick={() => executeAction('suspend')}
                  disabled={!reason.trim() || isPending}
                >
                  {isPending ? 'Suspending...' : 'Suspend User'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Unsuspend Modal */}
      {activeAction === 'unsuspend' && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Unsuspend User</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <p className="text-base-content/70">
                Are you sure you want to unsuspend this user? They will regain access to their account.
              </p>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => executeAction('unsuspend')}
                  disabled={isPending}
                >
                  {isPending ? 'Unsuspending...' : 'Unsuspend User'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Clear Password Modal */}
      {activeAction === 'clearPassword' && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Clear Password</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-warning">
                <Key className="h-4 w-4" />
                <span className="text-sm">
                  This will remove the user&apos;s password. They will need to use magic link to sign in.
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
                  placeholder="Explain why you're clearing the password..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-error"
                  onClick={() => executeAction('clearPassword')}
                  disabled={!reason.trim() || isPending}
                >
                  {isPending ? 'Clearing...' : 'Clear Password'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Clear Address Modal */}
      {activeAction === 'clearAddress' && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Clear Address</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-warning">
                <MapPin className="h-4 w-4" />
                <span className="text-sm">
                  This will permanently remove the user&apos;s shipping address.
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
                  placeholder="Explain why you're clearing the address..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-error"
                  onClick={() => executeAction('clearAddress')}
                  disabled={!reason.trim() || isPending}
                >
                  {isPending ? 'Clearing...' : 'Clear Address'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Clear Payment Modal */}
      {activeAction === 'clearPayment' && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Clear Payment Methods</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-warning">
                <CreditCard className="h-4 w-4" />
                <span className="text-sm">
                  This will permanently remove all payment method information.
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
                  placeholder="Explain why you're clearing payment methods..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-error"
                  onClick={() => executeAction('clearPayment')}
                  disabled={!reason.trim() || isPending}
                >
                  {isPending ? 'Clearing...' : 'Clear Payment Methods'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Terminate Sessions Modal */}
      {activeAction === 'terminateSessions' && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Terminate All Sessions</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-warning">
                <LogOut className="h-4 w-4" />
                <span className="text-sm">
                  This will log the user out of all devices immediately.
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
                  placeholder="Explain why you're terminating sessions..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-error"
                  onClick={() => executeAction('terminateSessions')}
                  disabled={!reason.trim() || isPending}
                >
                  {isPending ? 'Terminating...' : 'Terminate Sessions'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Cancel Deletion Modal */}
      {activeAction === 'cancelDeletion' && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Cancel Scheduled Deletion</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-info">
                <Undo2 className="h-4 w-4" />
                <span className="text-sm">
                  This will cancel the scheduled deletion and restore the account.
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
                  placeholder="Explain why you're cancelling the deletion..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => executeAction('cancelDeletion')}
                  disabled={!reason.trim() || isPending}
                >
                  {isPending ? 'Restoring...' : 'Cancel Deletion'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Edit Name Modal */}
      {activeAction === 'editName' && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Edit Display Name</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="label">
                  <span className="label-text">New display name *</span>
                </label>
                <input
                  type="text"
                  className="input input-bordered w-full"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  placeholder="Enter new display name"
                />
              </div>
              <div>
                <label className="label">
                  <span className="label-text">Reason *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why you're changing the display name..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={() => executeAction('editName')}
                  disabled={!reason.trim() || !newDisplayName.trim() || isPending}
                >
                  {isPending ? 'Updating...' : 'Update Name'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Unarchive Wishlist Modal */}
      {activeAction === 'unarchiveWishlist' && selectedWishlistId && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Restore Archived Wishlist</h3>
              <button onClick={closeModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-success">
                <ArchiveRestore className="h-4 w-4" />
                <span className="text-sm">
                  This will restore the wishlist and make it active again. The user will be able to see and manage it.
                </span>
              </div>
              <div>
                <label className="label">
                  <span className="label-text">Reason for restoring *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why you're restoring this wishlist (e.g., user support request, accidental deletion)..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-success"
                  onClick={() => executeAction('unarchiveWishlist')}
                  disabled={!reason.trim() || isPending}
                >
                  {isPending ? 'Restoring...' : 'Restore Wishlist'}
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
