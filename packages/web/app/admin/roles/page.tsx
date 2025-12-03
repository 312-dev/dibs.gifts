'use client';

import { useState } from 'react';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow } from 'date-fns';
import { SystemRole } from '@/shared/types/system-role';
import {
  UserCog,
  Shield,
  ShieldCheck,
  ShieldAlert,
  User,
  Search,
  Plus,
  Minus,
  AlertCircle,
  X,
} from 'lucide-react';
import { notifications } from '@/shared/lib/toast';
import { ElevationModal } from '../_components/ElevationModal';

const roleConfig: Record<SystemRole, { label: string; badge: string; icon: React.ReactNode; description: string }> = {
  [SystemRole.USER]: {
    label: 'User',
    badge: 'badge-ghost',
    icon: <User className="h-4 w-4" />,
    description: 'Regular user with no admin privileges',
  },
  [SystemRole.SUPPORT]: {
    label: 'Support',
    badge: 'badge-info',
    icon: <Shield className="h-4 w-4" />,
    description: 'Can view masked user data and redeem support codes',
  },
  [SystemRole.ADMIN]: {
    label: 'Admin',
    badge: 'badge-warning',
    icon: <ShieldCheck className="h-4 w-4" />,
    description: 'Can suspend users, clear fields, and view audit logs',
  },
  [SystemRole.SUPER_ADMIN]: {
    label: 'Super Admin',
    badge: 'badge-error',
    icon: <ShieldAlert className="h-4 w-4" />,
    description: 'Full system access including role management',
  },
};

const roleBgColors: Record<SystemRole, string> = {
  [SystemRole.USER]: 'bg-base-content/10',
  [SystemRole.SUPPORT]: 'bg-info/10',
  [SystemRole.ADMIN]: 'bg-warning/10',
  [SystemRole.SUPER_ADMIN]: 'bg-error/10',
};

