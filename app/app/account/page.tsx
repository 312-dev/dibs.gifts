'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Input,
  Textarea,
  Button,
  Label,
  Avatar,
  FloatingSaveIndicator,
  Skeleton,
  Modal,
  Menu,
} from '@/shared/ui';
import { AvatarUploadDialog } from '@/shared/components/AvatarUploadDialog';
import { ThemeToggle } from '@/shared/components/ThemeToggle';
import { NotificationSettings } from '@/shared/components/NotificationSettings';
import { GroupDibsSettings } from '@/shared/components/GroupDibsSettings';
import { trpc } from '@/lib/trpc/client';
import { useSession, signOut } from 'next-auth/react';
import { useState, useEffect, useCallback } from 'react';
import { redirect } from 'next/navigation';
import { useAutoSave } from '@/lib/hooks/useAutoSave';
import { useScrollSpy } from '@/lib/hooks/useScrollSpy';
import { getAvatarUrl } from '@/lib/utils/avatar';
import { Upload, Trash2, Pencil, Crop, RefreshCw, Loader2, Mail, Clock, X, Home, Gift, Key, Eye, EyeOff, Download, Shield, ExternalLink, User, Bell, Palette, MapPin, AlertTriangle, Settings, Type, RotateCcw, DollarSign, Users } from 'lucide-react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import { dateToInputValue } from '@/shared/lib/date-utils';
import { useZoom, MIN_ZOOM, MAX_ZOOM, DEFAULT_ZOOM } from '@/lib/hooks/useZoom';

