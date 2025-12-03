'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import {
  Card,
  CardContent,
  Skeleton,
  Avatar,
  Button,
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Cake, PartyPopper, AlertCircle, Users, ListChecks, Heart, HeartOff, Undo2 } from 'lucide-react';
import { notifications } from '@/shared/lib/toast';

type FollowedWishlist = {
  id: string;
  name: string;
  type: string;
  status: string;
  ownerEffectiveDisplayName: string | null;
  ownerEffectiveAvatarUrl: string | null;
  ownerId: string;
  event: {
    id: string;
    name: string;
    icon: string | null;
    startDate: Date | null;
    listMode: string;
  } | null;
  group: {
    id: string;
    name: string;
    avatarUrl: string | null;
  } | null;
  eventDate: Date | null;
  daysUntil: number | null;
  totalItems: number;
  claimedItems: number;
  remainingItems: number;
  followedAt: Date;
};

export default function FollowedWishlistsPage() {
  const router = useRouter();
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const utils = trpc.useUtils();
  const { data: wishlists, isLoading, isError, refetch } = trpc.wishlistFollower.listFollowed.useQuery();
  const unfollowMutation = trpc.wishlistFollower.unfollow.useMutation();
  const followMutation = trpc.wishlistFollower.follow.useMutation();

  // Track recently unfollowed wishlists (for undo functionality)
  const [recentlyUnfollowed, setRecentlyUnfollowed] = useState<Set<string>>(new Set());

  const handleUnfollow = async (wishlistId: string) => {
    try {
      await unfollowMutation.mutateAsync({ wishlistId });
      setRecentlyUnfollowed((prev) => new Set([...prev, wishlistId]));
      notifications.success('Unfollowed wishlist');
    } catch {
      notifications.error('Failed to unfollow wishlist');
    }
  };

  const handleRefollow = async (wishlistId: string) => {
    try {
      await followMutation.mutateAsync({ wishlistId });
      setRecentlyUnfollowed((prev) => {
        const next = new Set(prev);
        next.delete(wishlistId);
        return next;
      });
      notifications.success('Followed wishlist');
    } catch {
      notifications.error('Failed to follow wishlist');
    }
  };

  // Filter out unfollowed but keep them in view for undo
  const displayedWishlists = useMemo(() => {
    if (!wishlists) return [];
    return wishlists;
  }, [wishlists]);

  // Build titleSwitch options
  const titleSwitchOptions = [
    {
      title: 'My Wishlists',
      description: 'Create and manage your wishlists',
      href: '/wishlists',
      icon: ListChecks,
    },
    {
      title: 'Shared Wishlists',
      description: 'Wishlists from people in your groups',
      href: '/wishlists/shared',
      icon: Users,
    },
    {
      title: 'Followed',
      description: 'Wishlists you\'re following',
      href: '/wishlists/followed',
      icon: Heart,
    },
  ];

  // Early return must be after all hooks
  if (!session?.user) return null;

  return (
    <AppLayout user={session.user}>
      <PageContainer size="md">
        <PageHeader
          title="Followed Wishlists"
          description="Wishlists you're following"
          icon={Heart}
          pinnable={{ path: '/wishlists/followed', title: 'Followed Wishlists' }}
          titleSwitch={{
            options: titleSwitchOptions,
          }}
        />

        {isLoading ? (
          <div className="space-y-4">
            {[...Array(3)].map((_, i) => (
              <Card key={i}>
                <CardContent className="py-4">
                  <div className="flex items-center gap-4">
                    <Skeleton className="h-16 w-16 rounded-lg" />
                    <div className="flex-1">
                      <Skeleton className="h-5 w-[180px] mb-2" />
                      <Skeleton className="h-4 w-[140px]" />
                    </div>
                    <Skeleton className="h-12 w-16 rounded-lg" />
                  </div>
                </CardContent>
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
              <p className="text-muted mb-6">We couldn&apos;t load followed wishlists. Please try again.</p>
              <button onClick={() => refetch()} className="btn btn-outline">Try Again</button>
            </CardContent>
          </Card>
        ) : displayedWishlists && displayedWishlists.length > 0 ? (
          <div className="flex flex-col gap-4">
            {displayedWishlists.map((wishlist) => {
              const isUnfollowed = recentlyUnfollowed.has(wishlist.id);

              // Calendar badge data
              let calendarData = null;
              if (wishlist.eventDate) {
                const eventDate = new Date(wishlist.eventDate);
                const month = eventDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
                const day = eventDate.getUTCDate();
                const fullYear = eventDate.getUTCFullYear();
                const year = fullYear.toString().slice(-2);
                const isCurrentYear = fullYear === new Date().getFullYear();
                calendarData = { month, day, year, daysUntil: wishlist.daysUntil, isCurrentYear };
              }

              const typeConfig = {
                BIRTHDAY: { bg: 'bg-info/10', border: 'border-info/30', text: 'text-info', icon: Cake },
                EVENT: { bg: 'bg-primary/10', border: 'border-primary/30', text: 'text-primary', icon: PartyPopper },
                CUSTOM: { bg: 'bg-secondary/10', border: 'border-secondary/30', text: 'text-secondary', icon: Users },
              };

              const config = typeConfig[wishlist.type as keyof typeof typeConfig] || typeConfig.EVENT;
              const ConfigIcon = config.icon;

              // Determine href based on list mode
              const isSingleSharedList = wishlist.event?.listMode === 'SINGLE_SHARED_LIST';
              const href = wishlist.event && isSingleSharedList
                ? `/events/${wishlist.event.id}`
                : `/wishlists/${wishlist.id}`;

              return (
                <div key={wishlist.id} className={isUnfollowed ? 'opacity-60' : ''}>
                  <Link href={href} className="block w-full">
                    <Card className={`p-0 overflow-hidden transition-all duration-200 ${isUnfollowed ? '' : 'card-twist-hover cursor-pointer'}`}>
                      <div className="flex flex-col sm:flex-row items-stretch">
                        {/* Header section - Calendar and Title */}
                        <div className={`${config.bg} border-b sm:border-b-0 sm:border-r ${config.border} px-4 sm:px-6 py-4 flex items-center gap-3 sm:gap-4 sm:w-[40%] sm:shrink-0`}>
                          {calendarData && (
                            <div className="shrink-0 rounded-lg bg-base-100/60 px-2.5 sm:px-3 py-1.5 sm:py-2 text-center border border-base-300/50 w-16 sm:w-20">
                              <div className={`text-2xl sm:text-3xl font-black leading-none ${config.text}`}>
                                {calendarData.day}
                              </div>
                              <div className="text-xs font-semibold text-muted leading-tight">
                                {calendarData.month}{!calendarData.isCurrentYear && ` '${calendarData.year}`}
                              </div>
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-col gap-1 sm:gap-2">
                              <h3 className="text-base sm:text-lg font-bold leading-tight font-heading text-base-content">
                                {wishlist.type === 'BIRTHDAY'
                                  ? `${wishlist.ownerEffectiveDisplayName}'s Birthday`
                                  : wishlist.event
                                    ? `${wishlist.ownerEffectiveDisplayName}'s Wishlist`
                                    : wishlist.name}
                              </h3>
                              {wishlist.event && (
                                <div className="flex items-center gap-1.5 text-sm text-muted">
                                  {wishlist.event.icon ? (
                                    <span className="text-base leading-none">{wishlist.event.icon}</span>
                                  ) : (
                                    <ConfigIcon className={`h-4 w-4 ${config.text}`} />
                                  )}
                                  <span className="font-medium">{wishlist.event.name}</span>
                                </div>
                              )}
                              {wishlist.eventDate && (
                                <div className="text-xs font-semibold text-base-content">
                                  <AnimatedCountdown targetDate={new Date(wishlist.eventDate)} />
                                </div>
                              )}
                            </div>
                          </div>
                          {/* Items count - mobile only, inline */}
                          <div className={`sm:hidden shrink-0 rounded-lg ${config.bg} border ${config.border} px-3 py-1.5 text-center`}>
                            <div className={`text-lg font-black ${config.text}`}>{wishlist.remainingItems}</div>
                            <div className="text-xs font-semibold text-muted">
                              left
                            </div>
                          </div>
                        </div>

                        {/* Bottom row on mobile / Middle+Right sections on desktop */}
                        <div className="flex items-center sm:flex-1">
                          {/* Owner/Group info */}
                          <div className="flex-1 sm:w-[45%] border-r border-base-300/50 px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3">
                            {wishlist.group ? (
                              <div
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  router.push(`/groups/${wishlist.group!.id}`);
                                }}
                                className="flex items-center gap-3 w-full hover:opacity-80 transition-opacity cursor-pointer"
                              >
                                <Avatar
                                  src={wishlist.group.avatarUrl}
                                  alt={wishlist.group.name}
                                  fallback={wishlist.group.name.charAt(0).toUpperCase()}
                                  size="sm"
                                  className="shrink-0 sm:w-10 sm:h-10"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs text-muted font-semibold uppercase tracking-wide">
                                    Group
                                  </div>
                                  <p className="text-sm font-bold text-base-content truncate">
                                    {wishlist.group.name}
                                  </p>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-center gap-3 w-full">
                                <Avatar
                                  src={wishlist.ownerEffectiveAvatarUrl}
                                  alt={wishlist.ownerEffectiveDisplayName || 'User'}
                                  fallback={(wishlist.ownerEffectiveDisplayName || 'U').charAt(0).toUpperCase()}
                                  size="sm"
                                  className="shrink-0 sm:w-10 sm:h-10"
                                />
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs text-muted font-semibold uppercase tracking-wide">
                                    Wishlist
                                  </div>
                                  <p className="text-sm font-bold text-base-content truncate">
                                    {wishlist.ownerEffectiveDisplayName}
                                  </p>
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Items count (desktop) + unfollow action */}
                          <div className="shrink-0 flex items-center gap-3 px-4 sm:px-6 py-3 sm:py-4">
                            <div className={`hidden sm:block rounded-lg ${config.bg} border ${config.border} px-4 py-2.5 text-center min-w-20`}>
                              <div className={`text-2xl font-black ${config.text}`}>{wishlist.remainingItems}</div>
                              <div className="text-xs font-semibold text-muted">
                                {wishlist.totalItems === wishlist.remainingItems ? 'items' : 'left'}
                              </div>
                            </div>
                            {isUnfollowed ? (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleRefollow(wishlist.id);
                                }}
                                className="gap-1.5"
                                disabled={followMutation.isPending}
                              >
                                <Undo2 className="h-4 w-4" />
                                <span className="hidden sm:inline">Re-follow</span>
                              </Button>
                            ) : (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  handleUnfollow(wishlist.id);
                                }}
                                className="gap-1.5 text-base-content/60 hover:text-error hover:bg-error/10"
                                disabled={unfollowMutation.isPending}
                              >
                                <HeartOff className="h-4 w-4" />
                                <span className="hidden sm:inline">Unfollow</span>
                              </Button>
                            )}
                          </div>
                        </div>
                      </div>
                    </Card>
                  </Link>
                </div>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="bg-base-200 mb-6 rounded-full p-5">
                <Heart className="h-12 w-12 text-base-content/50" />
              </div>
              <p className="text-lg font-semibold text-base-content mb-2">No followed wishlists yet</p>
              <p className="text-muted max-w-md">
                When you follow someone&apos;s wishlist, it will appear here for easy access.
              </p>
            </CardContent>
          </Card>
        )}
      </PageContainer>
    </AppLayout>
  );
}
