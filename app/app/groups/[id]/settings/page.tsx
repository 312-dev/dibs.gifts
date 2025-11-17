'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { InviteMembersDialog } from '@/shared/components/InviteMembersDialog';
import { AvatarUploadDialog } from '@/shared/components/AvatarUploadDialog';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Label,
  Textarea,
  Checkbox,
  Skeleton,
  Select,
} from '@/shared/ui';
import {
  Modal,
  Group as MantineGroup,
  Text,
  Stack,
  Breadcrumbs,
  Anchor,
  Avatar,
} from '@mantine/core';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useParams } from 'next/navigation';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { notifications } from '@mantine/notifications';
import { UserPlus, Shield, User as UserIcon, Upload, Trash2 } from 'lucide-react';
import { getAvatarUrl } from '@/lib/utils/avatar';

export default function GroupSettingsPage() {
  const params = useParams();
  const groupId = params.id as string;

  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const {
    data: group,
    isLoading: groupLoading,
    refetch,
  } = trpc.group.getById.useQuery({ id: groupId });
  const {
    data: membership,
    refetch: refetchMembership,
  } = trpc.group.getMyMembership.useQuery({ groupId });
  const {
    data: members,
    isLoading: membersLoading,
    refetch: refetchMembers,
  } = trpc.group.listMembers.useQuery({ groupId });
  const utils = trpc.useUtils();
  const updateGroup = trpc.group.update.useMutation();
  const updateMyGroupProfile = trpc.group.updateMyGroupProfile.useMutation();
  const uploadGroupAvatar = trpc.group.uploadGroupAvatar.useMutation();
  const uploadGroupBanner = trpc.group.uploadGroupBanner.useMutation();
  const uploadPerGroupAvatar = trpc.group.uploadPerGroupAvatar.useMutation();
  const deleteGroup = trpc.group.delete.useMutation();
  const updateMemberRole = trpc.group.updateMemberRole.useMutation();
  const leaveGroup = trpc.group.leaveGroup.useMutation();
  const removeMember = trpc.group.removeMember.useMutation({
    onSuccess: async () => {
      await refetchMembers();
      notifications.show({
        title: 'Success',
        message: 'Member removed successfully',
        color: 'green',
      });
    },
    onError: (error) => {
      notifications.show({
        title: 'Error',
        message: error.message || 'Failed to remove member',
        color: 'red',
      });
    },
  });

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [themeColor, setThemeColor] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [enableBirthdays, setEnableBirthdays] = useState(false);
  const [enableSnowEffect, setEnableSnowEffect] = useState(false);

  // Per-group identity state
  const [perGroupDisplayName, setPerGroupDisplayName] = useState('');
  const [perGroupAvatarUrl, setPerGroupAvatarUrl] = useState('');
  const [isUpdatingIdentity, setIsUpdatingIdentity] = useState(false);

  // Invite dialog state
  const [showInviteDialog, setShowInviteDialog] = useState(false);

  // Avatar upload dialog states
  const [showGroupAvatarUpload, setShowGroupAvatarUpload] = useState(false);
  const [showGroupBannerUpload, setShowGroupBannerUpload] = useState(false);
  const [showPerGroupAvatarUpload, setShowPerGroupAvatarUpload] = useState(false);

  // Confirmation dialog states
  const [showClearIdentityDialog, setShowClearIdentityDialog] = useState(false);
  const [showDeleteGroupDialog, setShowDeleteGroupDialog] = useState(false);
  const [showLeaveGroupDialog, setShowLeaveGroupDialog] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [leaveConfirmText, setLeaveConfirmText] = useState('');

  // Initialize form with group data
  useEffect(() => {
    if (group) {
      setName(group.name);
      setDescription(group.description || '');
      setThemeColor(group.themeColor || '#000000');
      setAvatarUrl(group.avatarUrl || '');
      setBannerUrl(group.bannerUrl || '');
      setEnableBirthdays(group.settings?.enableBirthdays || false);
      setEnableSnowEffect(group.settings?.enableSnowEffect || false);
    }
  }, [group]);

  // Initialize per-group identity
  useEffect(() => {
    if (membership) {
      setPerGroupDisplayName(membership.perGroupDisplayName || '');
      setPerGroupAvatarUrl(membership.perGroupAvatarUrl || '');
    }
  }, [membership]);

  // Handle group avatar upload
  const handleGroupAvatarUpload = useCallback(
    async (
      imageData: string,
      filename: string,
      cropArea: { x: number; y: number; width: number; height: number }
    ) => {
      const result = await uploadGroupAvatar.mutateAsync({ groupId, imageData, filename, cropArea });
      // Update local state immediately for instant feedback
      setAvatarUrl(result.url);
      // Invalidate and refetch to ensure consistency
      await utils.group.getById.invalidate({ id: groupId });
      await refetch();
      notifications.show({
        title: 'Success',
        message: 'Group avatar updated successfully!',
        color: 'green',
      });
    },
    [uploadGroupAvatar, utils, groupId, refetch]
  );

  // Handle group banner upload
  const handleGroupBannerUpload = useCallback(
    async (
      imageData: string,
      filename: string,
      cropArea: { x: number; y: number; width: number; height: number }
    ) => {
      const result = await uploadGroupBanner.mutateAsync({ groupId, imageData, filename, cropArea });
      // Update local state immediately for instant feedback
      setBannerUrl(result.url);
      // Invalidate and refetch to ensure consistency
      await utils.group.getById.invalidate({ id: groupId });
      await refetch();
      notifications.show({
        title: 'Success',
        message: 'Group banner updated successfully!',
        color: 'green',
      });
    },
    [uploadGroupBanner, utils, groupId, refetch]
  );

  // Handle per-group avatar upload
  const handlePerGroupAvatarUpload = useCallback(
    async (
      imageData: string,
      filename: string,
      cropArea: { x: number; y: number; width: number; height: number }
    ) => {
      const result = await uploadPerGroupAvatar.mutateAsync({ groupId, imageData, filename, cropArea });
      // Update local state immediately for instant feedback
      setPerGroupAvatarUrl(result.url);
      // Invalidate and refetch to ensure consistency
      await utils.group.getMyMembership.invalidate({ groupId });
      await refetchMembership();
      notifications.show({
        title: 'Success',
        message: 'Your group avatar updated successfully!',
        color: 'green',
      });
    },
    [uploadPerGroupAvatar, utils, groupId, refetchMembership]
  );

  if (!session?.user) return null;

  const handleSaveSettings = async () => {
    try {
      await updateGroup.mutateAsync({
        id: groupId,
        name,
        description,
        themeColor,
        avatarUrl: avatarUrl || undefined,
        bannerUrl: bannerUrl || undefined,
        settings: {
          enableBirthdays,
          enableSnowEffect,
        },
      });
      notifications.show({
        title: 'Success',
        message: 'Settings saved successfully!',
        color: 'green',
      });
      refetch();
    } catch {
      notifications.show({ title: 'Error', message: 'Failed to save settings', color: 'red' });
    }
  };

  const handleSaveIdentity = async () => {
    setIsUpdatingIdentity(true);
    try {
      await updateMyGroupProfile.mutateAsync({
        groupId,
        displayName: perGroupDisplayName || null,
        avatarUrl: perGroupAvatarUrl || null,
      });
      notifications.show({
        title: 'Success',
        message: 'Your group identity updated successfully!',
        color: 'green',
      });
      refetchMembership();
    } catch {
      notifications.show({ title: 'Error', message: 'Failed to update identity', color: 'red' });
    } finally {
      setIsUpdatingIdentity(false);
    }
  };

  const handleClearIdentity = async () => {
    setIsUpdatingIdentity(true);
    try {
      await updateMyGroupProfile.mutateAsync({
        groupId,
        displayName: null,
        avatarUrl: null,
      });
      setPerGroupDisplayName('');
      setPerGroupAvatarUrl('');
      notifications.show({
        title: 'Success',
        message: 'Identity cleared successfully!',
        color: 'green',
      });
      refetchMembership();
      setShowClearIdentityDialog(false);
    } catch {
      notifications.show({ title: 'Error', message: 'Failed to clear identity', color: 'red' });
    } finally {
      setIsUpdatingIdentity(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (deleteConfirmText !== group?.name) {
      notifications.show({
        title: 'Warning',
        message: 'Group name did not match. Deletion cancelled.',
        color: 'yellow',
      });
      return;
    }
    try {
      await deleteGroup.mutateAsync({ id: groupId });
      notifications.show({
        title: 'Success',
        message: 'Group deleted successfully',
        color: 'green',
      });
      window.location.href = '/groups';
    } catch (error) {
      if (error instanceof Error && error.message?.includes('FORBIDDEN')) {
        notifications.show({
          title: 'Error',
          message: 'Only the Super Admin can delete this group',
          color: 'red',
        });
      } else {
        notifications.show({ title: 'Error', message: 'Failed to delete group', color: 'red' });
      }
    }
  };

  const handleLeaveGroup = async () => {
    if (leaveConfirmText !== group?.name) {
      notifications.show({
        title: 'Warning',
        message: 'Group name did not match. Action cancelled.',
        color: 'yellow',
      });
      return;
    }
    try {
      await leaveGroup.mutateAsync({ groupId });
      notifications.show({
        title: 'Success',
        message: 'You have left the group',
        color: 'green',
      });
      window.location.href = '/groups';
    } catch (error) {
      if (error instanceof Error) {
        notifications.show({
          title: 'Error',
          message: error.message || 'Failed to leave group',
          color: 'red',
        });
      }
    }
  };

  const handleRoleChange = async (membershipId: string, newRole: string) => {
    try {
      await updateMemberRole.mutateAsync({
        groupId,
        membershipId,
        role: newRole as 'ADMIN' | 'MEMBER',
      });
      notifications.show({
        title: 'Success',
        message: 'Member role updated successfully',
        color: 'green',
      });
      refetchMembers();
    } catch (error) {
      if (error instanceof Error) {
        notifications.show({
          title: 'Error',
          message: error.message || 'Failed to update member role',
          color: 'red',
        });
      }
    }
  };

  const handleRemoveMember = async (userId: string, memberName: string) => {
    if (!confirm(`Are you sure you want to remove ${memberName} from this group?`)) {
      return;
    }
    await removeMember.mutateAsync({ groupId, userId });
  };

  // Check if current user can remove a specific member
  const canRemoveMember = (member: any) => {
    if (!isAdmin || !session?.user) return false;

    // Cannot remove yourself
    if (member.user.id === session.user.id) return false;

    // Cannot remove super admin
    if (member.isSuperAdmin) return false;

    // Super admin can remove admins, regular admins can only remove members
    if (member.role === 'ADMIN') {
      return isSuperAdmin;
    }

    return true;
  };

  if (groupLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-4xl">
          {/* Breadcrumb skeleton */}
          <div className="mb-4 flex items-center gap-2">
            <Skeleton className="h-4 w-[60px]" />
            <span className="text-muted-foreground">/</span>
            <Skeleton className="h-4 w-[80px]" />
            <span className="text-muted-foreground">/</span>
            <Skeleton className="h-4 w-[120px]" />
            <span className="text-muted-foreground">/</span>
            <Skeleton className="h-4 w-[80px]" />
          </div>
          {/* Header skeleton */}
          <div className="mb-8">
            <Skeleton className="mb-2 h-10 w-[250px]" />
            <Skeleton className="h-5 w-[300px]" />
          </div>
          {/* Settings cards skeleton */}
          <div className="space-y-6">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardHeader>
                  <Skeleton className="mb-2 h-6 w-[200px]" />
                  <Skeleton className="h-4 w-[250px]" />
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Skeleton className="mb-2 h-4 w-[100px]" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                  <div>
                    <Skeleton className="mb-2 h-4 w-[120px]" />
                    <Skeleton className="h-20 w-full" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!group) {
    return (
      <AppLayout user={session.user}>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">Group not found</p>
            <Link href="/groups">
              <Button className="mt-4">Back to Groups</Button>
            </Link>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  const isSuperAdmin = session.user?.email === group.superAdmin.email;
  const isAdmin = membership?.role === 'ADMIN' || isSuperAdmin;

  return (
    <AppLayout user={session.user}>
      <div className="mx-auto max-w-4xl">
        {/* Breadcrumbs */}
        <Breadcrumbs className="mb-4">
          <Anchor component={Link} href="/dashboard">
            Home
          </Anchor>
          <Anchor component={Link} href="/groups">
            Groups
          </Anchor>
          <Anchor component={Link} href={`/groups/${groupId}`}>
            {group.name}
          </Anchor>
          <span>Settings</span>
        </Breadcrumbs>

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="mb-2 text-4xl font-bold">
                {isAdmin ? 'Group Settings' : 'My Group Identity'}
              </h1>
              <p className="text-muted-foreground">
                {isAdmin
                  ? "Manage your group's details and preferences"
                  : 'Customize how you appear to other members of this group'}
              </p>
            </div>
            <div className="flex gap-2">
              {isAdmin ? (
                <Button variant="outline" onClick={() => setShowInviteDialog(true)}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Invite
                </Button>
              ) : (
                <Link href={`/groups/${groupId}`}>
                  <Button variant="outline">Back to Group</Button>
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          {/* Basic Information - Admin Only */}
          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
                <CardDescription>Update your group&apos;s name and description</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name">Group Name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., Adams Family"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="A brief description of your group (supports Markdown)"
                    rows={4}
                  />
                  <p className="text-muted-foreground mt-1 text-xs">Supports Markdown formatting</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Appearance - Admin Only */}
          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Appearance</CardTitle>
                <CardDescription>Customize how your group looks</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Group Avatar</Label>
                  <div className="flex items-center gap-4 mt-2">
                    {group?.avatarUrl && (
                      <Avatar
                        src={group.avatarUrl}
                        alt={group.name}
                        size="lg"
                        radius="md"
                      >
                        {group.name.charAt(0).toUpperCase()}
                      </Avatar>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setShowGroupAvatarUpload(true)}
                    >
                      <Upload className="mr-2 h-4 w-4" />
                      {group?.avatarUrl ? 'Change Avatar' : 'Upload Avatar'}
                    </Button>
                  </div>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Upload a custom avatar for your group
                  </p>
                </div>
                <div>
                  <Label>Group Banner</Label>
                  {bannerUrl && (
                    <div className="mb-2 h-32 overflow-hidden rounded-lg">
                      <img
                        src={bannerUrl}
                        alt="Group banner preview"
                        className="h-full w-full object-cover"
                      />
                    </div>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowGroupBannerUpload(true)}
                    className="w-full"
                  >
                    {bannerUrl ? 'Change Banner' : 'Upload Banner'}
                  </Button>
                  <p className="text-muted-foreground mt-1 text-xs">
                    Upload a custom banner for your group (recommended: 1200x400px)
                  </p>
                </div>
                <div>
                  <Label htmlFor="themeColor">Theme Color</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="themeColor"
                      type="color"
                      value={themeColor}
                      onChange={(e) => setThemeColor(e.target.value)}
                      className="h-10 w-20"
                    />
                    <Input
                      value={themeColor}
                      onChange={(e) => setThemeColor(e.target.value)}
                      placeholder="#000000"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Group Features - Admin Only */}
          {isAdmin && (
            <Card>
              <CardHeader>
                <CardTitle>Group Features</CardTitle>
                <CardDescription>Enable or disable special features</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="enableBirthdays">Birthday Tracking</Label>
                    <p className="text-muted-foreground text-sm">
                      Allow members to share birthday wishlists with the group
                    </p>
                  </div>
                  <Checkbox
                    id="enableBirthdays"
                    checked={enableBirthdays}
                    onCheckedChange={(checked) => setEnableBirthdays(checked === true)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="enableSnowEffect">Seasonal Effects</Label>
                    <p className="text-muted-foreground text-sm">
                      Enable festive effects like falling snow (Nov-Jan)
                    </p>
                  </div>
                  <Checkbox
                    id="enableSnowEffect"
                    checked={enableSnowEffect}
                    onCheckedChange={(checked) => setEnableSnowEffect(checked === true)}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* My Identity in This Group */}
          <Card>
            <CardHeader>
              <CardTitle>My Identity in This Group</CardTitle>
              <CardDescription>
                Customize how you appear to other members of this group
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-muted/50 border-border mb-4 rounded-lg border p-4">
                <p className="text-muted-foreground text-sm">
                  You can set a custom display name and avatar for this group. If not set, your
                  global profile will be used. This is great for nicknames or context-specific
                  identities!
                </p>
              </div>

              <div>
                <Label htmlFor="perGroupDisplayName">Display Name (optional)</Label>
                <Input
                  id="perGroupDisplayName"
                  value={perGroupDisplayName}
                  onChange={(e) => setPerGroupDisplayName(e.target.value)}
                  placeholder={membership?.user?.displayName || 'Your global display name'}
                />
                <p className="text-muted-foreground mt-1 text-xs">
                  Leave empty to use: {membership?.user?.displayName}
                </p>
              </div>

              <div>
                <Label>Your Avatar in This Group (optional)</Label>
                <div className="flex items-center gap-4 mt-2">
                  {(perGroupAvatarUrl || membership?.user) && (
                    <Avatar
                      src={perGroupAvatarUrl || (membership?.user ? getAvatarUrl(membership.user) : undefined)}
                      alt={perGroupDisplayName || membership?.user?.displayName || 'User'}
                      size="lg"
                      radius="xl"
                    >
                      {(perGroupDisplayName || membership?.user?.displayName || 'U').charAt(0).toUpperCase()}
                    </Avatar>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowPerGroupAvatarUpload(true)}
                  >
                    <Upload className="mr-2 h-4 w-4" />
                    {perGroupAvatarUrl ? 'Change Avatar' : 'Upload Avatar'}
                  </Button>
                </div>
                <p className="text-muted-foreground mt-1 text-xs">
                  Upload a custom avatar for this group. Leave unset to use your global avatar.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <Button onClick={handleSaveIdentity} disabled={isUpdatingIdentity}>
                  {isUpdatingIdentity ? 'Saving...' : 'Save My Identity'}
                </Button>
                {(perGroupDisplayName || perGroupAvatarUrl) && (
                  <Button
                    variant="outline"
                    onClick={() => setShowClearIdentityDialog(true)}
                    disabled={isUpdatingIdentity}
                  >
                    Clear Custom Identity
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Members List - All Members Can View */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Members</CardTitle>
                  <CardDescription>
                    {isAdmin ? 'Manage group members and their roles' : 'View group members'}
                  </CardDescription>
                </div>
                {isAdmin && (
                  <Button variant="outline" onClick={() => setShowInviteDialog(true)}>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Invite Member
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {membersLoading ? (
                <div className="space-y-3">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="flex items-center gap-3 rounded-lg border p-3">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="flex-1">
                        <Skeleton className="mb-1 h-4 w-32" />
                        <Skeleton className="h-3 w-48" />
                      </div>
                      <Skeleton className="h-10 w-32" />
                    </div>
                  ))}
                </div>
              ) : members && members.length > 0 ? (
                <div className="space-y-3">
                  {members.map((member) => {
                    const displayName =
                      member.perGroupDisplayName || member.user.displayName || 'Unknown User';
                    const displayAvatar = member.perGroupAvatarUrl || member.user.avatarUrl;

                    return (
                      <div
                        key={member.id}
                        className="flex items-center gap-3 rounded-lg border p-3 transition-colors hover:bg-muted/50"
                      >
                        <Avatar src={displayAvatar || undefined} alt={displayName} size="md" radius="xl">
                          {displayName.charAt(0).toUpperCase()}
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-medium truncate">
                              {displayName}
                              {isAdmin &&
                                member.perGroupDisplayName &&
                                member.perGroupDisplayName !== member.user.displayName && (
                                  <span className="text-muted-foreground ml-2 font-normal">
                                    ({member.user.displayName})
                                  </span>
                                )}
                            </p>
                            {member.isSuperAdmin && (
                              <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                                <Shield className="h-3 w-3" />
                                Super Admin
                              </span>
                            )}
                          </div>
                          <p className="text-muted-foreground text-sm truncate">{member.user.email}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {isSuperAdmin && !member.isSuperAdmin ? (
                            <Select
                              value={member.role}
                              onChange={(value) => value && handleRoleChange(member.id, value)}
                              data={[
                                {
                                  value: 'MEMBER',
                                  label: 'Member',
                                },
                                {
                                  value: 'ADMIN',
                                  label: 'Admin',
                                },
                              ]}
                              className="w-32"
                              placeholder="Select role"
                              searchable
                              disabled={updateMemberRole.isPending}
                            />
                          ) : (
                            <div className="flex items-center gap-2 text-muted-foreground text-sm px-3">
                              {member.role === 'ADMIN' ? (
                                <>
                                  <Shield className="h-4 w-4" />
                                  Admin
                                </>
                              ) : (
                                <>
                                  <UserIcon className="h-4 w-4" />
                                  Member
                                </>
                              )}
                            </div>
                          )}
                          {canRemoveMember(member) && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleRemoveMember(member.user.id, displayName)}
                              title={`Remove ${displayName}`}
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="text-center py-8">
                  <p className="text-muted-foreground text-sm">No members found</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Save Button - Admin Only */}
          {isAdmin && (
            <div className="flex justify-end gap-3">
              <Link href={`/groups/${groupId}`}>
                <Button variant="outline">Cancel</Button>
              </Link>
              <Button onClick={handleSaveSettings} disabled={!name.trim()}>
                Save Settings
              </Button>
            </div>
          )}

          {/* Danger Zone - Super Admin Only */}
          {isSuperAdmin && (
            <Card className="border-destructive">
              <CardHeader>
                <CardTitle className="text-destructive">Danger Zone</CardTitle>
                <CardDescription>Irreversible and destructive actions</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Delete Group</p>
                    <p className="text-muted-foreground text-sm">
                      Permanently delete this group and all associated data
                    </p>
                  </div>
                  <Button variant="destructive" onClick={() => setShowDeleteGroupDialog(true)}>
                    Delete Group
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Leave Group - Non-Super-Admin Only */}
          {!isSuperAdmin && (
            <Card className="border-destructive">
              <CardHeader>
                <CardTitle className="text-destructive">Leave Group</CardTitle>
                <CardDescription>Remove yourself from this group</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Leave {group?.name}</p>
                    <p className="text-muted-foreground text-sm">
                      You will lose access to this group and all associated wishlists will be
                      archived
                    </p>
                  </div>
                  <Button variant="destructive" onClick={() => setShowLeaveGroupDialog(true)}>
                    Leave Group
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* Invite Members Dialog */}
        <InviteMembersDialog
          opened={showInviteDialog}
          onClose={() => setShowInviteDialog(false)}
          groupId={groupId}
          groupName={group?.name || ''}
        />

        {/* Clear Identity Confirmation */}
        <Modal
          opened={showClearIdentityDialog}
          onClose={() => setShowClearIdentityDialog(false)}
          title="Clear Custom Identity?"
        >
          <Stack>
            <Text size="sm" c="dimmed">
              This will remove your custom display name and avatar for this group. You will revert
              to your global profile.
            </Text>
            <MantineGroup justify="flex-end" mt="md">
              <Button variant="outline" onClick={() => setShowClearIdentityDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleClearIdentity}>Clear Identity</Button>
            </MantineGroup>
          </Stack>
        </Modal>

        {/* Delete Group Confirmation */}
        <Modal
          opened={showDeleteGroupDialog}
          onClose={() => {
            setShowDeleteGroupDialog(false);
            setDeleteConfirmText(''); // Clear input when closing
          }}
          title="Delete Group"
        >
          <Stack>
            <Text size="sm" c="dimmed">
              This action cannot be undone. Type the group name to confirm deletion.
            </Text>
            <div>
              <Label htmlFor="confirmName">Group Name</Label>
              <Input
                id="confirmName"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder={group?.name}
              />
            </div>
            <MantineGroup justify="flex-end" mt="md">
              <Button variant="outline" onClick={() => setShowDeleteGroupDialog(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={deleteConfirmText !== group?.name}
                onClick={() => {
                  handleDeleteGroup();
                  setShowDeleteGroupDialog(false);
                  setDeleteConfirmText('');
                }}
              >
                Delete
              </Button>
            </MantineGroup>
          </Stack>
        </Modal>

        {/* Leave Group Confirmation */}
        <Modal
          opened={showLeaveGroupDialog}
          onClose={() => {
            setShowLeaveGroupDialog(false);
            setLeaveConfirmText(''); // Clear input when closing
          }}
          title="Leave Group"
        >
          <Stack>
            <Text size="sm" c="dimmed">
              Are you sure you want to leave this group? Type the group name to confirm. Your
              wishlists will be archived and you will need a new invite to rejoin.
            </Text>
            <div>
              <Label htmlFor="confirmLeave">Group Name</Label>
              <Input
                id="confirmLeave"
                value={leaveConfirmText}
                onChange={(e) => setLeaveConfirmText(e.target.value)}
                placeholder={group?.name}
              />
            </div>
            <MantineGroup justify="flex-end" mt="md">
              <Button variant="outline" onClick={() => setShowLeaveGroupDialog(false)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                disabled={leaveConfirmText !== group?.name}
                onClick={() => {
                  handleLeaveGroup();
                  setShowLeaveGroupDialog(false);
                  setLeaveConfirmText('');
                }}
              >
                Leave Group
              </Button>
            </MantineGroup>
          </Stack>
        </Modal>

        {/* Group Avatar Upload Dialog */}
        <AvatarUploadDialog
          open={showGroupAvatarUpload}
          onOpenChange={setShowGroupAvatarUpload}
          onUpload={handleGroupAvatarUpload}
          type="avatar"
          title="Upload Group Avatar"
        />

        {/* Group Banner Upload Dialog */}
        <AvatarUploadDialog
          open={showGroupBannerUpload}
          onOpenChange={setShowGroupBannerUpload}
          onUpload={handleGroupBannerUpload}
          type="banner"
          title="Upload Group Banner"
        />

        {/* Per-Group Avatar Upload Dialog */}
        <AvatarUploadDialog
          open={showPerGroupAvatarUpload}
          onOpenChange={setShowPerGroupAvatarUpload}
          onUpload={handlePerGroupAvatarUpload}
          type="avatar"
          title="Upload Your Group Avatar"
        />
      </div>
    </AppLayout>
  );
}