export default function AccountPage() {
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const utils = trpc.useUtils();
  const { data: user, isLoading } = trpc.user.me.useQuery();

  // Mutations with automatic query invalidation
  const invalidateUserQueries = useCallback(() => {
    utils.user.me.invalidate();
  }, [utils]);

  const updateProfile = trpc.user.updateProfile.useMutation({
    onSuccess: invalidateUserQueries,
  });
  const updateAddress = trpc.user.updateShippingAddress.useMutation({
    onSuccess: () => {
      invalidateUserQueries();
      utils.user.getShippingAddress.invalidate();
    },
  });
  const { data: shippingAddress } = trpc.user.getShippingAddress.useQuery();
  const uploadAvatar = trpc.user.uploadAvatar.useMutation({
    onSuccess: invalidateUserQueries,
  });
  const removeCustomAvatar = trpc.user.removeCustomAvatar.useMutation({
    onSuccess: invalidateUserQueries,
  });
  const regenerateAvatar = trpc.user.regenerateAvatar.useMutation({
    onSuccess: invalidateUserQueries,
  });
  const { data: groups } = trpc.group.list.useQuery();
  const { data: homePagePreference } = trpc.user.getHomePagePreference.useQuery();
  const updateHomePagePreference = trpc.user.updateHomePagePreference.useMutation({
    onSuccess: () => {
      utils.user.getHomePagePreference.invalidate();
      notifications.success('Landing page updated');
    },
    onError: (error) => {
      notifications.error('Failed to update landing page', error.message);
    },
  });

  const [displayName, setDisplayName] = useState('');
  const [birthDate, setBirthDate] = useState('');
  const [giftPreferences, setGiftPreferences] = useState('');
  const [avatarStyle, setAvatarStyle] = useState<'thumbs' | 'avataaars' | 'bottts' | 'lorelei'>(
    'thumbs'
  );
  const [themePreference, setThemePreference] = useState<'light' | 'dark' | 'system'>('system');
  const [showAge, setShowAge] = useState(false);
  const [showAvatarUpload, setShowAvatarUpload] = useState(false);
  const [showRemoveAvatarDialog, setShowRemoveAvatarDialog] = useState(false);
  const [recropMode, setRecropMode] = useState(false);
  const [isRegeneratingAvatar, setIsRegeneratingAvatar] = useState(false);
  const [lastRegenerateTime, setLastRegenerateTime] = useState<number>(0);
  const [hasLoadedProfile, setHasLoadedProfile] = useState(false);
  const [hasLoadedAddress, setHasLoadedAddress] = useState(false);

  // Email change state
  const [showEmailChangeDialog, setShowEmailChangeDialog] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const { data: pendingEmailChange, refetch: refetchPendingEmail } = trpc.user.getPendingEmailChange.useQuery();
  const initiateEmailChange = trpc.user.initiateEmailChange.useMutation({
    onSuccess: () => {
      notifications.success('Verification email sent', 'Check your inbox at the new email address');
      setShowEmailChangeDialog(false);
      setNewEmail('');
      refetchPendingEmail();
    },
    onError: (error) => {
      notifications.error('Failed to initiate email change', error.message);
    },
  });
  const cancelEmailChange = trpc.user.cancelEmailChange.useMutation({
    onSuccess: () => {
      notifications.success('Email change cancelled');
      refetchPendingEmail();
    },
    onError: (error) => {
      notifications.error('Failed to cancel', error.message);
    },
  });

  // Password state
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [showChangePasswordDialog, setShowChangePasswordDialog] = useState(false);
  const [showRemovePasswordDialog, setShowRemovePasswordDialog] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ password: '', confirmPassword: '' });
  const [changePasswordForm, setChangePasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [removePasswordForm, setRemovePasswordForm] = useState({ currentPassword: '' });
  const [showPasswords, setShowPasswords] = useState({ current: false, new: false, confirm: false });

  const { data: passwordStatus, refetch: refetchPasswordStatus } = trpc.user.hasPassword.useQuery();

  const setPassword = trpc.user.setPassword.useMutation({
    onSuccess: () => {
      notifications.success('Password set successfully');
      setShowPasswordDialog(false);
      setPasswordForm({ password: '', confirmPassword: '' });
      refetchPasswordStatus();
    },
    onError: (error) => {
      notifications.error('Failed to set password', error.message);
    },
  });

  const changePassword = trpc.user.changePassword.useMutation({
    onSuccess: () => {
      notifications.success('Password changed successfully');
      setShowChangePasswordDialog(false);
      setChangePasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    },
    onError: (error) => {
      notifications.error('Failed to change password', error.message);
    },
  });

  const removePassword = trpc.user.removePassword.useMutation({
    onSuccess: () => {
      notifications.success('Password removed', 'You can now only sign in with a magic link');
      setShowRemovePasswordDialog(false);
      setRemovePasswordForm({ currentPassword: '' });
      refetchPasswordStatus();
    },
    onError: (error) => {
      notifications.error('Failed to remove password', error.message);
    },
  });

  const [address, setAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
    specialInstructions: '',
  });

  // Account deletion state
  const [showDeleteAccountDialog, setShowDeleteAccountDialog] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeletePassword, setShowDeletePassword] = useState(false);

  // Zoom settings
  const { zoom, pendingZoom, setPendingZoom, commitZoom, resetZoom } = useZoom();

  // Section definitions for table of contents - defined early so useScrollSpy can use them
  const sections = [
    { id: 'identity', label: 'Identity', icon: User },
    { id: 'email-security', label: 'Email & Security', icon: Key },
    { id: 'gift-preferences', label: 'Gift Preferences', icon: Gift },
    { id: 'shipping-address', label: 'Shipping Address', icon: MapPin },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'group-dibs', label: 'Group Dibs', icon: DollarSign },
    { id: 'group-dibs-emails', label: 'Group Dib Emails', icon: Users },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'landing-page', label: 'Landing Page', icon: Home },
    { id: 'privacy-data', label: 'Privacy & Data', icon: Shield },
  ];

  // Track active section for scroll-spy - must be called before any early returns
  const activeSection = useScrollSpy({
    sectionIds: sections.map((s) => s.id),
    offset: 120,
  });

  const { data: deletionStatus, refetch: refetchDeletionStatus } = trpc.user.getAccountDeletionStatus.useQuery();

  const requestAccountDeletion = trpc.user.requestAccountDeletion.useMutation({
    onSuccess: async () => {
      notifications.success('Account scheduled for deletion', 'You have 7 days to cancel this request');
      setShowDeleteAccountDialog(false);
      setDeletePassword('');
      // Log user out and redirect to a recovery page
      await signOut({ callbackUrl: '/auth/account-scheduled-deletion' });
    },
    onError: (error) => {
      notifications.error('Failed to delete account', error.message);
    },
  });

  const cancelAccountDeletion = trpc.user.cancelAccountDeletion.useMutation({
    onSuccess: () => {
      notifications.success('Deletion cancelled', 'Your account has been restored');
      refetchDeletionStatus();
    },
    onError: (error) => {
      notifications.error('Failed to cancel deletion', error.message);
    },
  });

  // Update local state when user data loads
  useEffect(() => {
    if (user && !hasLoadedProfile) {
      setDisplayName(user.displayName || '');
      setBirthDate(user.birthDate ? dateToInputValue(user.birthDate) : '');
      setGiftPreferences(user.giftPreferences || '');
      setAvatarStyle(user.avatarStyle || 'thumbs');
      setThemePreference(user.themePreference || 'system');
      setShowAge(user.showAge || false);
      setHasLoadedProfile(true);
    }
  }, [user, hasLoadedProfile]);

  useEffect(() => {
    if (shippingAddress && !hasLoadedAddress) {
      setAddress({
        ...shippingAddress,
        specialInstructions: shippingAddress.specialInstructions ?? '',
      });
      setHasLoadedAddress(true);
    }
  }, [shippingAddress, hasLoadedAddress]);

  // Auto-save profile data
  const profileData = {
    displayName,
    birthDate,
    giftPreferences,
    avatarStyle,
    themePreference,
    showAge,
  };

  const saveProfile = useCallback(
    async (data: typeof profileData) => {
      await updateProfile.mutateAsync({
        displayName: data.displayName,
        birthDate: data.birthDate || undefined,
        giftPreferences: data.giftPreferences,
        avatarStyle: data.avatarStyle,
        themePreference: data.themePreference,
        showAge: data.showAge,
      });
      await utils.user.me.invalidate();
    },
    [updateProfile, utils]
  );

  // Handle avatar upload
  const handleAvatarUpload = useCallback(
    async (
      imageData: string,
      filename: string,
      cropArea: { x: number; y: number; width: number; height: number }
    ) => {
      await uploadAvatar.mutateAsync({ imageData, filename, cropArea });
      await utils.user.me.invalidate();
    },
    [uploadAvatar, utils]
  );

  // Handle remove custom avatar
  const handleRemoveAvatar = useCallback(async () => {
    await removeCustomAvatar.mutateAsync();
    await utils.user.me.invalidate();
    setShowRemoveAvatarDialog(false);
  }, [removeCustomAvatar, utils]);

  // Handle regenerate avatar (with rate limiting)
  const handleRegenerateAvatar = useCallback(async () => {
    const now = Date.now();
    const RATE_LIMIT_MS = 3000; // 3 seconds between regenerations

    // Check rate limit
    if (now - lastRegenerateTime < RATE_LIMIT_MS) {
      const remainingSeconds = Math.ceil((RATE_LIMIT_MS - (now - lastRegenerateTime)) / 1000);
      notifications.warning(`Please wait ${remainingSeconds} more second${remainingSeconds > 1 ? 's' : ''} before regenerating again.`);
      return;
    }

    setIsRegeneratingAvatar(true);
    setLastRegenerateTime(now);
    try {
      // Generate a new random avatar with the same style
      await regenerateAvatar.mutateAsync();
      await utils.user.me.invalidate();
    } finally {
      setIsRegeneratingAvatar(false);
    }
  }, [regenerateAvatar, utils, lastRegenerateTime]);

  const { status: profileStatus, error: profileError, saveNow: saveProfileNow } = useAutoSave({
    data: profileData,
    onSave: saveProfile,
    delay: 1000,
    enabled: !isLoading && !!user && hasLoadedProfile,
  });
  const profileSaveStatus = { status: profileStatus, error: profileError };

  // Auto-save address data
  const saveAddress = useCallback(
    async (data: typeof address) => {
      await updateAddress.mutateAsync(data);
    },
    [updateAddress]
  );

  const { status: addressStatus, error: addressError, saveNow: saveAddressNow } = useAutoSave({
    data: address,
    onSave: saveAddress,
    delay: 1000,
    enabled: !isLoading && !!user && hasLoadedAddress,
  });
  const addressSaveStatus = { status: addressStatus, error: addressError };

  // Clear regenerating state when profile save completes
  useEffect(() => {
    if (profileSaveStatus.status === 'saved' && isRegeneratingAvatar) {
      setIsRegeneratingAvatar(false);
    }
  }, [profileSaveStatus.status, isRegeneratingAvatar]);

  // Determine avatar URL with proper fallback chain
  const avatarUrl = user ? getAvatarUrl(user) : '';

  if (!session || isLoading) {
    return (
      <AppLayout user={session?.user || {}}>
        <PageContainer size="md">
          {/* Header skeleton */}
          <div className="mb-8">
            <Skeleton className="mb-2 h-10 w-[250px]" />
            <Skeleton className="h-5 w-[300px]" />
          </div>
          {/* Profile section skeleton */}
          <Card className="mb-6">
            <CardHeader>
              <Skeleton className="h-6 w-[200px]" />
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Avatar skeleton */}
              <div className="flex items-center gap-6">
                <Skeleton className="h-24 w-24 rounded-full" />
                <div className="flex-1">
                  <Skeleton className="mb-2 h-4 w-[150px]" />
                  <Skeleton className="h-10 w-[120px]" />
                </div>
              </div>
              {/* Form fields skeleton */}
              <div className="space-y-4">
                <div>
                  <Skeleton className="mb-2 h-4 w-[100px]" />
                  <Skeleton className="h-10 w-full" />
                </div>
                <div>
                  <Skeleton className="mb-2 h-4 w-[120px]" />
                  <Skeleton className="h-10 w-full" />
                </div>
              </div>
            </CardContent>
          </Card>
          {/* Additional cards skeleton */}
          <Card className="mb-6">
            <CardHeader>
              <Skeleton className="h-6 w-[180px]" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i}>
                    <Skeleton className="mb-2 h-4 w-[120px]" />
                    <Skeleton className="h-10 w-full" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </PageContainer>
      </AppLayout>
    );
  }

  // session.user exists because of onUnauthenticated guard
  if (!session?.user) {
    return null;
  }

  return (
    <AppLayout user={session.user}>
      <PageContainer size="md">
        <PageHeader
          title="Account Settings"
          description="Manage your profile and preferences"
          icon={Settings}
        />

        <div className="flex gap-8">
          {/* Sticky Table of Contents - Hidden on mobile */}
          <nav className="hidden w-56 shrink-0 lg:block">
            <div className="sticky top-24">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-base-content/50">
                Settings
              </p>
              <div className="rounded-xl border border-base-300 bg-base-100/80 p-3 shadow-sm">
                <ul className="space-y-1">
                  {sections.map((section) => {
                    const Icon = section.icon;
                    const isActive = activeSection === section.id;
                    return (
                      <li key={section.id}>
                        <a
                          href={`#${section.id}`}
                          className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-[colors,shadow] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 ${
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
            </div>
          </nav>

          {/* Main Content */}
          <div className="flex-1 min-w-0 space-y-6 max-w-3xl">
          {/* Identity Section */}
          <Card id="identity" className="scroll-mt-24">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
                  <User className="h-5 w-5 text-base-content/70" />
                </div>
                <div>
                  <CardTitle>Identity</CardTitle>
                  <CardDescription>Customize how you appear to others</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Avatar Row */}
              <div className="flex items-center gap-4">
                <div className="relative inline-block shrink-0">
                  <Avatar
                    src={avatarUrl}
                    alt={displayName}
                    fallback={displayName?.[0] || '?'}
                    className="h-20 w-20 text-2xl"
                  />
                  <div className="absolute bottom-0 right-0">
                    <Menu withinPortal zIndex={300}>
                      <Menu.Target>
                        <button
                          className="rounded-full bg-primary p-1.5 text-primary-content shadow-md transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                          title="Edit avatar"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Label>Avatar Options</Menu.Label>
                        <Menu.Divider />
                        <Menu.Item
                          leftSection={<Upload className="h-4 w-4" />}
                          onClick={() => {
                            setRecropMode(false);
                            setShowAvatarUpload(true);
                          }}
                        >
                          {user?.customAvatarUrl ? 'Change Photo' : 'Upload Photo'}
                        </Menu.Item>
                        {user?.customAvatarUrl && user?.originalAvatarUrl && (
                          <>
                            <Menu.Item
                              leftSection={<Crop className="h-4 w-4" />}
                              onClick={() => {
                                setRecropMode(true);
                                setShowAvatarUpload(true);
                              }}
                            >
                              Re-crop Photo
                            </Menu.Item>
                            <Menu.Divider />
                            <Menu.Item
                              leftSection={<Trash2 className="h-4 w-4" />}
                              onClick={() => setShowRemoveAvatarDialog(true)}
                              color="red"
                            >
                              Remove Photo
                            </Menu.Item>
                          </>
                        )}
                      </Menu.Dropdown>
                    </Menu>
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-base-content">
                    {user?.customAvatarUrl ? 'Custom Photo' : `${avatarStyle.charAt(0).toUpperCase() + avatarStyle.slice(1)} Avatar`}
                  </p>
                  {!user?.customAvatarUrl && (
                    <div className="mt-2 flex items-center gap-2">
                      <select
                        id="avatarStyle"
                        value={avatarStyle}
                        onChange={(e) => {
                          const value = e.target.value as typeof avatarStyle;
                          setAvatarStyle(value);
                          setIsRegeneratingAvatar(true);
                        }}
                        disabled={isRegeneratingAvatar}
                        className="select select-bordered select-sm flex-1 max-w-[180px]"
                      >
                        <option value="thumbs">Thumbs</option>
                        <option value="avataaars">Avataaars</option>
                        <option value="bottts">Bottts</option>
                        <option value="lorelei">Lorelei</option>
                      </select>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleRegenerateAvatar}
                        disabled={isRegeneratingAvatar}
                        className="shrink-0 gap-1.5 px-2"
                        title="Generate a new random avatar"
                      >
                        {isRegeneratingAvatar ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <RefreshCw className="h-4 w-4" />
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Display Name */}
              <div>
                <Label htmlFor="displayName" className="text-sm font-medium">
                  Display Name
                </Label>
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className="mt-1"
                  onEnterSubmit={saveProfileNow}
                />
              </div>

              {/* Birthday */}
              <div>
                <Label htmlFor="birthDate" className="text-sm font-medium">
                  Birthday
                </Label>
                <div className="mt-1 flex items-center gap-3">
                  <input
                    type="date"
                    id="birthDate"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    className="input input-bordered flex-1"
                  />
                  <label className="flex cursor-pointer items-center gap-2 text-sm text-base-content/70">
                    <input
                      type="checkbox"
                      checked={showAge}
                      onChange={(e) => setShowAge(e.target.checked)}
                      className="toggle toggle-sm toggle-primary"
                    />
                    <span className="whitespace-nowrap">Show age</span>
                  </label>
                </div>
                <p className="text-base-content/50 mt-1 text-xs">
                  {showAge ? 'Your age will be visible on birthday lists' : 'Only your birthday (not age) will be shown'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Email & Security */}
          <Card id="email-security" className="scroll-mt-24">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
                  <Key className="h-5 w-5 text-base-content/70" />
                </div>
                <div>
                  <CardTitle>Email & Security</CardTitle>
                  <CardDescription>Manage your login email address</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Email Address</Label>
                <div className="mt-1 flex items-center gap-3">
                  <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-base-200 rounded-lg">
                    <Mail className="h-4 w-4 text-base-content/50" />
                    <span className="text-base-content">{user?.email}</span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowEmailChangeDialog(true)}
                  >
                    Change
                  </Button>
                </div>
              </div>

              {pendingEmailChange && (
                <div className="rounded-lg border border-warning/30 bg-warning/5 p-4 shadow-sm transition-[colors,shadow]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Clock className="mt-0.5 h-5 w-5 text-warning" />
                      <div>
                        <p className="text-sm font-medium text-base-content">
                          Pending email change
                        </p>
                        <p className="mt-1 text-sm text-base-content/70">
                          Verification email sent to{' '}
                          <span className="font-medium">{pendingEmailChange.newEmail}</span>
                        </p>
                        <p className="mt-1 text-xs text-base-content/50">
                          Expires {new Date(pendingEmailChange.expiresAt).toLocaleDateString()} at{' '}
                          {new Date(pendingEmailChange.expiresAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => cancelEmailChange.mutate()}
                      disabled={cancelEmailChange.isPending}
                      className="shrink-0"
                    >
                      {cancelEmailChange.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <X className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                </div>
              )}

              {/* Password Authentication */}
              <div className="border-t border-base-300 pt-4">
                <Label className="text-sm font-medium">Password Authentication</Label>
                <div className="mt-1">
                  {passwordStatus?.hasPassword ? (
                    <div className="flex items-center gap-3">
                      <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-success/10 rounded-lg">
                        <Key className="h-4 w-4 text-success" />
                        <span className="text-base-content text-sm">Password is set</span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowChangePasswordDialog(true)}
                      >
                        Change
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setShowRemovePasswordDialog(true)}
                        className="text-error hover:text-error"
                      >
                        Remove
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-base-200 rounded-lg">
                        <Key className="h-4 w-4 text-base-content/50" />
                        <span className="text-base-content/70 text-sm">Magic link only</span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setShowPasswordDialog(true)}
                      >
                        Set Password
                      </Button>
                    </div>
                  )}
                </div>
                <p className="text-base-content/50 mt-2 text-xs">
                  {passwordStatus?.hasPassword
                    ? 'You can sign in with email + password or use a magic link.'
                    : 'Add a password to sign in without waiting for email.'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Gift Preferences */}
          <Card
            id="gift-preferences"
            className="scroll-mt-24 border border-primary/30 bg-linear-to-br from-primary/5 via-base-100 to-base-100 shadow-sm"
          >
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-primary/10">
                  <Gift className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <CardTitle>Gift Preferences</CardTitle>
                  <CardDescription>Help others choose gifts you'll love</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <Textarea
                id="giftPreferences"
                value={giftPreferences}
                onChange={(e) => setGiftPreferences(e.target.value)}
                placeholder="Things I'd love, things to avoid, favorite colors, hobbies, sizes, allergies..."
                rows={5}
                className="focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/30"
              />
              <p className="text-base-content/50 mt-2 text-xs">
                💡 Tip: Include favorite colors, sizes, hobbies, dietary restrictions, or things to avoid. Visible to group members.
              </p>
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card id="shipping-address" className="scroll-mt-24">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
                  <MapPin className="h-5 w-5 text-base-content/70" />
                </div>
                <div>
                  <CardTitle>Shipping Address</CardTitle>
                  <CardDescription>Encrypted and only visible to group members</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label htmlFor="street" className="text-sm font-medium">Street</Label>
                <Input
                  id="street"
                  value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })}
                  placeholder="123 Main Street"
                  className="mt-1"
                  onEnterSubmit={saveAddressNow}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="city" className="text-sm font-medium">City</Label>
                  <Input
                    id="city"
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    placeholder="San Francisco"
                    className="mt-1"
                    onEnterSubmit={saveAddressNow}
                  />
                </div>
                <div>
                  <Label htmlFor="state" className="text-sm font-medium">State</Label>
                  <Input
                    id="state"
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    placeholder="CA"
                    className="mt-1"
                    onEnterSubmit={saveAddressNow}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="zipCode" className="text-sm font-medium">ZIP</Label>
                  <Input
                    id="zipCode"
                    value={address.zipCode}
                    onChange={(e) => setAddress({ ...address, zipCode: e.target.value })}
                    placeholder="94105"
                    className="mt-1"
                    onEnterSubmit={saveAddressNow}
                  />
                </div>
                <div>
                  <Label htmlFor="country" className="text-sm font-medium">Country</Label>
                  <Input
                    id="country"
                    value={address.country}
                    onChange={(e) => setAddress({ ...address, country: e.target.value })}
                    placeholder="United States"
                    className="mt-1"
                    onEnterSubmit={saveAddressNow}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="specialInstructions" className="text-sm font-medium">Special Instructions</Label>
                <Textarea
                  id="specialInstructions"
                  value={address.specialInstructions}
                  onChange={(e) => setAddress({ ...address, specialInstructions: e.target.value })}
                  placeholder="Gate code, building name, leave at door, etc."
                  rows={2}
                  className="mt-1"
                />
                <p className="text-base-content/50 mt-1 text-xs">
                  Optional delivery notes visible to gift givers when they view your wishlist
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card id="notifications" className="scroll-mt-24">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
                  <Bell className="h-5 w-5 text-base-content/70" />
                </div>
                <div>
                  <CardTitle>Notifications</CardTitle>
                  <CardDescription>Manage how you receive updates</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <NotificationSettings />
            </CardContent>
          </Card>

          {/* Group Dibs Settings */}
          <GroupDibsSettings />

          {/* Appearance */}
          <Card id="appearance" className="scroll-mt-24">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
                  <Palette className="h-5 w-5 text-base-content/70" />
                </div>
                <div>
                  <CardTitle>Appearance</CardTitle>
                  <CardDescription>Customize how the app looks</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <ThemeToggle value={themePreference} onChange={setThemePreference} />

              {/* Text Size / Zoom */}
              <div className="border-t border-base-300 pt-6">
                <div className="flex items-center gap-3 mb-4">
                  <Type className="h-5 w-5 text-base-content/70" />
                  <div>
                    <p className="text-sm font-medium">Text Size</p>
                    <p className="text-xs text-base-content/60">Adjust the interface text size for this session</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-base-content/50 w-10">{MIN_ZOOM}%</span>
                  <input
                    type="range"
                    min={MIN_ZOOM}
                    max={MAX_ZOOM}
                    step={10}
                    value={pendingZoom}
                    onChange={(e) => setPendingZoom(Number(e.target.value))}
                    onMouseUp={commitZoom}
                    onTouchEnd={commitZoom}
                    className="range range-primary range-sm flex-1"
                  />
                  <span className="text-xs text-base-content/50 w-10 text-right">{MAX_ZOOM}%</span>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-sm font-medium text-base-content">
                    {pendingZoom !== zoom ? `Preview: ${pendingZoom}%` : `Current: ${zoom}%`}
                  </span>
                  {zoom !== DEFAULT_ZOOM && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={resetZoom}
                      className="gap-1.5 text-base-content/60 hover:text-base-content"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reset to default
                    </Button>
                  )}
                </div>
                <p className="text-xs text-base-content/50 mt-2">
                  This setting is stored per browser session and will reset when you close the browser.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Landing Page */}
          <Card id="landing-page" className="scroll-mt-24">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
                  <Home className="h-5 w-5 text-base-content/70" />
                </div>
                <div>
                  <CardTitle>Landing Page</CardTitle>
                  <CardDescription>Choose where to land when you open the app</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid gap-3">
                  {/* Dashboard option */}
                  <label className="group flex items-center gap-3 rounded-xl border border-base-300 p-3 transition-[colors,shadow] hover:border-base-200 hover:shadow-sm focus-within:ring-2 focus-within:ring-primary/15 has-checked:border-primary has-checked:bg-primary/5 has-checked:shadow-sm">
                    <input
                      type="radio"
                      name="landingPage"
                      className="radio radio-primary radio-sm"
                      checked={homePagePreference?.type === 'dashboard' || !homePagePreference}
                      onChange={() => updateHomePagePreference.mutate({ type: 'dashboard' })}
                    />
                    <div>
                      <p className="text-sm font-medium">Dashboard</p>
                      <p className="text-xs text-base-content/60">Overview of wishlists, groups, and activity</p>
                    </div>
                  </label>

                  {/* My Wishlists option */}
                  <label className="group flex items-center gap-3 rounded-xl border border-base-300 p-3 transition-[colors,shadow] hover:border-base-200 hover:shadow-sm focus-within:ring-2 focus-within:ring-primary/15 has-checked:border-primary has-checked:bg-primary/5 has-checked:shadow-sm">
                    <input
                      type="radio"
                      name="landingPage"
                      className="radio radio-primary radio-sm"
                      checked={homePagePreference?.type === 'wishlists'}
                      onChange={() => updateHomePagePreference.mutate({ type: 'wishlists' })}
                    />
                    <div>
                      <p className="text-sm font-medium">My Wishlists</p>
                      <p className="text-xs text-base-content/60">Go directly to your wishlists</p>
                    </div>
                  </label>

                  {/* My Groups option */}
                  <div
                    className={`rounded-xl border p-3 transition-[colors,shadow] hover:border-base-200 hover:shadow-sm focus-within:ring-2 focus-within:ring-primary/15 ${
                      homePagePreference?.type === 'groups' || homePagePreference?.type === 'group'
                        ? 'border-primary/60 bg-primary/5 shadow-sm'
                        : 'border-base-300'
                    }`}
                  >
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="radio"
                        name="landingPage"
                        className="radio radio-primary radio-sm"
                        checked={homePagePreference?.type === 'groups' || homePagePreference?.type === 'group'}
                        onChange={() => updateHomePagePreference.mutate({ type: 'groups' })}
                      />
                      <div className="flex-1">
                        <p className="text-sm font-medium">My Groups</p>
                        <p className="text-xs text-base-content/60">See all your groups at a glance</p>
                      </div>
                    </label>

                    {/* Specific group dropdown - only show when My Groups is selected */}
                    {(homePagePreference?.type === 'groups' || homePagePreference?.type === 'group') && groups && groups.length > 0 && (
                      <div className="mt-3 rounded-lg border border-base-300 bg-base-100 p-3">
                        <label className="mb-1.5 block text-xs text-base-content/60">
                          Or go directly to a specific group:
                        </label>
                        <select
                          className="select select-bordered select-sm w-full"
                          value={homePagePreference?.type === 'group' ? homePagePreference.groupId : ''}
                          onChange={(e) => {
                            const groupId = e.target.value;
                            if (groupId) {
                              updateHomePagePreference.mutate({ type: 'group', groupId });
                            } else {
                              updateHomePagePreference.mutate({ type: 'groups' });
                            }
                          }}
                        >
                          <option value="">All groups (default)</option>
                          {groups.map((membership) => (
                            <option key={membership.group.id} value={membership.group.id}>
                              {membership.group.name}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Privacy & Data */}
          <Card id="privacy-data" className="scroll-mt-24">
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
                  <Shield className="h-5 w-5 text-base-content/70" />
                </div>
                <div>
                  <CardTitle>Privacy & Data</CardTitle>
                  <CardDescription>Manage your data and privacy settings</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-base-300 p-3 shadow-sm transition-[colors,shadow] hover:border-base-200 hover:shadow-md">
                <div className="flex items-center gap-3">
                  <Download className="h-5 w-5 text-base-content/70" />
                  <div>
                    <p className="font-medium text-sm">Download My Data</p>
                    <p className="text-xs text-base-content/60">Export all your personal data</p>
                  </div>
                </div>
                <Button variant="outline" size="sm" asChild>
                  <Link href="/api/user/export">Export</Link>
                </Button>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-base-300 p-3 shadow-sm transition-[colors,shadow] hover:border-base-200 hover:shadow-md">
                <div className="flex items-center gap-3">
                  <ExternalLink className="h-5 w-5 text-base-content/70" />
                  <div>
                    <p className="font-medium text-sm">Privacy Policy</p>
                    <p className="text-xs text-base-content/60">Learn how we handle your data</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/privacy">View</Link>
                </Button>
              </div>
              <div className="flex items-center justify-between rounded-lg border border-base-300 p-3 shadow-sm transition-[colors,shadow] hover:border-base-200 hover:shadow-md">
                <div className="flex items-center gap-3">
                  <ExternalLink className="h-5 w-5 text-base-content/70" />
                  <div>
                    <p className="font-medium text-sm">Terms of Service</p>
                    <p className="text-xs text-base-content/60">Review our terms and conditions</p>
                  </div>
                </div>
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/terms">View</Link>
                </Button>
              </div>

              {/* Account Deletion Section */}
              <div className="border-t border-base-300 pt-4 mt-4">
                <h4 className="text-sm font-medium text-error mb-3">Danger Zone</h4>

                {deletionStatus?.isScheduledForDeletion ? (
                  <div className="rounded-lg border border-warning/50 bg-warning/10 p-4">
                    <div className="flex items-start gap-3">
                      <AlertTriangle className="h-5 w-5 text-warning mt-0.5" />
                      <div className="flex-1">
                        <p className="font-medium text-base-content">
                          Account scheduled for deletion
                        </p>
                        <p className="text-sm text-base-content/70 mt-1">
                          Your account will be permanently deleted on{' '}
                          <span className="font-medium">
                            {deletionStatus.deletionScheduledFor
                              ? new Date(deletionStatus.deletionScheduledFor).toLocaleDateString()
                              : 'soon'}
                          </span>
                          {deletionStatus.daysRemaining !== undefined && (
                            <> ({deletionStatus.daysRemaining} days remaining)</>
                          )}
                        </p>
                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-3"
                          onClick={() => cancelAccountDeletion.mutate()}
                          disabled={cancelAccountDeletion.isPending}
                        >
                          {cancelAccountDeletion.isPending ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Cancelling...
                            </>
                          ) : (
                            'Cancel Deletion'
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between rounded-lg border border-error/30 p-3">
                    <div className="flex items-center gap-3">
                      <Trash2 className="h-5 w-5 text-error" />
                      <div>
                        <p className="font-medium text-sm">Delete Account</p>
                        <p className="text-xs text-base-content/60">
                          Permanently delete your account and all data
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => setShowDeleteAccountDialog(true)}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          </div>
        </div>

        {/* Floating save indicators */}
        <FloatingSaveIndicator
          status={profileSaveStatus.status}
          error={profileSaveStatus.error}
          label="Profile"
        />
        <FloatingSaveIndicator
          status={addressSaveStatus.status}
          error={addressSaveStatus.error}
          label="Address"
          className="bottom-20"
        />
      </PageContainer>

      {/* Upload Dialogs */}
      <AvatarUploadDialog
        open={showAvatarUpload}
        onOpenChange={(open) => {
          setShowAvatarUpload(open);
          if (!open) setRecropMode(false); // Reset recrop mode when dialog closes
        }}
        onUpload={handleAvatarUpload}
        type="avatar"
        title={recropMode ? 'Re-crop Avatar' : 'Upload Avatar'}
        existingImageUrl={recropMode ? user?.originalAvatarUrl : undefined}
      />

      {/* Remove Avatar Confirmation */}
      <Modal
        opened={showRemoveAvatarDialog}
        onClose={() => setShowRemoveAvatarDialog(false)}
        title="Remove Custom Avatar?"
      >
        <div className="space-y-4">
          <p className="text-sm text-base-content/60">
            You will revert to a generated avatar based on your selected style.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowRemoveAvatarDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleRemoveAvatar}>
              Remove
            </Button>
          </div>
        </div>
      </Modal>

      {/* Change Email Dialog */}
      <Modal
        opened={showEmailChangeDialog}
        onClose={() => {
          setShowEmailChangeDialog(false);
          setNewEmail('');
        }}
        title="Change Email Address"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (newEmail) {
              initiateEmailChange.mutate({ newEmail });
            }
          }}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="currentEmail" className="text-sm font-medium">
              Current Email
            </Label>
            <div className="mt-1 px-3 py-2 bg-base-200 rounded-lg text-base-content/70">
              {user?.email}
            </div>
          </div>
          <div>
            <Label htmlFor="newEmail" className="text-sm font-medium">
              New Email Address
            </Label>
            <Input
              id="newEmail"
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Enter new email address"
              className="mt-1"
              required
            />
          </div>
          <p className="text-sm text-base-content/60">
            We'll send a verification link to your new email address. Your email won't change until you click the link.
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowEmailChangeDialog(false);
                setNewEmail('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!newEmail || initiateEmailChange.isPending}
            >
              {initiateEmailChange.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Sending...
                </>
              ) : (
                'Send Verification'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Set Password Dialog */}
      <Modal
        opened={showPasswordDialog}
        onClose={() => {
          setShowPasswordDialog(false);
          setPasswordForm({ password: '', confirmPassword: '' });
          setShowPasswords({ current: false, new: false, confirm: false });
        }}
        title="Set Password"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPassword.mutate(passwordForm);
          }}
          className="space-y-4"
        >
          <p className="text-sm text-base-content/60">
            Add a password to your account for faster sign-in. You can still use magic links.
          </p>
          <div className="rounded-lg bg-base-200 p-3 text-xs text-base-content/70">
            <p className="font-medium text-base-content/80 mb-1">Password requirements:</p>
            <ul className="list-disc list-inside space-y-0.5">
              <li>At least 12 characters</li>
              <li>One uppercase letter</li>
              <li>One lowercase letter</li>
              <li>One number</li>
            </ul>
          </div>
          <div>
            <Label htmlFor="setPassword" className="text-sm font-medium">
              Password
            </Label>
            <div className="relative mt-1">
              <Input
                id="setPassword"
                type={showPasswords.new ? 'text' : 'password'}
                value={passwordForm.password}
                onChange={(e) => setPasswordForm({ ...passwordForm, password: e.target.value })}
                placeholder="Enter password"
                required
                minLength={12}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content"
                onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
              >
                {showPasswords.new ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <Label htmlFor="confirmSetPassword" className="text-sm font-medium">
              Confirm Password
            </Label>
            <div className="relative mt-1">
              <Input
                id="confirmSetPassword"
                type={showPasswords.confirm ? 'text' : 'password'}
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                placeholder="Confirm password"
                required
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content"
                onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
              >
                {showPasswords.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowPasswordDialog(false);
                setPasswordForm({ password: '', confirmPassword: '' });
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!passwordForm.password || !passwordForm.confirmPassword || setPassword.isPending}
            >
              {setPassword.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Setting...
                </>
              ) : (
                'Set Password'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Change Password Dialog */}
      <Modal
        opened={showChangePasswordDialog}
        onClose={() => {
          setShowChangePasswordDialog(false);
          setChangePasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
          setShowPasswords({ current: false, new: false, confirm: false });
        }}
        title="Change Password"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            changePassword.mutate(changePasswordForm);
          }}
          className="space-y-4"
        >
          <div>
            <Label htmlFor="currentPassword" className="text-sm font-medium">
              Current Password
            </Label>
            <div className="relative mt-1">
              <Input
                id="currentPassword"
                type={showPasswords.current ? 'text' : 'password'}
                value={changePasswordForm.currentPassword}
                onChange={(e) => setChangePasswordForm({ ...changePasswordForm, currentPassword: e.target.value })}
                placeholder="Enter current password"
                required
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content"
                onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
              >
                {showPasswords.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="rounded-lg bg-base-200 p-3 text-xs text-base-content/70">
            <p className="font-medium text-base-content/80 mb-1">Password requirements:</p>
            <ul className="list-disc list-inside space-y-0.5">
              <li>At least 12 characters</li>
              <li>One uppercase letter</li>
              <li>One lowercase letter</li>
              <li>One number</li>
            </ul>
          </div>
          <div>
            <Label htmlFor="newPassword" className="text-sm font-medium">
              New Password
            </Label>
            <div className="relative mt-1">
              <Input
                id="newPassword"
                type={showPasswords.new ? 'text' : 'password'}
                value={changePasswordForm.newPassword}
                onChange={(e) => setChangePasswordForm({ ...changePasswordForm, newPassword: e.target.value })}
                placeholder="Enter new password"
                required
                minLength={12}
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content"
                onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
              >
                {showPasswords.new ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <Label htmlFor="confirmNewPassword" className="text-sm font-medium">
              Confirm New Password
            </Label>
            <div className="relative mt-1">
              <Input
                id="confirmNewPassword"
                type={showPasswords.confirm ? 'text' : 'password'}
                value={changePasswordForm.confirmPassword}
                onChange={(e) => setChangePasswordForm({ ...changePasswordForm, confirmPassword: e.target.value })}
                placeholder="Confirm new password"
                required
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content"
                onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
              >
                {showPasswords.confirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowChangePasswordDialog(false);
                setChangePasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!changePasswordForm.currentPassword || !changePasswordForm.newPassword || !changePasswordForm.confirmPassword || changePassword.isPending}
            >
              {changePassword.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Changing...
                </>
              ) : (
                'Change Password'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Remove Password Dialog */}
      <Modal
        opened={showRemovePasswordDialog}
        onClose={() => {
          setShowRemovePasswordDialog(false);
          setRemovePasswordForm({ currentPassword: '' });
          setShowPasswords({ current: false, new: false, confirm: false });
        }}
        title="Remove Password"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            removePassword.mutate(removePasswordForm);
          }}
          className="space-y-4"
        >
          <div className="rounded-lg border border-warning/30 bg-warning/5 p-4 shadow-sm">
            <p className="text-sm text-warning/80">
              After removing your password, you will only be able to sign in using magic links sent to your email.
            </p>
          </div>
          <div>
            <Label htmlFor="removePassword" className="text-sm font-medium">
              Confirm with Current Password
            </Label>
            <div className="relative mt-1">
              <Input
                id="removePassword"
                type={showPasswords.current ? 'text' : 'password'}
                value={removePasswordForm.currentPassword}
                onChange={(e) => setRemovePasswordForm({ currentPassword: e.target.value })}
                placeholder="Enter current password"
                required
              />
              <button
                type="button"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content"
                onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
              >
                {showPasswords.current ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowRemovePasswordDialog(false);
                setRemovePasswordForm({ currentPassword: '' });
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={!removePasswordForm.currentPassword || removePassword.isPending}
            >
              {removePassword.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Removing...
                </>
              ) : (
                'Remove Password'
              )}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Delete Account Dialog */}
      <Modal
        opened={showDeleteAccountDialog}
        onClose={() => {
          setShowDeleteAccountDialog(false);
          setDeletePassword('');
          setShowDeletePassword(false);
        }}
        title="Delete Account"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            requestAccountDeletion.mutate({
              password: passwordStatus?.hasPassword ? deletePassword : undefined,
            });
          }}
          className="space-y-4"
        >
          <div className="rounded-lg border border-error/30 bg-error/5 p-4">
            <div className="flex gap-3">
              <AlertTriangle className="h-5 w-5 text-error shrink-0" />
              <div className="text-sm text-base-content/80">
                <p className="font-medium text-error">This action cannot be undone after the grace period.</p>
                <p className="mt-2">
                  Your account will be scheduled for permanent deletion. You will have{' '}
                  <strong>7 days</strong> to cancel this request before your data is permanently deleted.
                </p>
              </div>
            </div>
          </div>

          <div className="bg-base-200/50 rounded-lg p-4 text-sm">
            <p className="font-medium mb-2">What will be deleted:</p>
            <ul className="list-disc list-inside space-y-1 text-base-content/70">
              <li>Your profile and account information</li>
              <li>All your wishlists and items</li>
              <li>Your comments and reactions</li>
              <li>Your group memberships</li>
              <li>Your dibs and gift ideas</li>
            </ul>
          </div>

          <div className="bg-info/10 border border-info/30 rounded-lg p-4 text-sm">
            <p className="text-info">
              We recommend <Link href="/api/user/export" className="underline font-medium">exporting your data</Link> before deleting your account.
            </p>
          </div>

          {passwordStatus?.hasPassword && (
            <div>
              <Label htmlFor="deleteAccountPassword" className="text-sm font-medium">
                Confirm with Password
              </Label>
              <div className="relative mt-1">
                <Input
                  id="deleteAccountPassword"
                  type={showDeletePassword ? 'text' : 'password'}
                  value={deletePassword}
                  onChange={(e) => setDeletePassword(e.target.value)}
                  placeholder="Enter your password to confirm"
                  required
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-base-content/50 hover:text-base-content"
                  onClick={() => setShowDeletePassword(!showDeletePassword)}
                >
                  {showDeletePassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setShowDeleteAccountDialog(false);
                setDeletePassword('');
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="destructive"
              disabled={
                (passwordStatus?.hasPassword && !deletePassword) ||
                requestAccountDeletion.isPending
              }
            >
              {requestAccountDeletion.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete My Account'
              )}
            </Button>
          </div>
        </form>
      </Modal>
    </AppLayout>
  );
}