export default function AdminRolesPage() {
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [showPromoteModal, setShowPromoteModal] = useState(false);
  const [showDemoteModal, setShowDemoteModal] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [selectedRole, setSelectedRole] = useState<SystemRole.SUPPORT | SystemRole.ADMIN>(SystemRole.SUPPORT);
  const [reason, setReason] = useState('');
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [showElevationModal, setShowElevationModal] = useState(false);

  const utils = trpc.useUtils();

  // List current admins
  const { data: admins, isLoading: adminsLoading } = trpc.admin.listAdminUsers.useQuery();

  // Role distribution
  const { data: distribution, isLoading: distLoading } = trpc.admin.getRoleDistribution.useQuery();

  // Search users for promotion
  const { data: searchResults, isLoading: searchLoading } = trpc.admin.listUsers.useQuery(
    { search, limit: 10 },
    { enabled: !!search }
  );

  const promoteMutation = trpc.admin.promoteUser.useMutation({
    onSuccess: () => {
      notifications.success('User promoted successfully');
      setShowPromoteModal(false);
      setSelectedUserId(null);
      setReason('');
      utils.admin.listAdminUsers.invalidate();
      utils.admin.getRoleDistribution.invalidate();
    },
    onError: (error) => {
      if (error.message === 'REAUTH_REQUIRED') {
        setPendingAction(() => () => {
          if (selectedUserId) {
            promoteMutation.mutate({
              userId: selectedUserId,
              newRole: selectedRole,
              reason,
            });
          }
        });
        setShowElevationModal(true);
      } else {
        notifications.error('Failed to promote user', error.message);
      }
    },
  });

  const demoteMutation = trpc.admin.demoteUser.useMutation({
    onSuccess: () => {
      notifications.success('User demoted successfully');
      setShowDemoteModal(false);
      setSelectedUserId(null);
      setReason('');
      utils.admin.listAdminUsers.invalidate();
      utils.admin.getRoleDistribution.invalidate();
    },
    onError: (error) => {
      if (error.message === 'REAUTH_REQUIRED') {
        setPendingAction(() => () => {
          if (selectedUserId) {
            demoteMutation.mutate({
              userId: selectedUserId,
              reason,
            });
          }
        });
        setShowElevationModal(true);
      } else {
        notifications.error('Failed to demote user', error.message);
      }
    },
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
  };

  const handlePromote = () => {
    if (selectedUserId && reason.trim()) {
      promoteMutation.mutate({
        userId: selectedUserId,
        newRole: selectedRole,
        reason: reason.trim(),
      });
    }
  };

  const handleDemote = () => {
    if (selectedUserId && reason.trim()) {
      demoteMutation.mutate({
        userId: selectedUserId,
        reason: reason.trim(),
      });
    }
  };

  const closePromoteModal = () => {
    setShowPromoteModal(false);
    setSelectedUserId(null);
    setReason('');
    setSearch('');
    setSearchInput('');
  };

  const closeDemoteModal = () => {
    setShowDemoteModal(false);
    setSelectedUserId(null);
    setReason('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Role Management</h2>
          <p className="text-base-content/60 mt-1">
            Manage admin roles and permissions (Super Admin only)
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowPromoteModal(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Admin
        </button>
      </div>

      {/* Role distribution */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {Object.values(SystemRole).map((role) => (
          <div key={role} className="card bg-base-100 shadow-sm">
            <div className="card-body p-4">
              <div className="flex items-center gap-3">
                <div className={`p-2 rounded-lg ${roleBgColors[role]}`}>
                  {roleConfig[role].icon}
                </div>
                <div>
                  <p className="font-medium">{roleConfig[role].label}</p>
                  <p className="text-2xl font-bold">
                    {distLoading ? (
                      <span className="skeleton h-8 w-12 block" />
                    ) : (
                      distribution?.[role] ?? 0
                    )}
                  </p>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Role permissions info */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body pb-0">
          <h3 className="font-semibold">Role Permissions</h3>
        </div>
        <div className="card-body">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.values(SystemRole)
              .filter((role) => role !== SystemRole.USER)
              .map((role) => (
                <div key={role} className="p-4 bg-base-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`badge ${roleConfig[role].badge}`}>
                      {roleConfig[role].icon}
                      {roleConfig[role].label}
                    </span>
                  </div>
                  <p className="text-sm text-base-content/70">{roleConfig[role].description}</p>
                </div>
              ))}
          </div>
        </div>
      </div>

      {/* Current admins */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body pb-0">
          <div className="flex items-center gap-2">
            <UserCog className="h-5 w-5 text-primary" />
            <h3 className="font-semibold">Admin Users</h3>
            {admins && <span className="badge badge-ghost badge-sm">{admins.length}</span>}
          </div>
        </div>
        <div className="card-body">
          {adminsLoading ? (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="flex items-center gap-4 p-4 border border-base-300 rounded-lg">
                  <div className="skeleton h-10 w-10 rounded-full" />
                  <div className="flex-1">
                    <div className="skeleton h-4 w-32 mb-2" />
                    <div className="skeleton h-3 w-48" />
                  </div>
                  <div className="skeleton h-6 w-20" />
                </div>
              ))}
            </div>
          ) : admins?.length === 0 ? (
            <div className="text-center py-8 text-base-content/60">
              <UserCog className="h-12 w-12 mx-auto mb-4 text-base-content/50" />
              <p>No admin users found</p>
            </div>
          ) : (
            <div className="space-y-2">
              {admins?.map((admin) => (
                <div
                  key={admin.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 border border-base-300 rounded-lg"
                >
                  <div className="flex items-center gap-3 flex-1">
                    <div className="avatar placeholder">
                      <div className="bg-base-200 text-base-content/50 rounded-full w-10 h-10">
                        <span className="text-sm">{admin.displayName?.[0] || '?'}</span>
                      </div>
                    </div>
                    <div>
                      <p className="font-medium">{admin.displayName}</p>
                      <p className="text-sm text-base-content/60 font-mono">{admin.maskedEmail}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`badge ${roleConfig[admin.systemRole].badge}`}>
                      {roleConfig[admin.systemRole].icon}
                      {roleConfig[admin.systemRole].label}
                    </span>

                    {admin.systemRoleAssignedAt && (
                      <span className="text-xs text-base-content/50">
                        Assigned {formatDistanceToNow(new Date(admin.systemRoleAssignedAt), { addSuffix: true })}
                      </span>
                    )}

                    {admin.suspendedAt && (
                      <span className="badge badge-error badge-sm">Suspended</span>
                    )}

                    {admin.systemRole !== SystemRole.SUPER_ADMIN && (
                      <button
                        className="btn btn-ghost btn-sm text-error hover:text-error"
                        onClick={() => {
                          setSelectedUserId(admin.id);
                          setShowDemoteModal(true);
                        }}
                      >
                        <Minus className="h-4 w-4 mr-1" />
                        Demote
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Security notice */}
      <div className="alert alert-warning">
        <AlertCircle className="h-5 w-5" />
        <div>
          <p className="font-medium">Role Management Security</p>
          <p className="text-sm">
            All role changes are logged in the audit trail. Promoting users to admin roles grants them
            access to sensitive operations. Super Admins cannot be demoted through this interface.
          </p>
        </div>
      </div>

      {/* Promote Modal */}
      {showPromoteModal && (
        <div className="modal modal-open">
          <div className="modal-box max-w-lg">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Promote User to Admin</h3>
              <button onClick={closePromoteModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              {/* Search for user */}
              <div>
                <label className="label">
                  <span className="label-text">Search for user</span>
                </label>
                <form onSubmit={handleSearch} className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-base-content/50" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Search by name or email..."
                      className="input input-bordered w-full pl-9"
                    />
                  </div>
                  <button type="submit" className="btn btn-primary" disabled={!searchInput.trim()}>
                    Search
                  </button>
                </form>
              </div>

              {/* Search results */}
              {search && (
                <div className="border border-base-300 rounded-lg max-h-48 overflow-y-auto">
                  {searchLoading ? (
                    <div className="p-4">
                      <div className="skeleton h-10 w-full" />
                    </div>
                  ) : searchResults?.items.length === 0 ? (
                    <div className="p-4 text-center text-base-content/60">No users found</div>
                  ) : (
                    <div className="divide-y divide-base-200">
                      {searchResults?.items
                        .filter((u) => u.systemRole === SystemRole.USER)
                        .map((user) => (
                          <button
                            key={user.id}
                            onClick={() => setSelectedUserId(user.id)}
                            className={`w-full p-3 text-left hover:bg-base-200 transition-colors ${
                              selectedUserId === user.id ? 'bg-primary/10' : ''
                            }`}
                          >
                            <p className="font-medium">{user.displayName}</p>
                            <p className="text-sm text-base-content/60 font-mono">{user.maskedEmail}</p>
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              )}

              {/* Role selection */}
              {selectedUserId && (
                <>
                  <div>
                    <label className="label">
                      <span className="label-text">Select role</span>
                    </label>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedRole(SystemRole.SUPPORT)}
                        className={`flex-1 p-3 rounded-lg border-2 transition-colors ${
                          selectedRole === SystemRole.SUPPORT
                            ? 'border-info bg-info/10'
                            : 'border-base-300 hover:border-base-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <Shield className="h-4 w-4" />
                          <span className="font-medium">Support</span>
                        </div>
                        <p className="text-xs text-base-content/60">
                          View masked data, redeem support codes
                        </p>
                      </button>
                      <button
                        onClick={() => setSelectedRole(SystemRole.ADMIN)}
                        className={`flex-1 p-3 rounded-lg border-2 transition-colors ${
                          selectedRole === SystemRole.ADMIN
                            ? 'border-warning bg-warning/10'
                            : 'border-base-300 hover:border-base-200'
                        }`}
                      >
                        <div className="flex items-center gap-2 mb-1">
                          <ShieldCheck className="h-4 w-4" />
                          <span className="font-medium">Admin</span>
                        </div>
                        <p className="text-xs text-base-content/60">
                          Suspend users, clear fields, audit logs
                        </p>
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="label">
                      <span className="label-text">Reason for promotion *</span>
                    </label>
                    <textarea
                      className="textarea textarea-bordered w-full"
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Explain why this user is being promoted..."
                      rows={3}
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closePromoteModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-primary"
                  onClick={handlePromote}
                  disabled={!selectedUserId || !reason.trim() || promoteMutation.isPending}
                >
                  {promoteMutation.isPending ? 'Promoting...' : 'Promote User'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closePromoteModal}>
            <button>close</button>
          </div>
        </div>
      )}

      {/* Demote Modal */}
      {showDemoteModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Demote Admin</h3>
              <button onClick={closeDemoteModal} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="alert alert-warning">
                <AlertCircle className="h-4 w-4" />
                <span className="text-sm">
                  This user will lose all admin privileges and become a regular user.
                </span>
              </div>

              <div>
                <label className="label">
                  <span className="label-text">Reason for demotion *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Explain why this user is being demoted..."
                  rows={3}
                />
                <label className="label">
                  <span className="label-text-alt text-base-content/50">
                    This reason will be logged in the audit trail
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2">
                <button className="btn btn-ghost" onClick={closeDemoteModal}>
                  Cancel
                </button>
                <button
                  className="btn btn-error"
                  onClick={handleDemote}
                  disabled={!reason.trim() || demoteMutation.isPending}
                >
                  {demoteMutation.isPending ? 'Demoting...' : 'Demote User'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeDemoteModal}>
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
