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

  const { ConfirmModalComponent, openConfirmModal } = useConfirmModal();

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
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => setShowJoinDialog(true)}>
                Join Group
              </Button>
              <Button onClick={() => setShowCreateDialog(true)}>+ Create Group</Button>
            </div>
          }
        />

        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="p-4">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="flex-1">
                    <Skeleton className="mb-2 h-5 w-[200px]" />
                    <Skeleton className="h-4 w-[150px]" />
                  </div>
                  <Skeleton className="h-8 w-[100px]" />
                  <Skeleton className="h-8 w-[100px]" />
                  <Skeleton className="h-8 w-[100px]" />
                  <Skeleton className="h-8 w-8" />
                </div>
              </Card>
            ))}
          </div>
        ) : groups && groups.length > 0 ? (
          <div className="space-y-3">
            {groups.map(({ group, role, isSuperAdmin, stats }) => (
              <Card
                key={group.id}
                className="group cursor-pointer transition-shadow transition-transform duration-200 hover:shadow-lg hover:-translate-y-0.5"
                onClick={() => router.push(`/groups/${group.id}`)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    router.push(`/groups/${group.id}`);
                  }
                }}
              >
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    {/* Group Avatar & Name */}
                    <div className="flex items-center gap-3 flex-1 min-w-0">
                      <Avatar
                        src={group.avatarUrl || undefined}
                        alt={group.name}
                        fallback={group.name.charAt(0).toUpperCase()}
                        className="h-12 w-12 flex-shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="text-lg font-bold font-heading text-foreground break-words">
                            {group.name}
                          </h3>
                          <Badge variant={role === 'ADMIN' ? 'default' : 'secondary'} className="flex-shrink-0">
                            {isSuperAdmin ? '👑 SUPER ADMIN' : role === 'ADMIN' ? '⚙️ ADMIN' : '👤 MEMBER'}
                          </Badge>
                        </div>
                        {group.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2">
                            {group.description}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Stats */}
                    <div className="hidden md:flex items-center gap-6 flex-shrink-0">
                      <Tooltip label="Total members">
                        <div className="flex items-center gap-1.5 text-sm">
                          <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="font-semibold text-foreground">{stats.memberCount}</span>
                          <span className="text-muted-foreground whitespace-nowrap">
                            {stats.memberCount === 1 ? 'member' : 'members'}
                          </span>
                        </div>
                      </Tooltip>

                      <Tooltip label="Active upcoming events">
                        <div className="flex items-center gap-1.5 text-sm">
                          <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          <span className="font-semibold text-foreground">{stats.activeEventCount}</span>
                          <span className="text-muted-foreground whitespace-nowrap">
                            {stats.activeEventCount === 1 ? 'event' : 'events'}
                          </span>
                        </div>
                      </Tooltip>

                      <Tooltip label="Wishlists in active events">
                        <div className="flex items-center gap-1.5 text-sm">
                          <List className="h-4 w-4 text-accent flex-shrink-0" />
                          <span className="font-semibold text-accent">{stats.listCount}</span>
                          <span className="text-muted-foreground whitespace-nowrap">
                            {stats.listCount === 1 ? 'list' : 'lists'}
                          </span>
                        </div>
                      </Tooltip>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => router.push(`/groups/${group.id}`)}
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>

                      {/* Dropdown Menu */}
                      <Menu position="bottom-end" shadow="md" withinPortal zIndex={300}>
                        <Menu.Target>
                          <button className="inline-flex h-9 w-9 items-center justify-center rounded-md border-2 border-border bg-transparent hover:bg-muted hover:border-primary/30 text-sm font-semibold whitespace-nowrap tracking-wide ring-offset-background transition-colors duration-150 focus-visible:ring-ring focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none flex-shrink-0">
                            <MoreVertical className="h-4 w-4 text-muted-foreground" />
                          </button>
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
                  <div className="md:hidden mt-3 pt-3 border-t border-border flex items-center justify-around text-xs">
                    <div className="flex flex-col items-center">
                      <Users className="h-4 w-4 text-muted-foreground mb-1" />
                      <span className="font-semibold text-foreground">{stats.memberCount}</span>
                      <span className="text-muted-foreground">members</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <Calendar className="h-4 w-4 text-muted-foreground mb-1" />
                      <span className="font-semibold text-foreground">{stats.activeEventCount}</span>
                      <span className="text-muted-foreground">events</span>
                    </div>
                    <div className="flex flex-col items-center">
                      <List className="h-4 w-4 text-accent mb-1" />
                      <span className="font-semibold text-accent">{stats.listCount}</span>
                      <span className="text-muted-foreground">lists</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted-foreground mb-4">You&apos;re not part of any groups yet.</p>
              <Button onClick={() => setShowCreateDialog(true)}>Create Your First Group</Button>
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
              Create a group to share wishlists with family and friends
            </Text>
            <div>
              <Label htmlFor="groupName">Group Name</Label>
              <Input
                id="groupName"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g., The Addams Family"
              />
            </div>
            <div>
              <Label htmlFor="groupDescription">Description (Optional)</Label>
              <Textarea
                id="groupDescription"
                value={newGroupDescription}
                onChange={(e) => setNewGroupDescription(e.target.value)}
                placeholder="What's this group about?"
                rows={3}
              />
            </div>
            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateGroup} disabled={!newGroupName.trim()}>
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
