'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import { JoinGroupDialog } from '@/shared/components/JoinGroupDialog';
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
import { useState } from 'react';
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
} from 'lucide-react';

export default function GroupsPage() {
  const router = useRouter();
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const { data: groups, isLoading, refetch } = trpc.group.list.useQuery();
  const createGroup = trpc.group.create.useMutation();
  const leaveGroup = trpc.group.leaveGroup.useMutation();
  const deleteGroup = trpc.group.delete.useMutation();

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showJoinDialog, setShowJoinDialog] = useState(false);
  const [newGroupName, setNewGroupName] = useState('');
  const [newGroupDescription, setNewGroupDescription] = useState('');
  const [deletingGroupId, setDeletingGroupId] = useState<string | null>(null);
  const [pendingInvites, setPendingInvites] = useState([
    {
      id: 'invite-1',
      groupName: 'Adams Family',
      groupAvatar: '👨‍👩‍👧‍👦',
      invitedBy: 'Morticia Adams',
      invitedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
    },
    {
      id: 'invite-2',
      groupName: 'Book Club Squad',
      groupAvatar: '📚',
      invitedBy: 'Sarah Wilson',
      invitedAt: new Date(Date.now() - 5 * 60 * 60 * 1000),
    },
  ]);
  const [acceptingInviteId, setAcceptingInviteId] = useState<string | null>(null);
  const [decliningInviteId, setDecliningInviteId] = useState<string | null>(null);

  const { ConfirmModalComponent, openConfirmModal } = useConfirmModal();

  const handleAcceptInvite = async (inviteId: string) => {
    setAcceptingInviteId(inviteId);
    try {
      await new Promise((resolve) => setTimeout(resolve, 600));
      setPendingInvites(pendingInvites.filter((invite) => invite.id !== inviteId));
      notifications.show({
        title: 'Success',
        message: 'You have joined the group!',
        color: 'success',
      });
    } catch (error: any) {
      notifications.show({
        title: 'Error',
        message: 'Failed to accept invite',
        color: 'error',
      });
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
          await new Promise((resolve) => setTimeout(resolve, 600));
          setPendingInvites(pendingInvites.filter((invite) => invite.id !== inviteId));
          notifications.show({
            title: 'Invite Declined',
            message: `You have declined the invite to ${groupName}`,
            color: 'success',
          });
        } catch (error: any) {
          notifications.show({
            title: 'Error',
            message: 'Failed to decline invite',
            color: 'error',
          });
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
      notifications.show({
        title: 'Success',
        message: 'Group created successfully!',
        color: 'success',
      });
    } catch {
      notifications.show({
        title: 'Error',
        message: 'Failed to create group',
        color: 'error',
      });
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
          await leaveGroup.mutateAsync({ groupId });
          refetch();
          notifications.show({
            title: 'Left Group',
            message: `You have left ${groupName}`,
            color: 'success',
          });
        } catch (error: any) {
          notifications.show({
            title: 'Error',
            message: error.message || 'Failed to leave group',
            color: 'error',
          });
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
          notifications.show({
            title: 'Group Deleted',
            message: `"${groupName}" has been permanently deleted`,
            color: 'success',
          });
        } catch (error: any) {
          notifications.show({
            title: 'Error',
            message: error.message || 'Failed to delete group',
            color: 'error',
          });
        } finally {
          setDeletingGroupId(null);
        }
      },
    });
  };

  return (
    <AppLayout user={session.user}>
      <PageContainer>
        <PageHeader
          title="My Groups"
          description="Manage your family and friend groups"
          action={
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => setShowJoinDialog(true)}
                size="lg"
                className="font-semibold"
              >
                <Users className="h-5 w-5 mr-2" />
                Join Group
              </Button>
              <Button
                onClick={() => setShowCreateDialog(true)}
                size="lg"
                className="font-black"
              >
                <span className="mr-2">+</span>
                Create Group
              </Button>
            </div>
          }
        />

        {/* Pending Invites Section */}
        {pendingInvites.length > 0 && (
          <div className="mb-8">
            <div className="mb-4 flex items-center gap-2">
              <span className="text-sm font-black uppercase tracking-wide text-base-content/60">
                📬 Pending Invites
              </span>
              <Badge className="bg-primary/20 text-primary font-semibold">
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
                      <div className="h-14 w-14 shrink-0 flex items-center justify-center rounded-full bg-primary/10 border-2 border-primary/20 text-2xl">
                        {invite.groupAvatar}
                      </div>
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
                        {Math.floor(
                          (Date.now() - invite.invitedAt.getTime()) / (1000 * 60 * 60)
                        ) < 24
                          ? Math.floor(
                              (Date.now() - invite.invitedAt.getTime()) / (1000 * 60)
                            ) < 60
                            ? `${Math.floor(
                                (Date.now() - invite.invitedAt.getTime()) / (1000 * 60)
                              )}m ago`
                            : `${Math.floor(
                                (Date.now() - invite.invitedAt.getTime()) / (1000 * 60 * 60)
                              )}h ago`
                          : `${Math.floor(
                              (Date.now() - invite.invitedAt.getTime()) / (1000 * 60 * 60 * 24)
                            )}d ago`}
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
        ) : groups && groups.length > 0 ? (
          <div className="space-y-4">
            {groups.map(({ group, role, isSuperAdmin, stats }) => {
              const roleConfig = {
                SUPER_ADMIN: { bg: 'from-primary/8 to-primary/3', border: 'border-primary/20', accent: 'text-primary', icon: '👑' },
                ADMIN: { bg: 'from-secondary/8 to-secondary/3', border: 'border-secondary/20', accent: 'text-secondary', icon: '⚙️' },
                MEMBER: { bg: 'from-accent/8 to-accent/3', border: 'border-accent/20', accent: 'text-accent', icon: '👤' },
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
                          <Badge
                            className={`shrink-0 font-semibold ${
                              isSuperAdmin
                                ? 'bg-primary/20 text-primary border-primary/30'
                                : role === 'ADMIN'
                                ? 'bg-secondary/20 text-secondary border-secondary/30'
                                : 'bg-accent/20 text-accent border-accent/30'
                            }`}
                          >
                            {config.icon} {isSuperAdmin ? 'SUPER ADMIN' : role === 'ADMIN' ? 'ADMIN' : 'MEMBER'}
                          </Badge>
                        </div>
                        {group.description && (
                          <p className="text-sm text-base-content/60 line-clamp-2 leading-snug">
                            {group.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Middle section - Stats (Desktop only) */}
                    <div className="hidden md:flex items-center gap-10 px-6 py-5 flex-1 border-l border-base-300/50">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-base-200/50">
                          <Users className="h-5 w-5 text-base-content/60" />
                        </div>
                        <div>
                          <div className="font-black text-base-content text-base">{stats.memberCount}</div>
                          <div className="text-xs font-semibold text-base-content/60 uppercase tracking-wider">
                            {stats.memberCount === 1 ? 'member' : 'members'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-base-200/50">
                          <Calendar className="h-5 w-5 text-base-content/60" />
                        </div>
                        <div>
                          <div className="font-black text-base-content text-base">{stats.activeEventCount}</div>
                          <div className="text-xs font-semibold text-base-content/60 uppercase tracking-wider">
                            {stats.activeEventCount === 1 ? 'event' : 'events'}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${config.accent.includes('primary') ? 'bg-primary/10' : config.accent.includes('secondary') ? 'bg-secondary/10' : 'bg-accent/10'}`}>
                          <List className={`h-5 w-5 ${config.accent}`} />
                        </div>
                        <div>
                          <div className={`font-black text-base ${config.accent}`}>{stats.listCount}</div>
                          <div className="text-xs font-semibold text-base-content/60 uppercase tracking-wider">
                            {stats.listCount === 1 ? 'list' : 'lists'}
                          </div>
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
              <div className="mb-4 text-4xl">👥</div>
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
            <div className="flex items-start gap-3 rounded-lg bg-secondary/10 border border-secondary/20 p-4">
              <span className="text-2xl shrink-0">👥</span>
              <Text size="sm" className="text-base-content/60">
                Create a group to share wishlists with family and friends
              </Text>
            </div>
            <div>
              <Label htmlFor="groupName" className="font-semibold">Group Name</Label>
              <Input
                id="groupName"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g., The Addams Family"
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="groupDescription" className="font-semibold">Description (Optional)</Label>
              <Textarea
                id="groupDescription"
                value={newGroupDescription}
                onChange={(e) => setNewGroupDescription(e.target.value)}
                placeholder="What's this group about?"
                rows={3}
                className="mt-2"
              />
            </div>
            <Group justify="end" className="mt-6">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleCreateGroup}
                disabled={!newGroupName.trim()}
                className="font-black"
              >
                Create Group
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
