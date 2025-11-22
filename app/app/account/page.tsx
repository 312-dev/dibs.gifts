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
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { useState, useEffect, useCallback } from 'react';
import { redirect } from 'next/navigation';
import { useAutoSave } from '@/lib/hooks/useAutoSave';
import { getAvatarUrl } from '@/lib/utils/avatar';
import { Upload, Trash2, Pencil, Crop, RefreshCw, Loader2, Mail, Clock, X } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

export default function AccountPage() {
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const utils = trpc.useUtils();
  const { data: user, isLoading } = trpc.user.me.useQuery();
  const updateProfile = trpc.user.updateProfile.useMutation();
  const updateAddress = trpc.user.updateShippingAddress.useMutation();
  const { data: shippingAddress } = trpc.user.getShippingAddress.useQuery();
  const uploadAvatar = trpc.user.uploadAvatar.useMutation();
  const removeCustomAvatar = trpc.user.removeCustomAvatar.useMutation();
  const regenerateAvatar = trpc.user.regenerateAvatar.useMutation();

  const [displayName, setDisplayName] = useState('');
  const [birthDate, setBirthDate] = useState<Date | undefined>(undefined);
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

  const [address, setAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
  });

  // Update local state when user data loads
  useEffect(() => {
    if (user && !hasLoadedProfile) {
      setDisplayName(user.displayName || '');
      // Convert birthDate to Date object
      if (user.birthDate) {
        const date = typeof user.birthDate === 'string'
          ? new Date(user.birthDate)
          : user.birthDate;
        setBirthDate(date);
      }
      setGiftPreferences(user.giftPreferences || '');
      setAvatarStyle(user.avatarStyle || 'thumbs');
      setThemePreference(user.themePreference || 'system');
      setShowAge(user.showAge || false);
      setHasLoadedProfile(true);
    }
  }, [user, hasLoadedProfile]);

  useEffect(() => {
    if (shippingAddress && !hasLoadedAddress) {
      setAddress(shippingAddress);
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
        birthDate: data.birthDate ? data.birthDate.toISOString().split('T')[0] : undefined,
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

  const profileSaveStatus = useAutoSave({
    data: profileData,
    onSave: saveProfile,
    delay: 1000,
    enabled: !isLoading && !!user && hasLoadedProfile,
  });

  // Auto-save address data
  const saveAddress = useCallback(
    async (data: typeof address) => {
      await updateAddress.mutateAsync(data);
    },
    [updateAddress]
  );

  const addressSaveStatus = useAutoSave({
    data: address,
    onSave: saveAddress,
    delay: 1000,
    enabled: !isLoading && !!user && hasLoadedAddress,
  });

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
        />

        <div className="space-y-6">
          {/* Identity Section */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle>Identity</CardTitle>
              <CardDescription>Customize how you appear to others</CardDescription>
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
                    value={birthDate ? birthDate.toISOString().split('T')[0] : ''}
                    onChange={(e) => {
                      const date = e.target.value ? new Date(e.target.value + 'T12:00:00') : undefined;
                      setBirthDate(date);
                    }}
                    className="input flex-1"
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
          <Card>
            <CardHeader className="pb-4">
              <CardTitle>Email & Security</CardTitle>
              <CardDescription>Manage your login email address</CardDescription>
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
                <div className="bg-warning/10 border border-warning/20 rounded-lg p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <Clock className="h-5 w-5 text-warning mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-base-content">
                          Pending email change
                        </p>
                        <p className="text-sm text-base-content/70 mt-1">
                          Verification email sent to{' '}
                          <span className="font-medium">{pendingEmailChange.newEmail}</span>
                        </p>
                        <p className="text-xs text-base-content/50 mt-1">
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
            </CardContent>
          </Card>

          {/* Gift Preferences */}
          <Card id="gift-preferences" className="border-2 border-primary/30 bg-linear-to-br from-primary/5 via-base-100 to-base-100">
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
                className="border-primary/20 focus:border-primary/40"
              />
              <p className="text-base-content/50 mt-2 text-xs">
                💡 Tip: Include favorite colors, sizes, hobbies, dietary restrictions, or things to avoid. Visible to group members.
              </p>
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card id="shipping-address">
            <CardHeader className="pb-4">
              <CardTitle>Shipping Address</CardTitle>
              <CardDescription>Encrypted and only visible to group members</CardDescription>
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
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Notifications */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle>Notifications</CardTitle>
              <CardDescription>Manage how you receive updates</CardDescription>
            </CardHeader>
            <CardContent>
              <NotificationSettings />
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader className="pb-4">
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Customize how the app looks</CardDescription>
            </CardHeader>
            <CardContent>
              <ThemeToggle value={themePreference} onChange={setThemePreference} />
            </CardContent>
          </Card>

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
    </AppLayout>
  );
}
