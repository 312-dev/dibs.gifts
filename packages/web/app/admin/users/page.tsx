'use client';

import { useState } from 'react';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow } from 'date-fns';
import { SystemRole } from '@/shared/types/system-role';
import {
  Users,
  Search,
  Shield,
  ShieldCheck,
  ShieldAlert,
  User,
  Ban,
  CheckCircle,
  Clock,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
} from 'lucide-react';
import { notifications } from '@/shared/lib/toast';
import { ElevationModal } from '../_components/ElevationModal';
import { useElevation, isReauthRequired } from '../_hooks/useElevation';

const roleConfig: Record<SystemRole, { label: string; badge: string; icon: React.ReactNode }> = {
  [SystemRole.USER]: { label: 'User', badge: 'badge-ghost', icon: <User className="h-3 w-3" /> },
  [SystemRole.SUPPORT]: { label: 'Support', badge: 'badge-info', icon: <Shield className="h-3 w-3" /> },
  [SystemRole.ADMIN]: { label: 'Admin', badge: 'badge-warning', icon: <ShieldCheck className="h-3 w-3" /> },
  [SystemRole.SUPER_ADMIN]: { label: 'Super Admin', badge: 'badge-error', icon: <ShieldAlert className="h-3 w-3" /> },
};

export default function AdminUsersPage() {
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [roleFilter, setRoleFilter] = useState<SystemRole | undefined>();
  const [suspendedFilter, setSuspendedFilter] = useState<boolean | undefined>();
  const [page, setPage] = useState(0);
  const [selectedUser, setSelectedUser] = useState<string | null>(null);
  const [suspendReason, setSuspendReason] = useState('');
  const [showSuspendModal, setShowSuspendModal] = useState(false);

  // Elevation state for sensitive operations
  const {
    showElevationModal,
    onElevated,
    onElevationCancelled,
    withElevation,
  } = useElevation();

  const utils = trpc.useUtils();
  const pageSize = 20;

  const { data: users, isLoading } = trpc.admin.listUsers.useQuery({
    cursor: page * pageSize,
    limit: pageSize,
    search: search || undefined,
    filter: {
      role: roleFilter,
      suspended: suspendedFilter,
    },
  });

  const suspendMutation = trpc.admin.suspendUser.useMutation({
    onSuccess: () => {
      notifications.success('User suspended');
      setShowSuspendModal(false);
      setSuspendReason('');
      setSelectedUser(null);
      utils.admin.listUsers.invalidate();
    },
    onError: (error) => {
      if (isReauthRequired(error)) {
        // Re-auth needed - trigger elevation modal
        withElevation(() => {
          if (selectedUser && suspendReason.trim()) {
            suspendMutation.mutate({
              userId: selectedUser,
              reason: suspendReason.trim(),
            });
          }
        });
        return;
      }
      notifications.error('Failed to suspend user', error.message);
    },
  });

  const unsuspendMutation = trpc.admin.unsuspendUser.useMutation({
    onSuccess: () => {
      notifications.success('User unsuspended');
      utils.admin.listUsers.invalidate();
    },
    onError: (error) => {
      if (isReauthRequired(error)) {
        return; // Will be handled by elevation modal flow
      }
      notifications.error('Failed to unsuspend user', error.message);
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(0);
  };

  const closeSuspendModal = () => {
    setShowSuspendModal(false);
    setSuspendReason('');
    setSelectedUser(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold">Users</h2>
        <p className="text-base-content/60 mt-1">
          View and manage user accounts (personal data is masked)
        </p>
      </div>

      {/* Search and filters */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body p-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-4">
            {/* Search */}
            <form onSubmit={handleSearch} className="flex-1">
              <label className="input input-bordered flex items-center gap-2">
                <Search className="h-4 w-4 text-base-content/50" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search by name or email..."
                  className="grow"
                />
                <button type="submit" className="btn btn-primary btn-sm">Search</button>
              </label>
            </form>

            {/* Filters */}
            <div className="flex flex-wrap items-center gap-2">
              <select
                className="select select-bordered"
                value={roleFilter || ''}
                onChange={(e) => {
                  setRoleFilter(e.target.value ? (e.target.value as SystemRole) : undefined);
                  setPage(0);
                }}
              >
                <option value="">All Roles</option>
                {Object.values(SystemRole).map((role) => (
                  <option key={role} value={role}>
                    {roleConfig[role].label}
                  </option>
                ))}
              </select>

              <select
                className="select select-bordered"
                value={suspendedFilter === undefined ? '' : suspendedFilter.toString()}
                onChange={(e) => {
                  setSuspendedFilter(e.target.value === '' ? undefined : e.target.value === 'true');
                  setPage(0);
                }}
              >
                <option value="">All Status</option>
                <option value="false">Active</option>
                <option value="true">Suspended</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Users list */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body pb-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <h3 className="font-semibold">Users</h3>
              {users && (
                <span className="badge badge-ghost badge-sm">{users.total}</span>
              )}
            </div>
          </div>
        </div>
        <div className="card-body pt-4">
          {isLoading ? (
            <div className="overflow-x-auto">
              <table className="table table-zebra">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Data</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {[...Array(5)].map((_, i) => (
                    <tr key={i}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="skeleton h-10 w-10 rounded-full shrink-0" />
                          <div className="space-y-2">
                            <div className="skeleton h-4 w-28" />
                            <div className="skeleton h-3 w-36" />
                          </div>
                        </div>
                      </td>
                      <td><div className="skeleton h-5 w-16" /></td>
                      <td><div className="skeleton h-5 w-14" /></td>
                      <td><div className="skeleton h-4 w-20" /></td>
                      <td><div className="skeleton h-5 w-24" /></td>
                      <td><div className="skeleton h-8 w-28" /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : users?.items.length === 0 ? (
            <div className="text-center py-12 text-base-content/60">
              <Users className="h-12 w-12 mx-auto mb-4 text-base-content/50" />
              <p>No users found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-zebra table-pin-rows">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Joined</th>
                    <th>Data</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users?.items.map((user) => (
                    <tr key={user.id} className="hover:bg-base-200/50">
                      {/* User info */}
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="avatar placeholder">
                            <div className="bg-base-200 text-base-content/50 rounded-full w-10 h-10">
                              <span className="text-sm">{user.displayName?.[0] || '?'}</span>
                            </div>
                          </div>
                          <div>
                            <div className="font-medium">{user.displayName}</div>
                            <div className="text-sm text-base-content/60 font-mono">
                              {user.maskedEmail}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Role */}
                      <td>
                        <span className={`badge gap-1 ${roleConfig[user.systemRole].badge}`}>
                          {roleConfig[user.systemRole].icon}
                          {roleConfig[user.systemRole].label}
                        </span>
                      </td>

                      {/* Status */}
                      <td>
                        {user.status === 'suspended' ? (
                          <span className="badge badge-error badge-sm">Suspended</span>
                        ) : user.status === 'pending_deletion' ? (
                          <span className="badge badge-warning badge-sm">Pending Deletion</span>
                        ) : (
                          <span className="badge badge-success badge-sm">Active</span>
                        )}
                      </td>

                      {/* Joined date */}
                      <td>
                        <span className="text-sm text-base-content/70 whitespace-nowrap">
                          <Clock className="h-3 w-3 inline mr-1" />
                          {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true })}
                        </span>
                      </td>

                      {/* Data indicators */}
                      <td>
                        <div className="flex gap-1">
                          {user.hasPassword && (
                            <span className="badge badge-ghost badge-xs" title="Has password">
                              PWD
                            </span>
                          )}
                          {user.hasAddress && (
                            <span className="badge badge-ghost badge-xs" title="Has shipping address">
                              ADDR
                            </span>
                          )}
                          {user.hasPaymentMethods && (
                            <span className="badge badge-ghost badge-xs" title="Has payment methods">
                              PAY
                            </span>
                          )}
                          {!user.hasPassword && !user.hasAddress && !user.hasPaymentMethods && (
                            <span className="text-base-content/40 text-xs">—</span>
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td>
                        <div className="flex items-center gap-1">
                          <Link href={`/admin/users/${user.id}`}>
                            <button className="btn btn-ghost btn-xs">
                              <Eye className="h-3.5 w-3.5" />
                              View
                            </button>
                          </Link>
                          {user.status === 'suspended' ? (
                            <button
                              className="btn btn-ghost btn-xs text-success hover:text-success"
                              onClick={() => {
                                withElevation(() => {
                                  unsuspendMutation.mutate({ userId: user.id });
                                });
                              }}
                              disabled={unsuspendMutation.isPending}
                            >
                              <CheckCircle className="h-3.5 w-3.5" />
                              Unsuspend
                            </button>
                          ) : (
                            <button
                              className="btn btn-ghost btn-xs text-error hover:text-error"
                              onClick={() => {
                                setSelectedUser(user.id);
                                setShowSuspendModal(true);
                              }}
                            >
                              <Ban className="h-3.5 w-3.5" />
                              Suspend
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Pagination */}
          {users && users.total > pageSize && (
            <div className="flex items-center justify-between mt-4 pt-4 border-t border-base-300">
              <p className="text-sm text-base-content/60">
                Showing {page * pageSize + 1} to {Math.min((page + 1) * pageSize, users.total)} of{' '}
                {users.total}
              </p>
              <div className="join">
                <button
                  className="join-item btn btn-sm"
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 0}
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  className="join-item btn btn-sm"
                  onClick={() => setPage((p) => p + 1)}
                  disabled={!users.nextCursor}
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Privacy notice */}
      <div className="alert alert-info">
        <Shield className="h-5 w-5" />
        <div>
          <p className="font-medium">Privacy Protection</p>
          <p className="text-sm">
            User emails and personal data are masked. Only aggregate information is shown.
            To access specific user data, request a support code from the user or their group admin.
          </p>
        </div>
      </div>

      {/* Suspend Modal */}
      {showSuspendModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Suspend User</h3>
              <button onClick={closeSuspendModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (selectedUser && suspendReason.trim()) {
                  suspendMutation.mutate({
                    userId: selectedUser,
                    reason: suspendReason.trim(),
                  });
                }
              }}
              className="space-y-4"
            >
              <div className="alert alert-warning">
                <Ban className="h-4 w-4" />
                <span className="text-sm">
                  Suspending a user will prevent them from logging in and using the platform.
                </span>
              </div>

              <div>
                <label className="label">
                  <span className="label-text">Reason for suspension *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={suspendReason}
                  onChange={(e) => setSuspendReason(e.target.value)}
                  placeholder="Provide a reason for the suspension..."
                  rows={3}
                  required
                />
                <label className="label">
                  <span className="label-text-alt text-base-content/50">
                    This reason will be logged in the audit trail
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={closeSuspendModal}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-error"
                  disabled={!suspendReason.trim() || suspendMutation.isPending}
                >
                  {suspendMutation.isPending ? 'Suspending...' : 'Suspend User'}
                </button>
              </div>
            </form>
          </div>
          <div className="modal-backdrop" onClick={closeSuspendModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Elevation Modal for re-authentication */}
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
