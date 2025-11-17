'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { BannerDisplay } from '@/shared/components/BannerDisplay';
import { BannerRepositionOverlay } from '@/shared/components/BannerRepositionOverlay';
import {
  Avatar,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Badge,
  Label,
  Empty,
  Skeleton,
  Select,
} from '@/shared/ui';
import { Modal, Tooltip } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { useParams, useSearchParams, useRouter } from 'next/navigation';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { useMemo, useState, useCallback } from 'react';
import { useTheme } from 'next-themes';
import { notifications } from '@mantine/notifications';
import { getAvatarUrl } from '@/lib/utils/avatar';
import {
  getThemeAwareProfileColor,
  getThemeAwareBorderColor,
  getThemeAwareGradient,
} from '@/lib/utils/colors';
import {
  Cake,
  Lock,
  Gift,
  ListChecks,
  Activity,
  Package,
  Calendar,
  Clock,
  Users,
  MapPin,
  Info,
} from 'lucide-react';
import { formatRelativeTime, formatDaysUntil } from '@/shared/lib/date-utils';

function calculateAge(birthDate: Date): number {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
    age--;
  }
  return age;
}

export default function ProfilePage() {
  const router = useRouter();
  const params = useParams();
  const searchParams = useSearchParams();
  const groupIdParam = searchParams.get('groupId');
  const { resolvedTheme } = useTheme();
  const [avatarModalOpened, { open: openAvatarModal, close: closeAvatarModal }] =
    useDisclosure(false);
  const [isRepositioning, setIsRepositioning] = useState(false);

  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const userId = params.id as string;

  // Fetch current user's groups
  const { data: myGroups } = trpc.group.list.useQuery();
  const { data: currentUser } = trpc.user.me.useQuery();

  // Determine if viewing own profile
  const isOwnProfile = currentUser?.id === userId;

  // Get available groups for the dropdown
  const availableGroups = useMemo(() => {
    if (!myGroups) return [];
    // For now, show all user's groups - in a real app, you'd filter by actual shared membership
    return myGroups.map((m) => m.group);
  }, [myGroups]);

  // Current selected group ID (null = public view)
  const selectedGroupId = groupIdParam || null;

  const {
    data: profile,
    isLoading,
    error,
  } = trpc.user.getById.useQuery({
    id: userId,
    groupId: selectedGroupId || undefined,
  });

  // Handle group selection change
  const handleGroupChange = (value: string | null) => {
    if (!value) return;
    if (value === 'public') {
      router.push(`/profile/${userId}`);
    } else {
      router.push(`/profile/${userId}?groupId=${value}`);
    }
  };

  // tRPC utilities for invalidating queries
  const utils = trpc.useUtils();

  // Banner reposition mutation
  const repositionBanner = trpc.user.repositionBanner.useMutation({
    onSuccess: async () => {
      await utils.user.getById.invalidate();
      notifications.show({
        title: 'Success',
        message: 'Banner position updated',
        color: 'green',
      });
      setIsRepositioning(false);
    },
    onError: (error) => {
      notifications.show({
        title: 'Error',
        message: error.message || 'Failed to update banner position',
        color: 'red',
      });
    },
  });

  // Handle banner reposition
  const handleRepositionBanner = useCallback(
    async (newPosition: number) => {
      await repositionBanner.mutateAsync({ y: newPosition });
    },
    [repositionBanner]
  );

  // Fetch wishlists for the profile user
  const { data: wishlists } = trpc.wishlist.listByUser.useQuery(
    { userId },
    { enabled: !!profile } // Only fetch if profile loaded
  );

  // Compute derived values (must be before early returns)
  const avatarUrl = profile ? getAvatarUrl(profile) : '';
  const profileColor = profile?.profileColor || '#8b5cf6';
  const age = profile ? calculateAge(profile.birthDate) : 0;
  const birthDateFormatted = profile
    ? new Date(profile.birthDate).toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
      })
    : '';
  const viewMode = profile?.viewMode || 'public';

  // Theme-aware colors (only compute after theme is loaded)
  const isDarkMode = resolvedTheme === 'dark';
  const themeAwareColor = getThemeAwareProfileColor(profileColor, isDarkMode);
  const themeAwareBorderColor = getThemeAwareBorderColor(profileColor, isDarkMode);
  const themeAwareGradient = getThemeAwareGradient(profileColor, isDarkMode);

  // Early returns AFTER all hooks
  if (!session?.user) return null;

  if (isLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-4xl">
          {/* Banner skeleton */}
          <div className="relative mb-6">
            <Skeleton className="h-48 w-full rounded-lg" />
            <div className="absolute -bottom-12 left-8">
              <Skeleton className="border-background h-24 w-24 rounded-full border-4" />
            </div>
          </div>
          {/* Header skeleton */}
          <div className="mt-16 mb-6">
            <div className="flex items-start justify-between">
              <div>
                <Skeleton className="mb-2 h-8 w-[200px]" />
                <Skeleton className="h-5 w-[150px]" />
              </div>
              <Skeleton className="h-10 w-[140px]" />
            </div>
          </div>
          {/* Stats cards skeleton */}
          <div className="mb-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="pt-6">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1">
                      <Skeleton className="mb-2 h-4 w-[80px]" />
                      <Skeleton className="h-6 w-[60px]" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          {/* Wishlists skeleton */}
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-[150px]" />
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[...Array(2)].map((_, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg border p-4">
                    <div className="flex-1">
                      <Skeleton className="mb-2 h-5 w-[180px]" />
                      <Skeleton className="h-4 w-[120px]" />
                    </div>
                    <Skeleton className="h-10 w-[100px]" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  if (error || !profile) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto mt-12 max-w-4xl">
          <Card>
            <CardContent className="pt-6 text-center">
              <div className="mb-4 flex justify-center">
                <Lock className="text-muted-foreground h-12 w-12" />
              </div>
              <h2 className="mb-2 text-xl font-semibold">Profile Not Available</h2>
              <p className="text-muted-foreground">
                {viewMode === 'public'
                  ? 'This profile is private or does not exist.'
                  : 'You do not have permission to view this profile in group context.'}
              </p>
            </CardContent>
          </Card>
        </div>
      </AppLayout>
    );
  }

  return (
    <AppLayout user={session.user}>
      <div className="-mt-8 w-full">
        {/* Group Preview Dropdown - Top of Page */}
        {availableGroups.length > 0 && (
          <div className="bg-muted/30 border-b">
            <div className="mx-auto max-w-7xl px-4 py-3 sm:px-6 lg:px-8">
              <div className="flex flex-col items-center gap-2">
                <div className="flex items-center gap-2">
                  <Label htmlFor="group-preview" className="text-sm font-medium whitespace-nowrap">
                    {isOwnProfile ? 'Preview as:' : 'View as:'}
                  </Label>
                  <Select
                    id="group-preview"
                    value={selectedGroupId || 'public'}
                    onChange={handleGroupChange}
                    className="pr-10"
                    data={[
                      {
                        value: 'public',
                        label: isOwnProfile ? 'Public (anyone can see)' : 'Public View',
                        disabled: !profile.isProfilePublic,
                      },
                      ...availableGroups.map((group) => ({
                        value: group.id,
                        label: `${group.name} ${isOwnProfile ? 'member' : ''}`,
                      })),
                    ]}
                  />
                  {!profile.isProfilePublic && (
                    <Tooltip label="Enable public profile in account settings first">
                      <button
                        type="button"
                        className="text-muted-foreground inline-flex cursor-help"
                        aria-label="Public view disabled information"
                      >
                        <Info className="h-4 w-4" />
                      </button>
                    </Tooltip>
                  )}
                </div>
                {isOwnProfile && viewMode === 'group' && (
                  <p className="text-muted-foreground text-center text-xs">
                    This is how your profile appears to members of this group
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Hero Banner Section */}
        <div className="relative w-full">
          {/* Banner Container with max width */}
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="group relative">
              <BannerDisplay
                bannerUrl={profile.bannerImageUrl}
                bannerPosition={profile.bannerPosition}
                fallbackGradient={{
                  start: themeAwareGradient.start,
                  end: themeAwareGradient.end,
                }}
                canEdit={isOwnProfile && !!profile.bannerImageUrl}
                onEditClick={() => setIsRepositioning(true)}
                height="md"
              />
              {/* View Mode Badge - Top Right */}
              {availableGroups.length > 0 && (
                <div className="absolute top-4 right-4">
                  <Badge
                    variant={viewMode === 'group' ? 'default' : 'secondary'}
                    className="px-4 py-2 text-base shadow-lg"
                  >
                    Preview: {viewMode === 'group' ? 'Group View' : 'Public View'}
                  </Badge>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Banner Reposition Overlay */}
        {isOwnProfile && profile.bannerImageOriginalUrl && (
          <BannerRepositionOverlay
            open={isRepositioning}
            bannerUrl={profile.bannerImageOriginalUrl}
            currentPosition={profile.bannerPosition?.y ?? 50}
            onSave={handleRepositionBanner}
            onCancel={() => setIsRepositioning(false)}
          />
        )}

        {/* Two Column Layout Container */}
        <div className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 pb-8 lg:flex-row">
            {/* Left Sidebar */}
            <div className="-mt-20 flex-shrink-0 space-y-6 md:-mt-24 lg:w-80">
              {/* Avatar - Outside card to properly overlap */}
              <div className="mb-6 flex justify-center">
                <button
                  onClick={openAvatarModal}
                  className="group cursor-pointer"
                  aria-label="View profile picture"
                >
                  <div
                    className="ring-background h-40 w-40 rounded-full border-4 border-solid shadow-xl ring-4 transition-transform group-hover:scale-105"
                    style={{
                      borderColor: themeAwareBorderColor,
                    }}
                  >
                    <Avatar
                      src={avatarUrl}
                      alt={profile.displayName}
                      size="xl"
                      fallback={profile.displayName[0]}
                      className="h-full w-full"
                    />
                  </div>
                </button>

                <Modal
                  opened={avatarModalOpened}
                  onClose={closeAvatarModal}
                  size="lg"
                  centered
                  title={<span className="sr-only">{profile.displayName}</span>}
                  classNames={{
                    content: 'backdrop-blur-md bg-background/95 border-none',
                  }}
                >
                  <div className="flex flex-col items-center gap-4 py-6">
                    <h2
                      className="text-xl font-semibold"
                      style={{ color: themeAwareColor }}
                      aria-hidden="true"
                    >
                      {profile.displayName}
                    </h2>
                    <div className="relative">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={avatarUrl}
                        alt={`Profile picture for ${profile.displayName}`}
                        className="ring-background/10 h-80 w-80 rounded-full object-cover shadow-2xl ring-8 sm:h-96 sm:w-96"
                        style={{
                          borderColor: themeAwareBorderColor,
                          borderWidth: '6px',
                          borderStyle: 'solid',
                        }}
                      />
                    </div>
                  </div>
                </Modal>
              </div>

              {/* Profile Info Card */}
              <Card>
                <CardHeader className="text-center">
                  <CardTitle className="text-2xl md:text-3xl" style={{ color: themeAwareColor }}>
                    {profile.displayName}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Birthday Info */}
                  <div className="flex items-center gap-3 text-sm">
                    <Cake className="text-muted-foreground h-5 w-5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">{age} years old</p>
                      <p className="text-muted-foreground text-xs">Born {birthDateFormatted}</p>
                    </div>
                  </div>

                  {/* Shipping Address - Only visible in group view */}
                  {viewMode === 'group' &&
                    'decryptedShippingAddress' in profile &&
                    profile.decryptedShippingAddress && (
                      <div className="flex items-start gap-3 border-t pt-4 text-sm">
                        <MapPin className="text-muted-foreground mt-0.5 h-5 w-5 flex-shrink-0" />
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="flex-1 font-medium">
                              {profile.decryptedShippingAddress.street}
                            </p>
                            <Tooltip label="This address is encrypted and only visible to members of this group">
                              <button
                                type="button"
                                className="inline-flex cursor-help"
                                aria-label="Address encryption information"
                              >
                                <Lock className="text-muted-foreground h-3.5 w-3.5 flex-shrink-0" />
                              </button>
                            </Tooltip>
                          </div>
                          <p className="text-muted-foreground">
                            {profile.decryptedShippingAddress.city},{' '}
                            {profile.decryptedShippingAddress.state}{' '}
                            {profile.decryptedShippingAddress.zipCode}
                          </p>
                          <p className="text-muted-foreground">
                            {profile.decryptedShippingAddress.country}
                          </p>
                        </div>
                      </div>
                    )}

                  {/* Profile Visibility Info */}
                  {(viewMode === 'public' || viewMode === 'group') && !isOwnProfile && (
                    <div className="border-t pt-4">
                      <p className="text-muted-foreground text-xs italic">
                        {viewMode === 'public'
                          ? 'This is a public profile. Some information may be limited.'
                          : "You're viewing this profile as a group member."}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Right Main Content Area */}
            <div className="mt-6 flex-1 space-y-6 lg:mt-0 lg:pl-4">
              {/* Gift Preferences Card - Highlighted */}
              <Card className="border-2" style={{ borderColor: themeAwareColor + '40' }}>
                <CardHeader className="pb-3">
                  <CardTitle
                    className="flex items-center gap-2 text-lg"
                    style={{ color: themeAwareColor }}
                  >
                    <Gift className="h-5 w-5" />
                    Gift Preferences
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {profile.giftPreferences ? (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {profile.giftPreferences}
                    </p>
                  ) : (
                    <p className="text-muted-foreground text-sm italic">
                      No preferences specified yet.
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Wishlists Section */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2" style={{ color: themeAwareColor }}>
                    <ListChecks className="h-5 w-5" />
                    Wishlists
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {wishlists && wishlists.length > 0 ? (
                    <div className="space-y-3">
                      {wishlists.map((wishlist) => {
                        const eventWithGroup = wishlist.event as
                          | { id: string; name: string; group?: { id: string; name: string } }
                          | undefined;
                        const displayName = wishlist.event
                          ? `${wishlist.owner.displayName || wishlist.owner.email}'s List`
                          : wishlist.name;

                        const wishlistWithCount = wishlist as typeof wishlist & {
                          itemCount: number;
                        };
                        const eventStartDate = wishlist.event
                          ? (wishlist.event as { startDate: Date }).startDate
                          : null;

                        return (
                          <button
                            key={wishlist.id}
                            onClick={() => router.push(`/wishlists/${wishlist.id}`)}
                            className="hover:bg-accent/50 w-full cursor-pointer rounded-lg border p-4 text-left transition-colors"
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div className="min-w-0 flex-1">
                                <h3
                                  className="truncate font-semibold"
                                  style={{ color: themeAwareColor }}
                                >
                                  {displayName}
                                </h3>

                                {/* Metadata row with icons and labels */}
                                <div className="text-muted-foreground mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs">
                                  <span className="flex items-center gap-1.5">
                                    <Package className="h-3.5 w-3.5" />
                                    <span className="font-medium">
                                      {wishlistWithCount.itemCount || 0}
                                    </span>
                                    <span>items</span>
                                  </span>
                                  <span className="text-muted-foreground/30">•</span>
                                  <span className="flex items-center gap-1.5">
                                    <Clock className="h-3.5 w-3.5" />
                                    <span>Updated {formatRelativeTime(wishlist.updatedAt)}</span>
                                  </span>
                                </div>

                                {/* Event and Group badges */}
                                {wishlist.event ? (
                                  <div className="mt-2.5 flex flex-wrap items-center gap-2">
                                    <Link
                                      href={`/events/${wishlist.event.id}`}
                                      onClick={(e) => e.stopPropagation()}
                                    >
                                      <Badge
                                        variant="outline"
                                        className="hover:bg-accent cursor-pointer transition-colors"
                                      >
                                        <Calendar className="mr-1 h-3 w-3" />
                                        {wishlist.event.name}
                                        {eventStartDate && (
                                          <>
                                            <span className="text-muted-foreground/50 mx-1.5">
                                              •
                                            </span>
                                            <span className="font-medium">
                                              {formatDaysUntil(eventStartDate)}
                                            </span>
                                          </>
                                        )}
                                      </Badge>
                                    </Link>
                                    {eventWithGroup?.group && (
                                      <Link
                                        href={`/groups/${eventWithGroup.group.id}`}
                                        onClick={(e) => e.stopPropagation()}
                                      >
                                        <Badge
                                          variant="outline"
                                          className="hover:bg-accent cursor-pointer transition-colors"
                                        >
                                          <Users className="mr-1 h-3 w-3" />
                                          {eventWithGroup.group.name}
                                        </Badge>
                                      </Link>
                                    )}
                                  </div>
                                ) : (
                                  <div className="mt-2.5">
                                    <Badge variant="secondary" className="text-xs">
                                      Personal
                                    </Badge>
                                  </div>
                                )}
                              </div>
                              <Badge
                                variant={wishlist.type === 'BIRTHDAY' ? 'default' : 'secondary'}
                                className="flex-shrink-0"
                              >
                                {wishlist.type === 'BIRTHDAY' ? 'Birthday' : 'Custom'}
                              </Badge>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <Empty
                      icon={Gift}
                      title="No wishlists yet"
                      description={
                        isOwnProfile
                          ? "You haven't created any wishlists yet."
                          : "This user hasn't shared any wishlists yet."
                      }
                    />
                  )}
                </CardContent>
              </Card>

              {/* Recent Activity Section - Placeholder for now */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2" style={{ color: themeAwareColor }}>
                    <Activity className="h-5 w-5" />
                    Recent Activity
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground py-8 text-center italic">
                    Activity feed coming soon...
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
