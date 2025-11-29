'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { trpc } from '@/lib/trpc/client';
import { formatDistanceToNow, format } from 'date-fns';
import { GroupRole } from '@/shared/types/group-role';
import {
  Users2,
  ArrowLeft,
  Shield,
  Calendar,
  ListChecks,
  MapPin,
  Settings,
  Crown,
  User,
  Eye,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { notifications } from '@/shared/lib/toast';
import { ElevationModal } from '../../_components/ElevationModal';
import { useElevation, isReauthRequired } from '../../_hooks/useElevation';

export default function AdminGroupDetailPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;

  const [activeTab, setActiveTab] = useState<'members' | 'events'>('members');
  const [membersPage, setMembersPage] = useState(0);
  const [eventsPage, setEventsPage] = useState(0);
  const [showClearAddressModal, setShowClearAddressModal] = useState(false);
  const [clearAddressReason, setClearAddressReason] = useState('');

  const {
    showElevationModal,
    onElevated,
    onElevationCancelled,
    withElevation,
  } = useElevation();

  const utils = trpc.useUtils();
  const pageSize = 10;

  const { data: group, isLoading, error } = trpc.admin.getGroup.useQuery({ groupId });

  const { data: members, isLoading: membersLoading } = trpc.admin.getGroupMembers.useQuery(
    { groupId, cursor: membersPage * pageSize, limit: pageSize },
    { enabled: activeTab === 'members' }
  );

  const { data: events, isLoading: eventsLoading } = trpc.admin.getGroupEvents.useQuery(
    { groupId, cursor: eventsPage * pageSize, limit: pageSize, includeDeleted: true },
    { enabled: activeTab === 'events' }
  );

  const clearAddressMutation = trpc.admin.clearGroupAddress.useMutation({
    onSuccess: () => {
      notifications.success('Group address cleared');
      setShowClearAddressModal(false);
      setClearAddressReason('');
      utils.admin.getGroup.invalidate({ groupId });
    },
    onError: (error) => {
      if (isReauthRequired(error)) {
        withElevation(() => {
          if (clearAddressReason.trim()) {
            clearAddressMutation.mutate({ groupId, reason: clearAddressReason.trim() });
          }
        });
        return;
      }
      notifications.error('Failed to clear address', error.message);
    },
  });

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

  if (error || !group) {
    return (
      <div className="text-center py-12">
        <Users2 className="h-12 w-12 mx-auto mb-4 text-base-content/30" />
        <p className="text-base-content/60">Group not found</p>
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
          <Link href="/admin/groups" className="btn btn-ghost btn-sm btn-square">
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div className="avatar placeholder">
            <div className="bg-primary/10 text-primary rounded-full w-12 h-12">
              {group.avatarUrl ? (
                <img src={group.avatarUrl} alt={group.name} className="rounded-full" />
              ) : (
                <span className="text-lg">{group.name[0]}</span>
              )}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-bold">{group.name}</h2>
            </div>
            {group.description && (
              <p className="text-base-content/60 text-sm line-clamp-1">{group.description}</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Group Info */}
        <div className="card bg-base-100 shadow-sm">
          <div className="card-body pb-0">
            <h3 className="font-semibold">Group Information</h3>
          </div>
          <div className="card-body space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-base-content/60">Group ID</p>
                <p className="font-mono text-sm truncate" title={group.id}>{group.id}</p>
              </div>
              <div>
                <p className="text-sm text-base-content/60">Created</p>
                <p className="text-sm">
                  {format(new Date(group.createdAt), 'MMM d, yyyy')}
                  <span className="text-base-content/50 ml-1">
                    ({formatDistanceToNow(new Date(group.createdAt), { addSuffix: true })})
                  </span>
                </p>
              </div>
            </div>

            {/* Owner */}
            <div className="pt-4 border-t border-base-200">
              <p className="text-sm text-base-content/60 mb-2">Group Owner</p>
              <div className="flex items-center gap-3">
                <div className="avatar placeholder">
                  <div className="bg-warning/10 text-warning rounded-full w-8 h-8">
                    <Crown className="h-4 w-4" />
                  </div>
                </div>
                <div>
                  <div className="font-medium">{group.superAdmin.displayName}</div>
                  <div className="text-xs text-base-content/60 font-mono">
                    {group.superAdmin.maskedEmail}
                  </div>
                </div>
                <Link href={`/admin/users/${group.superAdmin.id}`} className="btn btn-ghost btn-xs ml-auto">
                  <Eye className="h-3.5 w-3.5" />
                  View
                </Link>
              </div>
            </div>

            {/* Stats */}
            <div className="pt-4 border-t border-base-200">
              <p className="text-sm text-base-content/60 mb-2">Statistics</p>
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-base-200/50 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <Users2 className="h-4 w-4" />
                    <span className="text-lg font-bold">{group.memberCount}</span>
                  </div>
                  <p className="text-xs text-base-content/60">Members</p>
                </div>
                <div className="bg-base-200/50 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <Calendar className="h-4 w-4" />
                    <span className="text-lg font-bold">{group.eventCount}</span>
                  </div>
                  <p className="text-xs text-base-content/60">Events</p>
                </div>
                <div className="bg-base-200/50 rounded-lg p-3 text-center">
                  <div className="flex items-center justify-center gap-1 text-primary">
                    <ListChecks className="h-4 w-4" />
                    <span className="text-lg font-bold">{group.wishlistCount}</span>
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
            {/* Group Settings */}
            <div>
              <p className="text-sm text-base-content/60 mb-2">Group Settings</p>
              <div className="flex flex-wrap gap-2">
                <span className={`badge badge-sm ${group.settings.enableBirthdays ? 'badge-success' : 'badge-ghost'}`}>
                  Birthdays: {group.settings.enableBirthdays ? 'On' : 'Off'}
                </span>
                <span className={`badge badge-sm ${group.settings.groupDibsEnabled ? 'badge-success' : 'badge-ghost'}`}>
                  Group Dibs: {group.settings.groupDibsEnabled ? 'On' : 'Off'}
                </span>
                <span className={`badge badge-sm ${group.settings.spendLimitsEnabled ? 'badge-success' : 'badge-ghost'}`}>
                  Spend Limits: {group.settings.spendLimitsEnabled ? 'On' : 'Off'}
                </span>
                <span className={`badge badge-sm ${group.settings.allowMemberInvites ? 'badge-success' : 'badge-ghost'}`}>
                  Member Invites: {group.settings.allowMemberInvites ? 'On' : 'Off'}
                </span>
                <span className={`badge badge-sm ${group.settings.allowMemberEventCreation ? 'badge-success' : 'badge-ghost'}`}>
                  Member Events: {group.settings.allowMemberEventCreation ? 'On' : 'Off'}
                </span>
                {group.settings.maxMembers && (
                  <span className="badge badge-sm badge-info">
                    Max Members: {group.settings.maxMembers}
                  </span>
                )}
              </div>
            </div>

            {/* Data Status */}
            <div className="pt-4 border-t border-base-200">
              <p className="text-sm text-base-content/60 mb-2">Data Status</p>
              <div className="flex flex-wrap gap-2">
                <span className={`badge badge-sm ${group.hasShippingAddress ? 'badge-success' : 'badge-ghost'}`}>
                  <MapPin className="h-3 w-3 mr-1" />
                  Address: {group.hasShippingAddress ? 'Set' : 'None'}
                </span>
              </div>
            </div>

            {/* Admin Actions */}
            <div className="pt-4 border-t border-base-200">
              <p className="text-sm text-base-content/60 mb-2">Admin Actions</p>
              <div className="space-y-2">
                {/* Clear address */}
                {group.hasShippingAddress && (
                  <button
                    onClick={() => setShowClearAddressModal(true)}
                    className="w-full flex items-center gap-3 p-3 rounded-lg border border-base-300 hover:bg-base-200 transition-colors text-left"
                  >
                    <MapPin className="h-5 w-5 text-warning" />
                    <div>
                      <p className="font-medium">Clear Shipping Address</p>
                      <p className="text-xs text-base-content/60">Remove the group&apos;s shipping address</p>
                    </div>
                  </button>
                )}

                {!group.hasShippingAddress && (
                  <div className="text-center text-base-content/50 py-4">
                    No sensitive data to manage
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Members & Events Tabs */}
      <div className="card bg-base-100 shadow-sm">
        <div className="card-body">
          {/* Tabs */}
          <div className="tabs tabs-box">
            <button
              className={`tab ${activeTab === 'members' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('members')}
            >
              <Users2 className="h-4 w-4 mr-2" />
              Members ({group.memberCount})
            </button>
            <button
              className={`tab ${activeTab === 'events' ? 'tab-active' : ''}`}
              onClick={() => setActiveTab('events')}
            >
              <Calendar className="h-4 w-4 mr-2" />
              Events ({group.eventCount})
            </button>
          </div>

          {/* Members Tab Content */}
          {activeTab === 'members' && (
            <div className="mt-4">
              {membersLoading ? (
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="skeleton h-12" />
                  ))}
                </div>
              ) : members?.items.length === 0 ? (
                <div className="text-center py-8 text-base-content/60">
                  <Users2 className="h-8 w-8 mx-auto mb-2 text-base-content/50" />
                  <p>No members found</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="table table-zebra">
                      <thead>
                        <tr>
                          <th>Member</th>
                          <th>Role</th>
                          <th>Joined</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {members?.items.map((member) => (
                          <tr key={member.id} className="hover:bg-base-200/50">
                            <td>
                              <div className="flex items-center gap-3">
                                <div className="avatar placeholder">
                                  <div className="bg-base-200 text-base-content/50 rounded-full w-8 h-8">
                                    <span className="text-xs">{member.user.displayName[0]}</span>
                                  </div>
                                </div>
                                <div>
                                  <div className="font-medium">{member.user.displayName}</div>
                                  <div className="text-xs text-base-content/60 font-mono">
                                    {member.user.maskedEmail}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className={`badge badge-sm ${member.role === GroupRole.ADMIN ? 'badge-warning' : 'badge-ghost'}`}>
                                {member.role === GroupRole.ADMIN ? (
                                  <Crown className="h-3 w-3 mr-1" />
                                ) : (
                                  <User className="h-3 w-3 mr-1" />
                                )}
                                {member.role}
                              </span>
                            </td>
                            <td>
                              <span className="text-sm text-base-content/70">
                                {formatDistanceToNow(new Date(member.joinedAt), { addSuffix: true })}
                              </span>
                            </td>
                            <td>
                              <Link href={`/admin/users/${member.user.id}`}>
                                <button className="btn btn-ghost btn-xs">
                                  <Eye className="h-3.5 w-3.5" />
                                  View
                                </button>
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Members Pagination */}
                  {members && members.total > pageSize && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-base-300">
                      <p className="text-sm text-base-content/60">
                        Showing {membersPage * pageSize + 1} to {Math.min((membersPage + 1) * pageSize, members.total)} of {members.total}
                      </p>
                      <div className="join">
                        <button
                          className="join-item btn btn-sm"
                          onClick={() => setMembersPage((p) => p - 1)}
                          disabled={membersPage === 0}
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          className="join-item btn btn-sm"
                          onClick={() => setMembersPage((p) => p + 1)}
                          disabled={!members.nextCursor}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {/* Events Tab Content */}
          {activeTab === 'events' && (
            <div className="mt-4">
              {eventsLoading ? (
                <div className="space-y-2">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="skeleton h-12" />
                  ))}
                </div>
              ) : events?.items.length === 0 ? (
                <div className="text-center py-8 text-base-content/60">
                  <Calendar className="h-8 w-8 mx-auto mb-2 text-base-content/50" />
                  <p>No events found</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="table table-zebra">
                      <thead>
                        <tr>
                          <th>Event</th>
                          <th>Date</th>
                          <th>Status</th>
                          <th>Wishlists</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {events?.items.map((event) => (
                          <tr key={event.id} className="hover:bg-base-200/50">
                            <td>
                              <div className="flex items-center gap-2">
                                {event.icon && <span>{event.icon}</span>}
                                <div>
                                  <div className="font-medium">{event.name}</div>
                                  {event.createdBy && (
                                    <div className="text-xs text-base-content/60">
                                      by {event.createdBy.displayName}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td>
                              <span className="text-sm">
                                {format(new Date(event.startDate), 'MMM d, yyyy')}
                              </span>
                            </td>
                            <td>
                              <div className="flex flex-wrap gap-1">
                                {event.deletedAt ? (
                                  <span className="badge badge-error badge-sm">Deleted</span>
                                ) : event.isActive ? (
                                  <span className="badge badge-success badge-sm">Active</span>
                                ) : (
                                  <span className="badge badge-warning badge-sm">Inactive</span>
                                )}
                              </div>
                            </td>
                            <td>
                              <span className="font-medium">{event.wishlistCount}</span>
                            </td>
                            <td>
                              <Link href={`/admin/events/${event.id}`}>
                                <button className="btn btn-ghost btn-xs">
                                  <Eye className="h-3.5 w-3.5" />
                                  View
                                </button>
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Events Pagination */}
                  {events && events.total > pageSize && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t border-base-300">
                      <p className="text-sm text-base-content/60">
                        Showing {eventsPage * pageSize + 1} to {Math.min((eventsPage + 1) * pageSize, events.total)} of {events.total}
                      </p>
                      <div className="join">
                        <button
                          className="join-item btn btn-sm"
                          onClick={() => setEventsPage((p) => p - 1)}
                          disabled={eventsPage === 0}
                        >
                          <ChevronLeft className="h-4 w-4" />
                        </button>
                        <button
                          className="join-item btn btn-sm"
                          onClick={() => setEventsPage((p) => p + 1)}
                          disabled={!events.nextCursor}
                        >
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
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
            All actions are logged in the audit trail. User emails are masked and shipping addresses are not visible.
          </p>
        </div>
      </div>

      {/* Clear Address Modal */}
      {showClearAddressModal && (
        <div className="modal modal-open">
          <div className="modal-box">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Clear Shipping Address</h3>
              <button onClick={() => setShowClearAddressModal(false)} className="btn btn-sm btn-circle btn-ghost">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-4">
              <div className="alert alert-warning">
                <MapPin className="h-4 w-4" />
                <span className="text-sm">
                  This will permanently remove the group&apos;s shipping address.
                </span>
              </div>
              <div>
                <label className="label">
                  <span className="label-text">Reason *</span>
                </label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  value={clearAddressReason}
                  onChange={(e) => setClearAddressReason(e.target.value)}
                  placeholder="Explain why you're clearing the address..."
                  rows={3}
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  className="btn btn-ghost"
                  onClick={() => setShowClearAddressModal(false)}
                >
                  Cancel
                </button>
                <button
                  className="btn btn-error"
                  onClick={() => {
                    if (clearAddressReason.trim()) {
                      clearAddressMutation.mutate({ groupId, reason: clearAddressReason.trim() });
                    }
                  }}
                  disabled={!clearAddressReason.trim() || clearAddressMutation.isPending}
                >
                  {clearAddressMutation.isPending ? 'Clearing...' : 'Clear Address'}
                </button>
              </div>
            </div>
          </div>
          <div className="modal-backdrop" onClick={() => setShowClearAddressModal(false)}>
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
