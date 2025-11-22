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
  Checkbox,
  Skeleton,
  Modal,
  Menu,
  Tooltip,
  DatePicker,
} from '@/shared/ui';
import { AvatarUploadDialog } from '@/shared/components/AvatarUploadDialog';
import { ThemeToggle } from '@/shared/components/ThemeToggle';
import { NotificationSettings } from '@/shared/components/NotificationSettings';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { useState, useEffect, useCallback } from 'react';
import { redirect, useRouter } from 'next/navigation';
import { useAutoSave } from '@/lib/hooks/useAutoSave';
import { getAvatarUrl } from '@/lib/utils/avatar';
import { Upload, Trash2, Pencil, Crop, RefreshCw, Loader2, Eye, Users, Globe } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

export default function AccountPage() {
  const router = useRouter();
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const utils = trpc.useUtils();
  const { data: user, isLoading } = trpc.user.me.useQuery();
  const { data: myGroups } = trpc.group.list.useQuery();
  const updateProfile = trpc.user.updateProfile.useMutation();
  const updateAddress = trpc.user.updateShippingAddress.useMutation();
  const { data: shippingAddress } = trpc.user.getShippingAddress.useQuery();
  const uploadAvatar = trpc.user.uploadAvatar.useMutation();
  const uploadBanner = trpc.user.uploadBanner.useMutation();
  const removeCustomAvatar = trpc.user.removeCustomAvatar.useMutation();
  const regenerateAvatar = trpc.user.regenerateAvatar.useMutation();

  const [displayName, setDisplayName] = useState('');
  const [birthDate, setBirthDate] = useState<Date | undefined>(undefined);
  const [profileColor, setProfileColor] = useState('#3b82f6');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [giftPreferences, setGiftPreferences] = useState('');
  const [avatarStyle, setAvatarStyle] = useState<'thumbs' | 'avataaars' | 'bottts' | 'lorelei'>(
    'thumbs'
  );
  const [isProfilePublic, setIsProfilePublic] = useState(false);
  const [themePreference, setThemePreference] = useState<'light' | 'dark' | 'system'>('system');
  const [showPublicWarning, setShowPublicWarning] = useState(false);
  const [showAvatarUpload, setShowAvatarUpload] = useState(false);
  const [showBannerUpload, setShowBannerUpload] = useState(false);
  const [showRemoveAvatarDialog, setShowRemoveAvatarDialog] = useState(false);
  const [recropMode, setRecropMode] = useState(false);
  const [isRegeneratingAvatar, setIsRegeneratingAvatar] = useState(false);
  const [lastRegenerateTime, setLastRegenerateTime] = useState<number>(0);
  const [hasLoadedProfile, setHasLoadedProfile] = useState(false);
  const [hasLoadedAddress, setHasLoadedAddress] = useState(false);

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
      setProfileColor(user.profileColor || '#3b82f6');
      setBannerImageUrl(user.bannerImageUrl || '');
      setGiftPreferences(user.giftPreferences || '');
      setAvatarStyle(user.avatarStyle || 'thumbs');
      setIsProfilePublic(user.isProfilePublic || false);
      setThemePreference(user.themePreference || 'system');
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
    profileColor,
    bannerImageUrl,
    giftPreferences,
    avatarStyle,
    isProfilePublic,
    themePreference,
  };

  const saveProfile = useCallback(
    async (data: typeof profileData) => {
      await updateProfile.mutateAsync({
        ...data,
        birthDate: data.birthDate ? data.birthDate.toISOString().split('T')[0] : undefined,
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

  // Handle banner upload
  const handleBannerUpload = useCallback(
    async (
      imageData: string,
      filename: string,
      cropArea: { x: number; y: number; width: number; height: number }
    ) => {
      await uploadBanner.mutateAsync({ imageData, filename, cropArea });
      await utils.user.me.invalidate();
    },
    [uploadBanner, utils]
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

  const handleProfileVisibilityChange = (checked: boolean) => {
    if (checked && !isProfilePublic) {
      setShowPublicWarning(true);
    } else {
      setIsProfilePublic(checked);
    }
  };

  const confirmPublicProfile = () => {
    setIsProfilePublic(true);
    setShowPublicWarning(false);
  };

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
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Identity</CardTitle>
                  <CardDescription>Customize how you appear to others</CardDescription>
                </div>
                <Menu withinPortal zIndex={300}>
                  <Menu.Target>
                    <Button variant="outline">
                      <Eye className="mr-2 h-4 w-4" />
                      View Profile
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Label>Preview As</Menu.Label>
                    <Menu.Divider />
                    <Menu.Item
                      onClick={() => {
                        const firstGroupId = myGroups?.[0]?.group.id;
                        const url = firstGroupId
                          ? `/profile/${user?.id}?mode=group&groupId=${firstGroupId}`
                          : `/profile/${user?.id}?mode=group`;
                        router.push(url);
                      }}
                      leftSection={<Users className="h-4 w-4" />}
                    >
                      View as Group Member
                    </Menu.Item>
                    {isProfilePublic ? (
                      <Menu.Item
                        onClick={() => router.push(`/profile/${user?.id}?mode=public`)}
                        disabled={!isProfilePublic}
                        leftSection={<Globe className="h-4 w-4" />}
                      >
                        View as Public
                      </Menu.Item>
                    ) : (
                      <Tooltip
                        label="Enable public profile first"
                        position="right"
                      >
                        <Menu.Item
                          onClick={() => router.push(`/profile/${user?.id}?mode=public`)}
                          disabled={!isProfilePublic}
                          leftSection={<Globe className="h-4 w-4" />}
                        >
                          View as Public
                        </Menu.Item>
                      </Tooltip>
                    )}
                  </Menu.Dropdown>
                </Menu>
              </div>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <Label htmlFor="displayName" className="text-base font-semibold">
                  Display Name
                </Label>
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your full name or display name"
                  className="mt-2"
                />
                <p className="text-helper text-base-content/60 mt-2 text-sm">
                  This is how you'll appear to other members in groups
                </p>
              </div>

              <div className="divider my-4" />

              <div>
                <Label htmlFor="birthDate" className="text-base font-semibold">
                  Birthday
                </Label>
                <DatePicker
                  value={birthDate || null}
                  onChange={(date) => setBirthDate(date || undefined)}
                  placeholder="Pick your birthday"
                  className="mt-2"
                />
                <p className="text-helper text-base-content/60 mt-2 text-sm">
                  Your birthday helps create your Birthday wishlist and lets groups celebrate with you. Your age won't be displayed.
                </p>
              </div>

              <div className="divider my-4" />

              <div>
                <Label htmlFor="profileColor" className="text-base font-semibold">
                  Profile Color
                </Label>
                <div className="flex items-center gap-3 mt-2">
                  <input
                    id="profileColor"
                    type="color"
                    value={profileColor}
                    onChange={(e) => setProfileColor(e.target.value)}
                    className="h-11 w-20 cursor-pointer rounded border border-base-300 transition-all hover:border-primary hover:shadow-md"
                    title="Click to pick a color"
                  />
                  <Input
                    value={profileColor}
                    onChange={(e) => setProfileColor(e.target.value)}
                    placeholder="#3b82f6"
                    className="flex-1 font-mono text-sm"
                  />
                </div>
                <p className="text-helper text-base-content/60 mt-2 text-sm">
                  This color is used for your profile theme and generated avatar
                </p>
              </div>

              <div className="divider my-4" />

              <div>
                <Label className="mb-4 block text-base font-semibold">Avatar</Label>
                <div className="flex items-start gap-6 rounded-lg border border-base-300 bg-base-200/30 p-4">
                  <div className="relative flex-shrink-0">
                    <Avatar
                      src={avatarUrl}
                      alt={displayName}
                      fallback={displayName?.[0] || '?'}
                      className="h-40 w-40 text-5xl"
                    />
                    {/* Floating Edit Icon Button */}
                    <Menu withinPortal zIndex={300}>
                      <Menu.Target>
                        <button
                          className="absolute bottom-0 right-0 rounded-full bg-primary p-3 text-primary-content shadow-lg transition-all hover:scale-110 hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
                          title="Edit avatar"
                        >
                          <Pencil className="h-5 w-5" />
                        </button>
                      </Menu.Target>
                      <Menu.Dropdown>
                        <Menu.Label>Avatar Options</Menu.Label>
                        <Menu.Divider />
                        <Menu.Item
                          onClick={() => {
                            setRecropMode(false);
                            setShowAvatarUpload(true);
                          }}
                        >
                          <Upload className="mr-2 h-4 w-4" />
                          {user?.customAvatarUrl ? 'Change Photo' : 'Upload Photo'}
                        </Menu.Item>
                        {user?.customAvatarUrl && user?.originalAvatarUrl && (
                          <>
                            <Menu.Item
                              onClick={() => {
                                setRecropMode(true);
                                setShowAvatarUpload(true);
                              }}
                            >
                              <Crop className="mr-2 h-4 w-4" />
                              Re-crop Photo
                            </Menu.Item>
                            <Menu.Divider />
                            <Menu.Item onClick={() => setShowRemoveAvatarDialog(true)} color="red">
                              <Trash2 className="mr-2 h-4 w-4" />
                              Remove Photo
                            </Menu.Item>
                          </>
                        )}
                      </Menu.Dropdown>
                    </Menu>
                  </div>
                  <div className="flex-1 space-y-4">
                    <div>
                      <p className="text-sm font-semibold">
                        {user?.customAvatarUrl
                          ? 'Custom Photo'
                          : `Generated Avatar (${avatarStyle} style)`}
                      </p>
                      <p className="text-helper text-base-content/60 text-sm mt-1">
                        {user?.customAvatarUrl
                          ? 'You can change or re-crop your uploaded photo'
                          : 'Your auto-generated avatar based on your style preference'}
                      </p>
                    </div>
                    {!user?.customAvatarUrl && (
                      <div className="space-y-2 pt-2 border-t border-base-300">
                        <Label htmlFor="avatarStyle" className="text-sm font-medium">
                          Avatar Style
                        </Label>
                        <div className="flex items-center gap-2">
                          <select
                            id="avatarStyle"
                            value={avatarStyle}
                            onChange={(e) => {
                              const value = e.target.value as typeof avatarStyle;
                              setAvatarStyle(value);
                              setIsRegeneratingAvatar(true);
                            }}
                            disabled={isRegeneratingAvatar}
                            className="select select-bordered h-10 max-w-xs flex-1"
                          >
                            <option value="thumbs">Thumbs (Geometric)</option>
                            <option value="avataaars">Avataaars (Cartoon)</option>
                            <option value="bottts">Bottts (Robots)</option>
                            <option value="lorelei">Lorelei (Illustrated)</option>
                          </select>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={handleRegenerateAvatar}
                            disabled={isRegeneratingAvatar}
                            className="flex-shrink-0 gap-2"
                            title="Generate a new random avatar with this style"
                          >
                            {isRegeneratingAvatar ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <RefreshCw className="h-4 w-4" />
                            )}
                            {isRegeneratingAvatar ? 'Generating...' : 'Regenerate'}
                          </Button>
                        </div>
                        {isRegeneratingAvatar && (
                          <p className="text-helper text-base-content/60 text-sm flex items-center gap-2">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Generating new avatar...
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="divider my-4" />

              <div className="space-y-3">
                <Label className="text-base font-semibold">Banner Image</Label>
                {bannerImageUrl && (
                  <div className="relative h-32 w-full overflow-hidden rounded-lg border border-base-300">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={bannerImageUrl}
                      alt="Banner preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowBannerUpload(true)}
                    className="gap-2"
                  >
                    <Upload className="h-4 w-4" />
                    {bannerImageUrl ? 'Change Banner' : 'Upload Banner'}
                  </Button>
                  {bannerImageUrl && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setBannerImageUrl('')}
                      className="text-error hover:text-error gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-helper text-base-content/60 text-sm">
                  {bannerImageUrl
                    ? 'This banner image appears at the top of your profile'
                    : 'Add a banner image to personalize your profile (optional)'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Gift Preferences */}
          <Card>
            <CardHeader>
              <CardTitle>Gift Preferences</CardTitle>
              <CardDescription>Help others choose gifts you'll love</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="giftPreferences" className="text-base font-semibold">
                  Gift Preferences
                </Label>
                <Textarea
                  id="giftPreferences"
                  value={giftPreferences}
                  onChange={(e) => setGiftPreferences(e.target.value)}
                  placeholder="E.g., Things I'd love, things to avoid, favorite colors, hobbies, sizes, allergies..."
                  rows={5}
                  className="mt-2"
                />
                <p className="text-base-content/60 mt-2 text-sm">
                  Share your tastes, preferences, and any helpful information for gift-givers. This is visible to group members.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card>
            <CardHeader>
              <CardTitle>Shipping Address</CardTitle>
              <CardDescription>
                Your address is encrypted and only shared with group members
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="street" className="text-sm font-semibold">
                  Street Address
                </Label>
                <Input
                  id="street"
                  value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })}
                  placeholder="123 Main Street"
                  className="mt-1"
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="city" className="text-sm font-semibold">
                    City
                  </Label>
                  <Input
                    id="city"
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    placeholder="San Francisco"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="state" className="text-sm font-semibold">
                    State / Province
                  </Label>
                  <Input
                    id="state"
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    placeholder="CA"
                    className="mt-1"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="zipCode" className="text-sm font-semibold">
                    ZIP / Postal Code
                  </Label>
                  <Input
                    id="zipCode"
                    value={address.zipCode}
                    onChange={(e) => setAddress({ ...address, zipCode: e.target.value })}
                    placeholder="94105"
                    className="mt-1"
                  />
                </div>
                <div>
                  <Label htmlFor="country" className="text-sm font-semibold">
                    Country
                  </Label>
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
            <CardHeader>
              <CardTitle>Notifications</CardTitle>
              <CardDescription>
                Manage how you receive notifications about activity in your groups
              </CardDescription>
            </CardHeader>
            <CardContent>
              <NotificationSettings />
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Customize how the app looks for you</CardDescription>
            </CardHeader>
            <CardContent>
              <ThemeToggle value={themePreference} onChange={setThemePreference} />
            </CardContent>
          </Card>

          {/* Profile Visibility */}
          <Card>
            <CardHeader>
              <CardTitle>Privacy & Visibility</CardTitle>
              <CardDescription>Control who can view your profile</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="hover:bg-base-200/50 flex items-center justify-between rounded-lg border border-base-300 p-4 transition-colors">
                <div className="flex-1">
                  <Label className="text-base font-semibold">Make Profile Public</Label>
                  <p className="text-base-content/60 text-sm mt-1">
                    Allow anyone with the link to view your profile and wishlist
                  </p>
                </div>
                <Checkbox
                  checked={isProfilePublic}
                  onCheckedChange={handleProfileVisibilityChange}
                  className="ml-4"
                />
              </div>
              {showPublicWarning && (
                <div className="border-warning bg-warning/10 animate-scale-in rounded-lg border-2 p-4">
                  <p className="mb-3 flex items-center gap-2 font-semibold text-warning">
                    <span className="text-lg">⚠️</span> Public Profile Warning
                  </p>
                  <p className="mb-4 text-sm">
                    Making your profile public will also share your birthday and wishlist with anyone who has the link.
                    Your shipping address remains private.
                  </p>
                  <div className="flex gap-2">
                    <Button onClick={confirmPublicProfile} size="sm" className="btn-sm">
                      I Understand, Make Public
                    </Button>
                    <Button onClick={() => setShowPublicWarning(false)} variant="outline" size="sm">
                      Cancel
                    </Button>
                  </div>
                </div>
              )}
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
      <AvatarUploadDialog
        open={showBannerUpload}
        onOpenChange={setShowBannerUpload}
        onUpload={handleBannerUpload}
        type="banner"
        title="Upload Banner"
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
    </AppLayout>
  );
}
