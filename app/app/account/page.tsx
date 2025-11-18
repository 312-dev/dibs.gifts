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
  Stack,
  Group,
  Text,
  Select,
  Menu,
  Tooltip,
} from '@/shared/ui';
import { AvatarUploadDialog } from '@/shared/components/AvatarUploadDialog';
import { ThemeToggle } from '@/shared/components/ThemeToggle';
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
  const [birthDate, setBirthDate] = useState<string>(''); // Changed to string for HTML5 date input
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

  const [address, setAddress] = useState({
    street: '',
    city: '',
    state: '',
    zipCode: '',
    country: '',
  });

  // Update local state when user data loads
  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      // Convert birthDate to YYYY-MM-DD format for HTML5 date input
      if (user.birthDate) {
        const date = typeof user.birthDate === 'string'
          ? new Date(user.birthDate)
          : user.birthDate;
        setBirthDate(date.toISOString().split('T')[0]);
      }
      setProfileColor(user.profileColor || '#3b82f6');
      setBannerImageUrl(user.bannerImageUrl || '');
      setGiftPreferences(user.giftPreferences || '');
      setAvatarStyle(user.avatarStyle || 'thumbs');
      setIsProfilePublic(user.isProfilePublic || false);
      setThemePreference(user.themePreference || 'system');
    }
  }, [user]);

  useEffect(() => {
    if (shippingAddress) {
      setAddress(shippingAddress);
    }
  }, [shippingAddress]);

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
      // birthDate is already in YYYY-MM-DD format from HTML5 date input
      await updateProfile.mutateAsync(data);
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
      notifications.show({
        title: 'Error',
        message: `Please wait ${remainingSeconds} more second${remainingSeconds > 1 ? 's' : ''} before regenerating again.`,
      });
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
    enabled: !isLoading && !!user,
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
    enabled: !isLoading && !!user,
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
                      <Eye />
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
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                />
              </div>

              <div>
                <Label htmlFor="birthDate">Birthday</Label>
                <input
                  id="birthDate"
                  type="date"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className="input h-10 w-full"
                />
                <p className="text-muted-foreground mt-2 text-xs">
                  Your birthday is used to create your Birthday wishlist and celebrate with groups
                </p>
              </div>

              <div>
                <Label htmlFor="profileColor">Profile Color</Label>
                <div className="flex items-center gap-2">
                  <input
                    id="profileColor"
                    type="color"
                    value={profileColor}
                    onChange={(e) => setProfileColor(e.target.value)}
                    className="h-10 w-20 cursor-pointer rounded border transition-transform hover:scale-110"
                  />
                  <Input
                    value={profileColor}
                    onChange={(e) => setProfileColor(e.target.value)}
                    className="flex-1"
                  />
                </div>
              </div>

              <div>
                <Label className="mb-3 block text-base font-medium">Avatar</Label>
                <div className="bg-muted/20 flex items-start gap-6 rounded-lg border p-4">
                  <div className="group relative flex-shrink-0">
                    <Avatar
                      src={avatarUrl}
                      alt={displayName}
                      fallback={displayName?.[0] || '?'}
                      className="h-24 w-24 ring-primary/20 ring-4 text-3xl"
                    />
                    {/* Floating Edit Icon */}
                    <Menu withinPortal zIndex={300}>
                      <Menu.Target>
                        <button className="bg-primary text-primary-foreground hover:bg-primary/90 focus:ring-primary absolute -right-2 -bottom-2 rounded-full p-2 shadow-lg transition-colors transition-transform hover:scale-110 focus:ring-2 focus:ring-offset-2 focus:outline-none">
                          <Pencil className="h-4 w-4" />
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
                  <div className="flex-1 space-y-3">
                    <div className="space-y-1">
                      <p className="text-sm font-medium">
                        {user?.customAvatarUrl
                          ? 'Custom uploaded photo'
                          : `Generated avatar (${avatarStyle} style)`}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {user?.customAvatarUrl
                          ? 'Your profile uses a custom photo you uploaded. Click the edit button to change or re-crop it.'
                          : 'Your profile uses an auto-generated avatar based on your style preference'}
                      </p>
                    </div>
                    {!user?.customAvatarUrl && (
                      <div className="space-y-2">
                        <Label htmlFor="avatarStyle" className="text-sm">
                          Avatar Style
                        </Label>
                        <div className="flex items-center gap-2">
                          <Select
                            id="avatarStyle"
                            value={avatarStyle}
                            onChange={(value) => {
                              if (value) {
                                setAvatarStyle(value as typeof avatarStyle);
                                setIsRegeneratingAvatar(true);
                              }
                            }}
                            disabled={isRegeneratingAvatar}
                            className="max-w-xs flex-1"
                            data={[
                              { value: 'thumbs', label: 'Thumbs (Geometric)' },
                              { value: 'avataaars', label: 'Avataaars (Cartoon)' },
                              { value: 'bottts', label: 'Bottts (Robots)' },
                              { value: 'lorelei', label: 'Lorelei (Illustrated)' },
                            ]}
                          />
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
                          <p className="text-muted-foreground flex items-center gap-2 text-xs">
                            <Loader2 className="h-3 w-3 animate-spin" />
                            Generating new avatar...
                          </p>
                        )}
                        {!isRegeneratingAvatar && (
                          <p className="text-muted-foreground text-xs">
                            Choose a style for your auto-generated avatar
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Label className="text-base font-medium">Banner Image</Label>
                {bannerImageUrl && (
                  <div className="relative h-32 w-full overflow-hidden rounded-lg border-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={bannerImageUrl}
                      alt="Banner preview"
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2">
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
                      className="text-destructive hover:text-destructive gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  )}
                </div>
                <p className="text-muted-foreground text-xs">
                  {bannerImageUrl
                    ? 'Custom banner image is displayed on your profile'
                    : 'No banner set (profile will use a solid color)'}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Gift Preferences */}
          <Card>
            <CardHeader>
              <CardTitle>Gift Preferences</CardTitle>
              <CardDescription>Help others choose the perfect gifts for you</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="giftPreferences">About My Gift Preferences</Label>
                <Textarea
                  id="giftPreferences"
                  value={giftPreferences}
                  onChange={(e) => setGiftPreferences(e.target.value)}
                  placeholder="E.g., Things I'd love, things to avoid, favorite colors, hobbies, etc."
                  rows={6}
                />
                <p className="text-muted-foreground mt-2 text-sm">
                  This information helps gift-givers understand your tastes and preferences.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Shipping Address */}
          <Card>
            <CardHeader>
              <CardTitle>Shipping Address</CardTitle>
              <CardDescription>
                This address is encrypted and only visible to group members
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="street">Street Address</Label>
                <Input
                  id="street"
                  value={address.street}
                  onChange={(e) => setAddress({ ...address, street: e.target.value })}
                  placeholder="123 Main St"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={address.city}
                    onChange={(e) => setAddress({ ...address, city: e.target.value })}
                    placeholder="City"
                  />
                </div>
                <div>
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={address.state}
                    onChange={(e) => setAddress({ ...address, state: e.target.value })}
                    placeholder="State"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="zipCode">ZIP Code</Label>
                  <Input
                    id="zipCode"
                    value={address.zipCode}
                    onChange={(e) => setAddress({ ...address, zipCode: e.target.value })}
                    placeholder="12345"
                  />
                </div>
                <div>
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    value={address.country}
                    onChange={(e) => setAddress({ ...address, country: e.target.value })}
                    placeholder="USA"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Appearance */}
          <Card>
            <CardHeader>
              <CardTitle>Appearance</CardTitle>
              <CardDescription>Customize how the app looks to you</CardDescription>
            </CardHeader>
            <CardContent>
              <ThemeToggle value={themePreference} onChange={setThemePreference} />
            </CardContent>
          </Card>

          {/* Profile Visibility */}
          <Card>
            <CardHeader>
              <CardTitle>Profile Visibility</CardTitle>
              <CardDescription>Control who can see your profile</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="hover:bg-accent/50 flex items-center justify-between rounded-lg border p-4 transition-colors">
                <div>
                  <Label className="text-base font-medium">Public Profile</Label>
                  <p className="text-muted-foreground text-sm">
                    Make your profile and birthday list visible to anyone with the link
                  </p>
                </div>
                <Checkbox
                  checked={isProfilePublic}
                  onCheckedChange={handleProfileVisibilityChange}
                />
              </div>
              {showPublicWarning && (
                <div className="border-warning bg-warning/10 animate-scale-in rounded-lg border-2 p-4">
                  <p className="mb-2 flex items-center gap-2 font-medium">
                    <span className="text-lg">⚠️</span> Warning
                  </p>
                  <p className="mb-4 text-sm">
                    Making your profile public will also make your Birthday List public. Anyone with
                    the link will be able to view it.
                  </p>
                  <div className="flex gap-2">
                    <Button onClick={confirmPublicProfile} size="sm">
                      I understand, make public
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
        <Stack>
          <Text size="sm" c="dimmed">
            You will revert to a generated avatar based on your selected style.
          </Text>
          <Group justify="flex-end" mt="md">
            <Button variant="outline" onClick={() => setShowRemoveAvatarDialog(false)}>
              Cancel
            </Button>
            <Button color="red" onClick={handleRemoveAvatar}>
              Remove
            </Button>
          </Group>
        </Stack>
      </Modal>
    </AppLayout>
  );
}
