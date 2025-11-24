'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import { JoinGroupDialog } from '@/shared/components/JoinGroupDialog';
import { HomePageToggle } from '@/shared/components/HomePageToggle';
import {
  Card,
  CardContent,
  Button,
  Input,
  Textarea,
  Label,
  Badge,
  Skeleton,
  Avatar,
  Modal,
  Stack,
  Group,
  Text,
  Menu,
  Tooltip,
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useRouter } from 'next/navigation';
import { useState, useCallback } from 'react';
import { notifications } from '@/shared/lib/toast';
import { useConfirmModal } from '@/shared/hooks/useConfirmModal';
import {
  Users,
  Calendar,
  List,
  MoreVertical,
  Settings,
  LogOut,
  UserPlus,
  Trash2,
  Eye,
  UserCog,
  Shield,
  Crown,
  Mail,
  UsersRound,
  AlertCircle,
} from 'lucide-react';

export default function GroupsPage() {
  const router = useRouter();
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const utils = trpc.useUtils();
  const { data: groups, isLoading, isError, refetch } = trpc.group.list.useQuery();
  const { data: pendingInvites = [], refetch: refetchInvites } = trpc.group.listPendingInvitesForUser.useQuery();

  // Mutations with automatic query invalidation
  const invalidateGroupQueries = useCallback(() => {
    utils.group.list.invalidate();
    utils.notification.getUnreadCount.invalidate();
  }, [utils]);

  const createGroup = trpc.group.create.useMutation({
    onSuccess: invalidateGroupQueries,
  });
  const leaveGroup = trpc.group.leaveGroup.useMutation({
    onSuccess: invalidateGroupQueries,
  });
  const deleteGroup = trpc.group.delete.useMutation({
    onSuccess: invalidateGroupQueries,
  });
  const acceptInvite = trpc.group.acceptEmailInvite.useMutation();
  const declineInvite = trpc.group.declineEmailInvite.useMutation();

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [deletingGroupId, setDeletingGroupId] = useState<string | null>(null);
  const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(null);
  const [decliningInviteId, setDecliningInviteId] = useState<string | null>(null);

  const { ConfirmModalComponent, openConfirmModal } = useConfirmModal();

  const handleAcceptInvite = async (inviteId: string) => {
    setAcceptingInviteId(inviteId);
    try {
      const result = await acceptInvite.mutateAsync({ inviteId });
      refetchInvites();
      refetch(); // Refresh the groups list
      // Invalidate notification queries so dashboard updates
      utils.notification.getUnreadCount.invalidate();
      utils.notification.getRecentActivity.invalidate();
      utils.notification.list.invalidate();
      if (result.alreadyMember) {
        notifications.success('Already a member', `You're already a member of ${result.group.name}`);
      } else {
        notifications.success('You have joined the group!', `Welcome to ${result.group.name}`);
      }
    } catch (error) {
      notifications.error('Failed to accept invite', error);
    } finally {
      setAcceptingInviteId(null);
    }
  };

  const handleDeclineInvite = async (inviteId: string, groupName: string) => {
    openConfirmModal({
      title: 'Decline Invite',
      message: `Are you sure you want to decline the invite to "${groupName}"?`,
      confirmLabel: 'Decline',
      cancelLabel: 'Cancel',
      confirmVariant: 'destructive',
      onConfirm: async () => {
        setDecliningInviteId(inviteId);
        try {
          await declineInvite.mutateAsync({ inviteId });
          refetchInvites();
          // Invalidate notification queries so dashboard updates
          utils.notification.getUnreadCount.invalidate();
          utils.notification.getRecentActivity.invalidate();
          utils.notification.list.invalidate();
          notifications.success('Invite declined', `You have declined the invite to ${groupName}`);
        } catch (error) {
          notifications.error('Failed to decline invite', error);
        } finally {
          setDecliningInviteId(null);
        }
      },
    });
  };

  if (!session?.user) return null;

  const handleCreateGroup = async () => {
    try {
      await createGroup.mutateAsync({
        name: newGroupName,
        description: newGroupDescription,
      });
      setShowCreateDialog(false);
      setNewGroupName('');
      setNewGroupDescription('');
      refetch();
      notifications.success('Group created!');
    } catch (error) {
      notifications.error('Failed to create group', error);
    }
  };

  const handleLeaveGroup = async (groupId: string, groupName: string) => {
    openConfirmModal({
      title: 'Leave Group',
      message: `Are you sure you want to leave "${groupName}"? Your event wishlists will be archived.`,
      confirmLabel: 'Leave Group',
      cancelLabel: 'Cancel',
      confirmVariant: 'destructive',
      onConfirm: async () => {
        try {
          const result = await leaveGroup.mutateAsync({ groupId });
          refetch();
          if (result.groupDeleted) {
            notifications.success('Group deleted', `"${groupName}" was deleted because you were the last member`);
          } else {
            notifications.success('Left group', `You have left ${groupName}`);
          }
        } catch (error) {
          notifications.error('Failed to leave group', error);
        }
      },
    });
  };

  const handleDeleteGroup = async (groupId: string, groupName: string) => {
    openConfirmModal({
      title: 'Delete Group',
      message: `Are you sure you want to DELETE "${groupName}"? This action cannot be undone and will remove all members, events, and associated data.`,
      confirmLabel: 'Delete Group',
      cancelLabel: 'Cancel',
      confirmVariant: 'destructive',
      onConfirm: async () => {
        setDeletingGroupId(groupId);
        try {
          await deleteGroup.mutateAsync({ id: groupId });
          refetch();
          notifications.success('Group deleted', `"${groupName}" has been permanently deleted`);
        } catch (error) {
          notifications.error('Failed to delete group', error);
        } finally {
          setDeletingGroupId(null);
        }
      },
    });
  };

  return (
    <AppLayout user={session.user}>
      <PageContainer size="md">
        <PageHeader
          title="My Groups"
          description="Manage your family and friend groups"
          icon={UsersRound}
          extra={<HomePageToggle pageType="groups" />}
          action={
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowJoinDialog(true)}
                size="lg"
                className="font-semibold"
              >
                <Users className="h-5 w-5 mr-2" />
                Join
              </Button>
              <Button
                onClick={() => setShowCreateDialog(true)}
                size="lg"
                className="font-black"
              >
                <span className="mr-2">+</span>
                Create
              </Button>
            </div>
          }
        />

        {/* Pending Invites Section */}
        {pendingInvites.length > 0 && (
          <div className="mb-8 rounded-xl border-2 border-primary/30 bg-primary/5 p-4">
            <div className="mb-4 flex items-center gap-2">
              <Mail className="h-5 w-5 text-primary" />
              <span className="text-sm font-black uppercase tracking-wide text-primary">
                Pending Invites
              </span>
              <Badge className="bg-primary/20 text-primary border-primary/30 font-semibold">
                {pendingInvites.length}
              </Badge>
            </div>
            <div className="space-y-3">
              {pendingInvites.map((invite) => (
                <Card
                  key={invite.id}
                  className={`card-border p-0 overflow-hidden bg-linear-to-r from-primary/5 to-primary/2 border-primary/20 transition-all duration-300 ${
                    acceptingInviteId === invite.id || decliningInviteId === invite.id
                      ? 'opacity-50'
                      : 'hover:shadow-md'
                  }`}
                  role="article"
                  aria-label={`Invitation to join ${invite.groupName}`}
                >
                  <div className="flex flex-col sm:flex-row items-stretch">
                    {/* Left section - Avatar and Group Name */}
                    <div className="flex-1 px-6 py-5 flex items-center gap-4">
                      <Avatar
                        src={invite.groupAvatar || undefined}
                        alt={invite.groupName}
                        fallback={invite.groupName.charAt(0).toUpperCase()}
                        className="h-14 w-14 shrink-0 border-2 border-primary/20"
                      />
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg font-black font-heading text-base-content mb-1">
                          {invite.groupName}
                        </h3>
                        <p className="text-sm text-base-content/60">
                          Invited by <span className="font-semibold text-base-content">{invite.invitedBy}</span>
                        </p>
                      </div>
                    </div>

                    {/* Middle section - Time (Desktop only) */}
                    <div className="hidden md:flex items-center px-6 py-5 border-l border-primary/10">
                      <span className="text-sm text-base-content/60">
                        {(() => {
                          const invitedAt = new Date(invite.invitedAt);
                          const diffMs = Date.now() - invitedAt.getTime();
                          const diffMins = Math.floor(diffMs / (1000 * 60));
                          const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
                          const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                          if (diffMins < 60) return `${diffMins}m ago`;
                          if (diffHours < 24) return `${diffHours}h ago`;
                          return `${diffDays}d ago`;
                        })()}
                      </span>
                    </div>

                    {/* Right section - Actions */}
                    <div className="flex items-center gap-2 px-6 py-5 shrink-0 border-l border-primary/10" onClick={(e) => e.stopPropagation()}>
                      <Button
                        size="sm"
                        className="font-semibold"
                        onClick={() => handleAcceptInvite(invite.id)}
                        disabled={
                          acceptingInviteId === invite.id ||
                          decliningInviteId === invite.id
                        }
                      >
                        {acceptingInviteId === invite.id ? (
                          <>
                            <span className="loading loading-spinner loading-sm"></span>
                            Accepting...
                          </>
                        ) : (
                          'Accept'
                        )}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleDeclineInvite(invite.id, invite.groupName)}
                        disabled={
                          acceptingInviteId === invite.id ||
                          decliningInviteId === invite.id
                        }
                        className="font-semibold"
                      >
                        Decline
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="p-0 overflow-hidden">
                <div className="flex flex-col sm:flex-row items-stretch">
                  <div className="px-6 py-4 flex items-center gap-4 sm:basis-1/2 flex-1">
                    <Skeleton className="h-14 w-14 rounded-full shrink-0" />
                    <div className="flex-1">
                      <Skeleton className="mb-2 h-6 w-[180px]" />
                      <Skeleton className="h-4 w-[140px]" />
                    </div>
                  </div>
                  <div className="hidden md:flex items-center gap-6 px-6 py-4 flex-1 border-l border-base-300">
                    <Skeleton className="h-8 w-[100px]" />
                    <Skeleton className="h-8 w-[100px]" />
                    <Skeleton className="h-8 w-[100px]" />
                  </div>
                  <div className="px-6 py-4 flex items-center gap-2 shrink-0 border-l border-base-300">
                    <Skeleton className="h-9 w-20" />
                    <Skeleton className="h-9 w-9" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        ) : isError ? (
          <Card className="border-2 border-dashed border-error/30">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="bg-error/10 mb-6 rounded-full p-5">
                <AlertCircle className="h-12 w-12 text-error" />
              </div>
              <p className="text-lg font-semibold text-base-content mb-2">Something went wrong</p>
              <p className="text-base-content/60 mb-6">We couldn&apos;t load your groups. Please try again.</p>
              <Button onClick={() => refetch()} variant="outline">Try Again</Button>
            </CardContent>
          </Card>
        ) : groups && groups.length > 0 ? (
          <div className="space-y-4">
            {groups.map(({ group, role, isSuperAdmin, stats }) => {
              const roleConfig = {
                SUPER_ADMIN: { bg: 'from-primary/8 to-primary/3', border: 'border-primary/20', accent: 'text-primary' },
                ADMIN: { bg: 'from-secondary/8 to-secondary/3', border: 'border-secondary/20', accent: 'text-secondary' },
                MEMBER: { bg: 'from-accent/8 to-accent/3', border: 'border-accent/20', accent: 'text-accent' },
              };
              const config = roleConfig[isSuperAdmin ? 'SUPER_ADMIN' : role === 'ADMIN' ? 'ADMIN' : 'MEMBER'];

              return (
                <Card
                  key={group.id}
                  hover={true}
                  className={`card-border p-0 cursor-pointer transition-all duration-300 hover:shadow-lg bg-base-100 ${config.border}`}
                  onClick={() => router.push(`/groups/${group.id}`)}
                  role="button"
                  tabIndex={0}
                  aria-label={`View ${group.name} group`}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      router.push(`/groups/${group.id}`);
                    }
                  }}
                >
                  {/* Banner section */}
                  {group.bannerUrl && (
                    <div
                      className="relative w-full h-20 bg-cover bg-center rounded-t-box overflow-hidden"
                      style={{
                        backgroundImage: `url(${group.bannerUrl})`,
                        backgroundPosition: group.bannerPosition
                          ? `${group.bannerPosition.x ?? 50}% ${group.bannerPosition.y ?? 50}%`
                          : 'center',
                      }}
                    >
                      {/* Dark mode dimming overlay */}
                      <div className="absolute inset-0 bg-black/0 dark:bg-black/40 pointer-events-none" />
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row items-stretch">
                    {/* Left section - Avatar and Name */}
                    <div className="flex-1 px-6 py-5 flex items-center gap-4">
                      <Avatar
                        src={group.avatarUrl || undefined}
                        alt={group.name}
                        fallback={group.name.charAt(0).toUpperCase()}
                        className="h-14 w-14 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-2 flex-wrap">
                          <h3 className="text-lg font-black font-heading text-base-content">
                            {group.name}
                          </h3>
                          {/* Only show role indicator for admins - regular members get no badge */}
                          {isSuperAdmin && (
                            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 font-semibold text-xs gap-1">
                              <Crown className="h-3 w-3" />
                              Creator
                            </Badge>
                          )}
                          {!isSuperAdmin && role === 'ADMIN' && (
                            <Badge variant="outline" className="bg-secondary/10 text-secondary border-secondary/30 font-semibold text-xs gap-1">
                              <Shield className="h-3 w-3" />
                              Admin
                            </Badge>
                          )}
                        </div>
                        {group.description && (
                          <p className="text-sm text-base-content/60 line-clamp-2 leading-snug">
                            {group.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Middle section - Stats (Desktop only) */}
                    <div className="hidden md:flex items-center gap-8 px-6 py-4 border-l border-base-300/50">
                      <div className="flex items-center gap-2.5">
                        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-base-200/50">
                          <Users className="h-4 w-4 text-base-content/60" />
                        </div>
                        <div className="flex flex-col justify-center">
                          <div className="font-black text-base-content text-sm leading-tight">{stats.memberCount}</div>
                          <span className="text-xs font-medium text-base-content/50 leading-tight">{stats.memberCount === 1 ? 'member' : 'members'}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-base-200/50">
                          <Calendar className="h-4 w-4 text-base-content/60" />
                        </div>
                        <div className="flex flex-col justify-center">
                          <div className="font-black text-base-content text-sm leading-tight">{stats.activeEventCount}</div>
                          <span className="text-xs font-medium text-base-content/50 leading-tight">{stats.activeEventCount === 1 ? 'event' : 'events'}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <div className={`flex items-center justify-center w-8 h-8 rounded-lg ${config.accent.includes('primary') ? 'bg-primary/10' : config.accent.includes('secondary') ? 'bg-secondary/10' : 'bg-accent/10'}`}>
                          <List className={`h-4 w-4 ${config.accent}`} />
                        </div>
                        <div className="flex flex-col justify-center">
                          <div className={`font-black text-sm leading-tight ${config.accent}`}>{stats.listCount}</div>
                          <span className="text-xs font-medium text-base-content/50 leading-tight">{stats.listCount === 1 ? 'wishlist' : 'wishlists'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Right section - Actions */}
                    <div className="flex items-center gap-2 px-6 py-5 shrink-0 border-l border-base-300/50" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/groups/${group.id}`)}
                        className="font-semibold"
                      >
                        <Eye className="h-4 w-4 mr-1.5" />
                        View
                      </Button>

                      {/* Dropdown Menu */}
                      <Menu position="bottom-end" shadow="md" withinPortal zIndex={300}>
                        <Menu.Target>
                          <Button
                            variant="outline"
                            size="sm"
                            className="px-2"
                          >
                            <MoreVertical className="h-5 w-5 text-base-content/60" />
                          </Button>
                        </Menu.Target>

                        <Menu.Dropdown>
                          {/* Admin Actions */}
                          {role === 'ADMIN' && (
                            <>
                              <Menu.Item
                                leftSection={<Settings className="h-4 w-4" />}
                                onClick={() => router.push(`/groups/${group.id}/settings`)}
                              >
                                Group Settings
                              </Menu.Item>
                              <Menu.Item
                                leftSection={<UserPlus className="h-4 w-4" />}
                                onClick={() => router.push(`/groups/${group.id}/settings?tab=invites`)}
                              >
                                Invite Users
                              </Menu.Item>
                              <Menu.Item
                                leftSection={<Users className="h-4 w-4" />}
                                onClick={() => router.push(`/groups/${group.id}/settings?tab=members`)}
                              >
                                Manage Members
                              </Menu.Item>
                              <Menu.Divider />
                            </>
                          )}

                          {/* Member Actions */}
                          <Menu.Item
                            leftSection={<UserCog className="h-4 w-4" />}
                            onClick={() => router.push(`/groups/${group.id}/settings?tab=profile`)}
                          >
                            My Group Profile
                          </Menu.Item>

                          <Menu.Divider />

                          {/* Super Admin - Delete */}
                          {isSuperAdmin ? (
                            <Menu.Item
                              color="red"
                              leftSection={<Trash2 className="h-4 w-4" />}
                              onClick={() => handleDeleteGroup(group.id, group.name)}
                              disabled={deletingGroupId === group.id}
                            >
                              {deletingGroupId === group.id ? 'Deleting...' : 'Delete Group'}
                            </Menu.Item>
                          ) : (
                            /* Regular Member - Leave */
                            <Menu.Item
                              color="red"
                              leftSection={<LogOut className="h-4 w-4" />}
                              onClick={() => handleLeaveGroup(group.id, group.name)}
                            >
                              Leave Group
                            </Menu.Item>
                          )}
                        </Menu.Dropdown>
                      </Menu>
                    </div>
                  </div>

                  {/* Mobile Stats */}
                  <div className="md:hidden flex items-center gap-4 px-6 py-4 border-t border-base-300/30 sm:flex-wrap sm:justify-around">
                    <div className="flex items-center gap-2 flex-1 sm:flex-none">
                      <div className="p-1.5 rounded-lg bg-base-200/50">
                        <Users className="h-4 w-4 text-base-content/60" />
                      </div>
                      <div>
                        <div className="font-black text-base-content text-sm">{stats.memberCount}</div>
                        <span className="text-xs font-semibold text-base-content/60">members</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-1 sm:flex-none">
                      <div className="p-1.5 rounded-lg bg-base-200/50">
                        <Calendar className="h-4 w-4 text-base-content/60" />
                      </div>
                      <div>
                        <div className="font-black text-base-content text-sm">{stats.activeEventCount}</div>
                        <span className="text-xs font-semibold text-base-content/60">events</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-1 sm:flex-none">
                      <div className={`p-1.5 rounded-lg ${config.accent.includes('primary') ? 'bg-primary/10' : config.accent.includes('secondary') ? 'bg-secondary/10' : 'bg-accent/10'}`}>
                        <List className={`h-4 w-4 ${config.accent}`} />
                      </div>
                      <div>
                        <div className={`font-black text-sm ${config.accent}`}>{stats.listCount}</div>
                        <span className="text-xs font-semibold text-base-content/60">lists</span>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        ) : (
          <Card className="border-2 border-dashed border-base-300/50">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <div className="mb-4">
                <Users className="h-12 w-12 text-base-content/40" />
              </div>
              <p className="text-lg font-semibold text-base-content mb-2">No groups yet</p>
              <p className="text-base-content/60 mb-6">You&apos;re not part of any groups yet.</p>
              <Button onClick={() => setShowCreateDialog(true)} size="lg">Create Your First Group</Button>
            </CardContent>
          </Card>
        )}

        {/* Create Group Dialog */}
        <Modal
          opened={showCreateDialog}
          onClose={() => setShowCreateDialog(false)}
          title="Create New Group"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Groups let you share wishlists with family and friends for holidays, birthdays, and special occasions
            </Text>

            <Stack gap="xs">
              <Label htmlFor="groupName">Group Name</Label>
              <Input
                id="groupName"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g., The Addams Family"
                autoFocus
              />
            </Stack>

            <Stack gap="xs">
              <Label htmlFor="groupDescription">Description (Optional)</Label>
              <Textarea
                id="groupDescription"
                value={newGroupDescription}
                onChange={(e) => setNewGroupDescription(e.target.value)}
                placeholder="What's this group about?"
                rows={3}
              />
            </Stack>

            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCreateGroup}
                disabled={!newGroupName.trim() || createGroup.isPending}
              >
                {createGroup.isPending ? 'Creating...' : 'Create Group'}
              </Button>
            </Group>
          </Stack>
        </Modal>

        {/* Join Group Dialog */}
        <JoinGroupDialog
          opened={showJoinDialog}
          onClose={() => setShowJoinDialog(false)}
          onSuccess={refetch}
        />

        {/* Confirm Modal */}
        {ConfirmModalComponent}
      </PageContainer>
    </AppLayout>
  );
}
