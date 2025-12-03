'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { InviteMembersDialog } from '@/shared/components/InviteMembersDialog';
import { AvatarUploadDialog } from '@/shared/components/AvatarUploadDialog';
import { SectionHeader } from '@/shared/components/SectionHeader';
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
  Modal,
  Group,
  Text,
  Stack,
  Avatar,
  FloatingSaveIndicator,
  FileButton,
  Tooltip,
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useParams, useRouter } from 'next/navigation';
import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import { useConfirmModal } from '@/shared/hooks/useConfirmModal';
import { useAutoSave } from '@/lib/hooks/useAutoSave';
import { useScrollSpy } from '@/lib/hooks/useScrollSpy';
import { UserPlus, Shield, User as UserIcon, Upload, Trash2, Mail, X, Clock, Info, Palette, Settings, Users, AlertTriangle, LogOut, ArrowLeft, Eye, RefreshCw, TicketCheck, Copy, Check } from 'lucide-react';
import { getAvatarUrl } from '@/lib/utils/avatar';
import { SupportPermission } from '@/shared/types/support-permission';

export default function GroupSettingsPage() {
  const params = useParams();
  const router = useRouter();
  const groupId = params.id as string;

  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  // Confirm modal hook
  const { ConfirmModalComponent, openConfirmModal } = useConfirmModal();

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
      notifications.success('Member removed');
    },
    onError: (error) => {
      notifications.error('Failed to remove member', error);
    },
  });

  // Support code queries/mutations (for super admin only)
  const { data: supportCodes, refetch: refetchSupportCodes } = trpc.group.getSupportCodes.useQuery(
    { groupId },
    { enabled: !!membership && membership.role === 'ADMIN' }
  );
  const generateSupportCode = trpc.group.generateSupportCode.useMutation({
    onSuccess: () => {
      notifications.success('Support code generated');
      refetchSupportCodes();
    },
    onError: (error) => {
      notifications.error('Failed to generate support code', error);
    },
  });
  const revokeSupportCode = trpc.group.revokeSupportCode.useMutation({
    onSuccess: () => {
      notifications.success('Support code revoked');
      refetchSupportCodes();
    },
    onError: (error) => {
      notifications.error('Failed to revoke support code', error);
    },
  });

  // Pending invites - enabled for admins (membership?.role is checked, super admin also has ADMIN role)
  const {
    data: activeInvites,
    isLoading: invitesLoading,
    refetch: refetchInvites,
  } = trpc.group.listActiveInvites.useQuery(
    { groupId },
    { enabled: !!membership && membership.role === 'ADMIN' }
  );

  const disableInvite = trpc.group.disableInvite.useMutation({
    onSuccess: async () => {
      await refetchInvites();
      notifications.success('Invite cancelled');
    },
    onError: (error) => {
      notifications.error('Failed to cancel invite', error);
    },
  });

  const resendInvite = trpc.group.resendEmailInvite.useMutation({
    onSuccess: async () => {
      await refetchInvites();
      notifications.success('Invitation resent');
    },
    onError: (error) => {
      notifications.error('Failed to resend invite', error);
    },
  });

  // Filter for pending email invites
  const pendingEmailInvites = activeInvites?.filter(
    (invite) => invite.type === 'EMAIL' && invite.emailInvitedUser
  );

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [enableBirthdays, setEnableBirthdays] = useState(false);
  const [allowMemberInvites, setAllowMemberInvites] = useState(false);
  const [allowMemberEventCreation, setAllowMemberEventCreation] = useState(false);

  // Per-group identity state
  const [perGroupDisplayName, setPerGroupDisplayName] = useState('');
  const [perGroupAvatarUrl, setPerGroupAvatarUrl] = useState('');
  const [isUpdatingIdentity, setIsUpdatingIdentity] = useState(false);

  // Invite dialog state
  const [showInviteDialog, setShowInviteDialog] = useState(false);

  // Avatar upload dialog states
  const [showGroupAvatarUpload, setShowGroupAvatarUpload] = useState(false);
  const [showPerGroupAvatarUpload, setShowPerGroupAvatarUpload] = useState(false);

  // Confirmation dialog states
  const [showClearIdentityDialog, setShowClearIdentityDialog] = useState(false);
  const [showDeleteGroupDialog, setShowDeleteGroupDialog] = useState(false);
  const [showLeaveGroupDialog, setShowLeaveGroupDialog] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [leaveConfirmText, setLeaveConfirmText] = useState('');

  // Support code state
  const [showSupportCodeDialog, setShowSupportCodeDialog] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Initialize form with group data
  useEffect(() => {
    if (group) {
      setName(group.name);
      setDescription(group.description || '');
      setAvatarUrl(group.avatarUrl || '');
      setBannerUrl(group.bannerUrl || '');
      setEnableBirthdays(group.settings?.enableBirthdays || false);
      setAllowMemberInvites(group.settings?.allowMemberInvites === true);
      setAllowMemberEventCreation(group.settings?.allowMemberEventCreation === true);
    }
  }, [group]);

  // Initialize per-group identity
  useEffect(() => {
    if (membership) {
      setPerGroupDisplayName(membership.perGroupDisplayName || '');
      setPerGroupAvatarUrl(membership.perGroupAvatarUrl || '');
    }
  }, [membership]);

  // Check admin status early for auto-save enablement (must be before hooks that depend on it)
  const isSuperAdmin = session?.user?.email === group?.superAdmin?.email;
  const isAdmin = membership?.role === 'ADMIN' || isSuperAdmin;

  // Memoized group settings data for auto-save
  const groupSettingsData = useMemo(
    () => ({
      name,
      description,
      avatarUrl,
      bannerUrl,
      enableBirthdays,
      allowMemberInvites,
      allowMemberEventCreation,
    }),
    [name, description, avatarUrl, bannerUrl, enableBirthdays, allowMemberInvites, allowMemberEventCreation]
  );

  // Auto-save callback for group settings
  const saveGroupSettings = useCallback(
    async (data: typeof groupSettingsData) => {
      if (!data.name.trim()) return; // Don't save if name is empty
      await updateGroup.mutateAsync({
        id: groupId,
        name: data.name,
        description: data.description,
        avatarUrl: data.avatarUrl || undefined,
        bannerUrl: data.bannerUrl || undefined,
        settings: {
          enableBirthdays: data.enableBirthdays,
          allowMemberInvites: data.allowMemberInvites,
          allowMemberEventCreation: data.allowMemberEventCreation,
        },
      });
      await refetch();
    },
    [updateGroup, groupId, refetch]
  );

  // Auto-save for group settings (admin only)
  const groupSettingsSaveStatus = useAutoSave({
    data: groupSettingsData,
    onSave: saveGroupSettings,
    delay: 1000,
    enabled: isAdmin && !!group && !!name.trim(),
  });

  // Memoized identity data for auto-save
  const identityData = useMemo(
    () => ({
      displayName: perGroupDisplayName,
      avatarUrl: perGroupAvatarUrl,
    }),
    [perGroupDisplayName, perGroupAvatarUrl]
  );

  // Auto-save callback for identity
  const saveIdentity = useCallback(
    async (data: typeof identityData) => {
      await updateMyGroupProfile.mutateAsync({
        groupId,
        displayName: data.displayName || null,
        avatarUrl: data.avatarUrl || null,
      });
      await refetchMembership();
    },
    [updateMyGroupProfile, groupId, refetchMembership]
  );

  // Auto-save for per-group identity
  const identitySaveStatus = useAutoSave({
    data: identityData,
    onSave: saveIdentity,
    delay: 1000,
    enabled: !!membership,
  });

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
      notifications.success('Group avatar updated!');
    },
    [uploadGroupAvatar, utils, groupId, refetch]
  );

  // Handle group banner upload - upload then redirect to group page for inline editing
  const handleGroupBannerUpload = useCallback(
    async (file: File) => {
      // Read file as data URL
      const reader = new FileReader();
      reader.onload = async () => {
        const imageData = reader.result as string;
        try {
          const result = await uploadGroupBanner.mutateAsync({
            groupId,
            imageData,
            filename: file.name,
            // No cropArea - upload full image, crop on group page
          });
          // Update local state immediately for instant feedback
          setBannerUrl(result.url);
          // Invalidate and refetch to ensure consistency
          await utils.group.getById.invalidate({ id: groupId });
          notifications.success('Banner uploaded! Redirecting to edit...');
          // Redirect to group page with editBanner param to trigger inline editor
          router.push(`/groups/${groupId}?editBanner=true`);
        } catch (error) {
          notifications.error('Failed to upload banner', error);
        }
      };
      reader.readAsDataURL(file);
    },
    [uploadGroupBanner, utils, groupId, router]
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
      notifications.success('Your group avatar updated!');
    },
    [uploadPerGroupAvatar, utils, groupId, refetchMembership]
  );

  // Section definitions for table of contents - vary by role
  // Must be defined before early returns to ensure consistent hook order
  const sections = useMemo(() => [
    ...(isAdmin ? [
      { id: 'basic-info', label: 'Basic Information', icon: Info },
      { id: 'appearance', label: 'Appearance', icon: Palette },
      { id: 'features', label: 'Group Features', icon: Settings },
    ] : []),
    { id: 'my-identity', label: 'My Identity', icon: UserIcon },
    { id: 'members', label: 'Members', icon: Users },
    ...(isAdmin && pendingEmailInvites && pendingEmailInvites.length > 0 ? [
      { id: 'pending-invites', label: 'Pending Invites', icon: Mail },
    ] : []),
    ...(isSuperAdmin ? [
      { id: 'support-codes', label: 'Support Codes', icon: TicketCheck },
      { id: 'danger-zone', label: 'Danger Zone', icon: AlertTriangle },
    ] : [
      { id: 'leave-group', label: 'Leave Group', icon: LogOut },
    ]),
  ], [isAdmin, isSuperAdmin, pendingEmailInvites]);

  // Track active section for scroll-spy - must be called before early returns
  const activeSection = useScrollSpy({
    sectionIds: sections.map((s) => s.id),
  });

  // Early return after all hooks
  if (!session?.user) return null;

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
      notifications.success('Identity cleared!');
      refetchMembership();
      setShowClearIdentityDialog(false);
    } catch (error) {
      notifications.error('Failed to clear identity', error);
    } finally {
      setIsUpdatingIdentity(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (deleteConfirmText !== group?.name) {
      notifications.warning('Group name did not match. Deletion cancelled.');
      return;
    }
    try {
      await deleteGroup.mutateAsync({ id: groupId });
      notifications.success('Group deleted');
      window.location.href = '/groups';
    } catch (error) {
      if (error instanceof Error && error.message?.includes('FORBIDDEN')) {
        notifications.error('Only the Super Admin can delete this group');
      } else {
        notifications.error('Failed to delete group', error);
      }
    }
  };

  const handleCopySupportCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode(null), 2000);
    } catch {
      notifications.error('Failed to copy code');
    }
  };

  const handleLeaveGroup = async () => {
    if (leaveConfirmText !== group?.name) {
      notifications.warning('Group name did not match. Action cancelled.');
      return;
    }
    try {
      await leaveGroup.mutateAsync({ groupId });
      notifications.success('You have left the group');
      window.location.href = '/groups';
    } catch (error) {
      notifications.error('Failed to leave group', error);
    }
  };

  const handleRoleChange = async (membershipId: string, newRole: string) => {
    try {
      await updateMemberRole.mutateAsync({
        groupId,
        membershipId,
        role: newRole as 'ADMIN' | 'MEMBER',
      });
      notifications.success('Member role updated');
      refetchMembers();
    } catch (error) {
      notifications.error('Failed to update member role', error);
    }
  };

  const handleRemoveMember = async (userId: string, memberName: string) => {
    openConfirmModal({
      title: 'Remove Member',
      message: `Are you sure you want to remove ${memberName} from this group?`,
      confirmLabel: 'Remove',
      cancelLabel: 'Cancel',
      confirmVariant: 'destructive',
      onConfirm: async () => {
        await removeMember.mutateAsync({ groupId, userId });
      },
    });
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
        <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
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
            <p className="text-muted">Group not found</p>
            <Link href="/groups">
              <Button className="mt-4">Back to Groups</Button>
            </Link>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  return (
    <AppLayout user={session.user}>
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Back Navigation */}
        <div className="mb-4">
          <Link
            href={`/groups/${groupId}`}
            className="flex items-center gap-1.5 text-sm text-base-content/60 hover:text-base-content transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back
          </Link>
        </div>

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="heading-1 mb-2 font-heading font-bold">
                {isAdmin ? 'Group Settings' : 'My Group Identity'}
              </h1>
              <p className="text-muted">
                {isAdmin
                  ? "Manage your group's details and preferences"
                  : 'Customize how you appear to other members of this group'}
              </p>
            </div>
            <div className="flex gap-2">
              <Link href={`/groups/${groupId}`}>
                <Button variant="outline">
                  <Eye className="mr-2 h-4 w-4" />
                  View Group
                </Button>
              </Link>
              {isAdmin && (
                <Button variant="outline" onClick={() => setShowInviteDialog(true)}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Invite
                </Button>
              )}
            </div>
          </div>
        </div>

        <div className="flex gap-8">
          {/* Sticky Table of Contents - Hidden on mobile */}
          <nav className="hidden lg:block w-56 shrink-0">
            <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto">
              <p className="text-xs font-semibold text-base-content/50 uppercase tracking-wider mb-3">
                Settings
              </p>
              <ul className="space-y-1">
                {sections.map((section) => {
                  const Icon = section.icon;
                  const isActive = activeSection === section.id;
                  return (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className={`flex items-center gap-2.5 px-3 py-2 text-sm rounded-lg transition-colors ${
                          isActive
                            ? 'bg-primary/10 text-primary font-medium'
                            : 'text-base-content/70 hover:bg-base-200 hover:text-base-content'
                        }`}
                        onClick={(e) => {
                          e.preventDefault();
                          document.getElementById(section.id)?.scrollIntoView({ behavior: 'smooth' });
                        }}
                      >
                        <Icon className={`h-4 w-4 ${isActive ? 'text-primary' : ''}`} />
                        {section.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          </nav>

          {/* Main Content */}
          <div className="flex-1 min-w-0 space-y-6">
          {/* Basic Information - Admin Only */}
          {isAdmin && (
            <Card id="basic-info" className="scroll-mt-24">
              <SectionHeader
                icon={Info}
                title="Basic Information"
                description="Update your group's name and description"
              />
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name">Group Name</Label>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g., The Johnsons"
                  />
                </div>
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="A brief description of your group"
                    rows={4}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Appearance - Admin Only */}
          {isAdmin && (
            <Card id="appearance" className="scroll-mt-24">
              <SectionHeader
                icon={Palette}
                title="Appearance"
                description="Customize how your group looks"
              />
              <CardContent className="space-y-4">
                <div>
                  <Label>Group Avatar</Label>
                  <div className="flex items-center gap-4 mt-2">
                    {group?.avatarUrl && (
                      <Avatar
                        src={group.avatarUrl}
                        alt={group.name}
                        size="lg"
                        fallback={group.name.charAt(0).toUpperCase()}
                      />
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
                  <p className="text-muted mt-1 text-xs">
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
                  <FileButton
                    onChange={(files) => files[0] && handleGroupBannerUpload(files[0])}
                    accept="image/png,image/jpeg,image/jpg,image/webp"
                    leftIcon={<Upload className="h-4 w-4" />}
                    className="w-full"
                  >
                    {bannerUrl ? 'Change Banner' : 'Upload Banner'}
                  </FileButton>
                  <p className="text-muted mt-1 text-xs">
                    Upload a custom banner for your group. You&apos;ll be taken to the group page to crop and position it.</p>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Group Features - Admin Only */}
          {isAdmin && (
            <Card id="features" className="scroll-mt-24">
              <SectionHeader
                icon={Settings}
                title="Group Features"
                description="Enable or disable special features"
              />
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="enableBirthdays">Birthday Tracking</Label>
                    <p className="text-muted text-sm">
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
                    <Label htmlFor="allowMemberInvites">Allow Member Invites</Label>
                    <p className="text-muted text-sm">
                      Allow all members to invite new people. When disabled, only admins can send invites.
                    </p>
                  </div>
                  <Checkbox
                    id="allowMemberInvites"
                    checked={allowMemberInvites}
                    onCheckedChange={(checked) => setAllowMemberInvites(checked === true)}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="allowMemberEventCreation">Allow Member Event Creation</Label>
                    <p className="text-muted text-sm">
                      Allow all members to create events. When disabled, only admins can create and modify events.
                    </p>
                  </div>
                  <Checkbox
                    id="allowMemberEventCreation"
                    checked={allowMemberEventCreation}
                    onCheckedChange={(checked) => setAllowMemberEventCreation(checked === true)}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* My Identity in This Group */}
          <Card id="my-identity" className="scroll-mt-24">
            <SectionHeader
              icon={UserIcon}
              title="My Identity in This Group"
              description="Customize how you appear to other members of this group"
            />
            <CardContent className="space-y-4">
              <div className="bg-base-200/50 border-base-300 mb-4 rounded-lg border p-4">
                <p className="text-muted text-sm">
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
                <p className="text-muted mt-1 text-xs">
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
                      fallback={(perGroupDisplayName || membership?.user?.displayName || 'U').charAt(0).toUpperCase()}
                    />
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
                <p className="text-muted mt-1 text-xs">
                  Upload a custom avatar for this group. Leave unset to use your global avatar.
                </p>
              </div>

              {(perGroupDisplayName || perGroupAvatarUrl) && (
                <div className="flex gap-3 pt-2">
                  <Button
                    variant="outline"
                    onClick={() => setShowClearIdentityDialog(true)}
                    disabled={isUpdatingIdentity}
                  >
                    Clear Custom Identity
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Members List - All Members Can View */}
          <Card id="members" className="scroll-mt-24">
            <SectionHeader
              icon={Users}
              title="Members"
              description={isAdmin ? 'Manage group members and their roles' : 'View group members'}
              action={isAdmin && (
                <Button variant="outline" onClick={() => setShowInviteDialog(true)}>
                  <UserPlus className="mr-2 h-4 w-4" />
                  Invite Member
                </Button>
              )}
            />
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
                    const displayName = member.user.displayName || 'Unknown User';
                    const displayAvatar = member.user.avatarUrl;

                    return (
                      <div
                        key={member.id}
                        className="flex items-center gap-3 rounded-lg border border-base-200 p-3 transition-colors hover:bg-base-200/50"
                      >
                        <Avatar
                          src={displayAvatar || undefined}
                          alt={displayName}
                          size="default"
                          fallback={displayName.charAt(0).toUpperCase()}
                        />
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">
                            {displayName}
                          </p>
                          {isAdmin && (
                            <p className="text-muted text-sm truncate">{member.user.email}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {member.isSuperAdmin && (
                            <span className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                              <Shield className="h-3 w-3" />
                              Super Admin
                            </span>
                          )}
                          {isSuperAdmin && !member.isSuperAdmin ? (
                            <Select
                              value={member.role}
                              onChange={(e) => handleRoleChange(member.id, e.target.value)}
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
                              disabled={updateMemberRole.isPending}
                            />
                          ) : (
                            <div className="flex items-center gap-2 text-muted text-sm px-3">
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
                              className="text-error hover:bg-error/10 hover:text-error"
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
                  <p className="text-muted text-sm">No members found</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pending Invites - Admin Only */}
          {isAdmin && pendingEmailInvites && pendingEmailInvites.length > 0 && (
            <Card id="pending-invites" className="scroll-mt-24">
              <SectionHeader
                icon={Mail}
                title="Pending Invites"
                description="Email invitations awaiting response"
              />
              <CardContent>
                <div className="space-y-3">
                  {pendingEmailInvites.map((invite) => {
                    // Check if resend is allowed (once per hour)
                    const lastSentAt = invite.lastSentAt ? new Date(invite.lastSentAt) : null;
                    const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
                    const canResend = !lastSentAt || lastSentAt < oneHourAgo;
                    const minutesUntilResend = lastSentAt && !canResend
                      ? Math.ceil((lastSentAt.getTime() + 60 * 60 * 1000 - Date.now()) / (60 * 1000))
                      : 0;
                    const isResending = resendInvite.isPending && resendInvite.variables?.inviteId === invite.id;

                    return (
                      <div
                        key={invite.id}
                        className="flex items-center gap-3 rounded-lg border border-dashed border-base-300 bg-base-200/30 p-3"
                      >
                        <div className="icon-box-md bg-base-300 rounded-full">
                          <Mail className="h-5 w-5 text-muted" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{invite.emailInvitedUser}</p>
                          <div className="flex items-center gap-2 text-muted text-xs">
                            <span>Invited by {invite.createdBy.displayName}</span>
                            <span>•</span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              Expires {new Date(invite.expiresAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Tooltip
                            label={canResend ? 'Resend invitation email' : `Resend available in ${minutesUntilResend} min`}
                            position="top"
                          >
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => resendInvite.mutate({ inviteId: invite.id })}
                              className={canResend
                                ? 'text-primary hover:bg-primary/10 hover:text-primary'
                                : 'text-base-content/30 cursor-not-allowed'
                              }
                              disabled={!canResend || resendInvite.isPending || disableInvite.isPending}
                            >
                              {isResending ? (
                                <span className="loading loading-spinner loading-xs" />
                              ) : (
                                <RefreshCw className={`h-4 w-4 ${!canResend ? 'text-base-content/50' : ''}`} />
                              )}
                            </Button>
                          </Tooltip>
                          <Tooltip label="Cancel invitation" position="top">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                openConfirmModal({
                                  title: 'Cancel Invitation',
                                  message: `Are you sure you want to cancel the invitation for ${invite.emailInvitedUser}?`,
                                  confirmLabel: 'Cancel Invite',
                                  confirmVariant: 'destructive',
                                  onConfirm: async () => {
                                    await disableInvite.mutateAsync({ inviteId: invite.id });
                                  },
                                });
                              }}
                              className="text-error hover:bg-error/10 hover:text-error"
                              disabled={disableInvite.isPending || resendInvite.isPending}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </Tooltip>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Support Codes - Super Admin Only */}
          {isSuperAdmin && (
            <Card id="support-codes" className="scroll-mt-24">
              <SectionHeader
                icon={TicketCheck}
                title="Support Codes"
                description="Generate codes to grant platform support access to this group"
                action={
                  <Button
                    variant="outline"
                    onClick={() => setShowSupportCodeDialog(true)}
                    disabled={generateSupportCode.isPending}
                  >
                    <TicketCheck className="mr-2 h-4 w-4" />
                    Generate Code
                  </Button>
                }
              />
              <CardContent>
                <div className="bg-base-200/50 border-base-300 mb-4 rounded-lg border p-4">
                  <p className="text-muted text-sm">
                    Support codes allow platform administrators to temporarily access your group
                    for troubleshooting. Codes expire after 24 hours and grant read-only access
                    by default. Share these only with official support staff.
                  </p>
                </div>

                {supportCodes && supportCodes.length > 0 ? (
                  <div className="space-y-3">
                    {supportCodes.map((code) => {
                      const isExpired = new Date(code.expiresAt) < new Date();
                      const isCopied = copiedCode === code.code;

                      return (
                        <div
                          key={code.id}
                          className={`flex items-center gap-3 rounded-lg border p-3 ${
                            isExpired || code.revokedAt
                              ? 'bg-base-200/30 border-base-300 opacity-60'
                              : 'border-primary/20 bg-primary/5'
                          }`}
                        >
                          <div className="icon-box-md bg-primary/10 rounded-lg">
                            <TicketCheck className="h-5 w-5 text-primary" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <code className="font-mono text-sm font-semibold">
                                {code.code}
                              </code>
                              {!isExpired && !code.revokedAt && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleCopySupportCode(code.code)}
                                  className="h-6 w-6 p-0"
                                >
                                  {isCopied ? (
                                    <Check className="h-3 w-3 text-success" />
                                  ) : (
                                    <Copy className="h-3 w-3" />
                                  )}
                                </Button>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-muted text-xs mt-1">
                              <span className="capitalize">{code.permissions.map(p => p.toLowerCase().replace('_', ' ')).join(', ')}</span>
                              <span>•</span>
                              {code.revokedAt ? (
                                <span className="text-error">Revoked</span>
                              ) : isExpired ? (
                                <span className="text-warning">Expired</span>
                              ) : (
                                <span>Expires {new Date(code.expiresAt).toLocaleString()}</span>
                              )}
                              {code.usedAt && (
                                <>
                                  <span>•</span>
                                  <span className="text-success">Redeemed</span>
                                </>
                              )}
                            </div>
                          </div>
                          {!isExpired && !code.revokedAt && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                openConfirmModal({
                                  title: 'Revoke Support Code',
                                  message: 'Are you sure you want to revoke this support code? Any active support sessions using this code will be terminated.',
                                  confirmLabel: 'Revoke',
                                  confirmVariant: 'destructive',
                                  onConfirm: async () => {
                                    await revokeSupportCode.mutateAsync({
                                      groupId,
                                      codeId: code.id,
                                    });
                                  },
                                });
                              }}
                              className="text-error hover:bg-error/10 hover:text-error"
                              disabled={revokeSupportCode.isPending}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8">
                    <TicketCheck className="h-12 w-12 mx-auto mb-4 text-base-content/20" />
                    <p className="text-muted text-sm">No support codes generated</p>
                    <p className="text-muted text-xs mt-1">
                      Generate a code when you need help from platform support
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Orphaned Wishlists - Admin Only */}
          {isAdmin && (
            <Card id="orphaned-wishlists" className="scroll-mt-24">
              <SectionHeader
                icon={AlertTriangle}
                title="Orphaned Wishlists"
                description="Manage wishlists from cancelled or expired invites"
              />
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">View Orphaned Wishlists</p>
                    <p className="text-muted text-sm">
                      Delete or reassign wishlists that were created for invites that never completed
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    onClick={() => router.push(`/groups/${groupId}/settings/orphaned-wishlists`)}
                  >
                    Manage Wishlists
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Danger Zone - Super Admin Only */}
          {isSuperAdmin && (
            <Card id="danger-zone" className="scroll-mt-24 border-error">
              <SectionHeader
                icon={AlertTriangle}
                title="Danger Zone"
                description="Irreversible and destructive actions"
                iconBoxClassName="bg-error/10"
                iconClassName="text-error"
              />
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Delete Group</p>
                    <p className="text-muted text-sm">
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
            <Card id="leave-group" className="scroll-mt-24 border-error">
              <SectionHeader
                icon={LogOut}
                title="Leave Group"
                description="Remove yourself from this group"
                iconBoxClassName="bg-error/10"
                iconClassName="text-error"
              />
              <CardContent>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium">Leave {group?.name}</p>
                    <p className="text-muted text-sm">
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
        </div>

        {/* Invite Members Dialog */}
        <InviteMembersDialog
          opened={showInviteDialog}
          onClose={() => setShowInviteDialog(false)}
          groupId={groupId}
          groupName={group?.name || ''}
        />

        {/* Generate Support Code Modal */}
        <Modal
          opened={showSupportCodeDialog}
          onClose={() => setShowSupportCodeDialog(false)}
          title="Generate Support Code"
        >
          <Stack>
            <Text size="sm" variant="muted">
              Generate a support code to share with platform administrators. The code will grant
              temporary access to view this group for troubleshooting purposes.
            </Text>
            <div className="alert alert-warning">
              <Info className="h-4 w-4" />
              <span className="text-sm">
                Only share support codes with verified Dibgifts support staff.
              </span>
            </div>
            <div>
              <Label>Permission Level</Label>
              <div className="mt-2 space-y-2">
                <label className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer hover:bg-base-200/50 transition-colors">
                  <input
                    type="radio"
                    name="permission"
                    value="VIEW_ONLY"
                    defaultChecked
                    className="radio radio-sm mt-0.5"
                  />
                  <div>
                    <p className="font-medium text-sm">View Only</p>
                    <p className="text-xs text-muted">Support can view members and wishlists</p>
                  </div>
                </label>
                <label className="flex items-start gap-3 p-3 border rounded-lg cursor-pointer hover:bg-base-200/50 transition-colors">
                  <input
                    type="radio"
                    name="permission"
                    value="FULL_ACCESS"
                    className="radio radio-sm mt-0.5"
                  />
                  <div>
                    <p className="font-medium text-sm">Full Access</p>
                    <p className="text-xs text-muted">Support can moderate content, manage invites, and edit items</p>
                  </div>
                </label>
              </div>
            </div>
            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowSupportCodeDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  const permissionLevel = (document.querySelector('input[name="permission"]:checked') as HTMLInputElement)?.value;
                  // Map permission level to actual permission array
                  const permissions: SupportPermission[] = permissionLevel === 'FULL_ACCESS'
                    ? [SupportPermission.VIEW_MEMBERS, SupportPermission.VIEW_WISHLISTS, SupportPermission.MODERATE_CONTENT, SupportPermission.MANAGE_INVITES, SupportPermission.EDIT_ITEMS]
                    : [SupportPermission.VIEW_MEMBERS, SupportPermission.VIEW_WISHLISTS];
                  generateSupportCode.mutate({
                    groupId,
                    permissions,
                  });
                  setShowSupportCodeDialog(false);
                }}
                disabled={generateSupportCode.isPending}
              >
                {generateSupportCode.isPending ? 'Generating...' : 'Generate Code'}
              </Button>
            </Group>
          </Stack>
        </Modal>

        {/* Clear Identity Confirmation */}
        <Modal
          opened={showClearIdentityDialog}
          onClose={() => setShowClearIdentityDialog(false)}
          title="Clear Custom Identity?"
        >
          <Stack>
            <Text size="sm" variant="muted">
              This will remove your custom display name and avatar for this group. You will revert
              to your global profile.
            </Text>
            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowClearIdentityDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleClearIdentity}>Clear Identity</Button>
            </Group>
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
            <Text size="sm" variant="muted">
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
            <Group justify="end" className="mt-4">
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
            </Group>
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
            <Text size="sm" variant="muted">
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
            <Group justify="end" className="mt-4">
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
            </Group>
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

        {/* Per-Group Avatar Upload Dialog */}
        <AvatarUploadDialog
          open={showPerGroupAvatarUpload}
          onOpenChange={setShowPerGroupAvatarUpload}
          onUpload={handlePerGroupAvatarUpload}
          type="avatar"
          title="Upload Your Group Avatar"
        />

        {/* Confirm Modal Component */}
        {ConfirmModalComponent}

        {/* Floating save indicators */}
        {isAdmin && (
          <FloatingSaveIndicator
            status={groupSettingsSaveStatus.status}
            error={groupSettingsSaveStatus.error}
            className="bottom-20"
          />
        )}
        <FloatingSaveIndicator
          status={identitySaveStatus.status}
          error={identitySaveStatus.error}
        />
      </div>
    </AppLayout>
  );
}
