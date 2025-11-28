'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import {
  Card,
  CardContent,
  Badge,
  Skeleton,
  Avatar,
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { Cake, PartyPopper, AlertCircle, Users, ListChecks } from 'lucide-react';

export default function SharedWishlistsPage() {
  const router = useRouter();
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const { data: wishlists, isLoading, isError, refetch } = trpc.wishlist.listShared.useQuery();
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  // Separate wishlists into upcoming and past
  const { upcomingWishlists, pastWishlists } = useMemo(() => {
    if (!wishlists) return { upcomingWishlists: [], pastWishlists: [] };

    const upcoming = wishlists.filter((w) => w.daysUntil === null || w.daysUntil >= 0);
    const past = wishlists.filter((w) => w.daysUntil !== null && w.daysUntil < 0);

    return { upcomingWishlists: upcoming, pastWishlists: past };
  }, [wishlists]);

  // Determine which tab to show by default
  const shouldShowPastByDefault = upcomingWishlists.length === 0 && pastWishlists.length > 0;
  const currentTab = shouldShowPastByDefault ? 'past' : activeTab;
  const displayedWishlists = currentTab === 'upcoming' ? upcomingWishlists : pastWishlists;

  // Early return must be after all hooks
  if (!session?.user) return null;

  return (
    <AppLayout user={session.user}>
      <PageContainer size="md">
        <PageHeader
          title="Shared Wishlists"
          description="Wishlists from people in your groups"
          icon={Users}
          pinnable={{ path: '/wishlists/shared', title: 'Shared Wishlists' }}
          titleSwitch={{
            options: [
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
            ],
          }}
        />

        {/* Tabs for Upcoming vs Past */}
        {!isLoading && wishlists && wishlists.length > 0 && (upcomingWishlists.length > 0 || pastWishlists.length > 0) && (
          <div className="mb-6 flex gap-2 border-b border-base-300" role="tablist" aria-label="Wishlist filters">
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`relative px-4 py-3 text-sm font-semibold tracking-wide transition-colors ${
                currentTab === 'upcoming'
                  ? 'text-primary cursor-pointer'
                  : upcomingWishlists.length === 0
                  ? 'text-base-content/60/50 cursor-not-allowed'
                  : 'text-base-content/60 hover:text-base-content cursor-pointer'
              }`}
              role="tab"
              aria-selected={currentTab === 'upcoming'}
              disabled={upcomingWishlists.length === 0}
            >
              Upcoming
              {upcomingWishlists.length > 0 && (
                <Badge className="ml-2 bg-primary/15 text-primary border-primary/30">
                  {upcomingWishlists.length}
                </Badge>
              )}
              {currentTab === 'upcoming' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" aria-hidden="true" />
              )}
            </button>
            <button
              onClick={() => setActiveTab('past')}
              className={`relative px-4 py-3 text-sm font-semibold tracking-wide transition-colors ${
                currentTab === 'past'
                  ? 'text-primary cursor-pointer'
                  : pastWishlists.length === 0
                  ? 'text-base-content/60/50 cursor-not-allowed'
                  : 'text-base-content/60 hover:text-base-content cursor-pointer'
              }`}
              role="tab"
              aria-selected={currentTab === 'past'}
              disabled={pastWishlists.length === 0}
            >
              Past
              {pastWishlists.length > 0 && (
                <Badge className="ml-2 bg-base-200 text-base-content/60 border-base-300">
                  {pastWishlists.length}
                </Badge>
              )}
              {currentTab === 'past' && (
                <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" aria-hidden="true" />
              )}
            </button>
          </div>
        )}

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
              <p className="text-muted mb-6">We couldn&apos;t load shared wishlists. Please try again.</p>
              <button onClick={() => refetch()} className="btn btn-outline">Try Again</button>
            </CardContent>
          </Card>
        ) : wishlists && wishlists.length > 0 ? (
          displayedWishlists.length > 0 ? (
            <div className="flex flex-col gap-4">
              {displayedWishlists.map((wishlist) => {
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
                  <Link key={wishlist.id} href={href} className="block w-full">
                    <Card className="p-0 overflow-hidden card-twist-hover transition-all duration-200 cursor-pointer">
                      <div className="flex flex-col sm:flex-row items-stretch">
                        {/* Header section - Calendar and Title */}
                        <div className={`${config.bg} border-b sm:border-b-0 sm:border-r ${config.border} px-4 sm:px-6 py-4 flex items-center gap-3 sm:gap-4 sm:w-[45%] sm:shrink-0`}>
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
                              <div className="flex items-center gap-2">
                                <Avatar
                                  src={wishlist.ownerEffectiveAvatarUrl}
                                  alt={wishlist.ownerEffectiveDisplayName || 'User'}
                                  fallback={(wishlist.ownerEffectiveDisplayName || 'U').charAt(0).toUpperCase()}
                                  size="xs"
                                  className="shrink-0"
                                />
                                <h3 className="text-base sm:text-lg font-bold leading-tight font-heading text-base-content">
                                  {wishlist.type === 'BIRTHDAY'
                                    ? `${wishlist.ownerEffectiveDisplayName}'s Birthday`
                                    : wishlist.event
                                      ? `${wishlist.ownerEffectiveDisplayName}'s Wishlist`
                                      : wishlist.name}
                                </h3>
                              </div>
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
                          <div className="flex-1 sm:w-[55%] border-r border-base-300/50 px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3">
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

                          {/* Items count (desktop) */}
                          <div className="shrink-0 flex items-center px-4 sm:px-6 py-3 sm:py-4">
                            <div className={`hidden sm:block rounded-lg ${config.bg} border ${config.border} px-4 py-2.5 text-center min-w-20`}>
                              <div className={`text-2xl font-black ${config.text}`}>{wishlist.remainingItems}</div>
                              <div className="text-xs font-semibold text-muted">
                                {wishlist.totalItems === wishlist.remainingItems ? 'items' : 'left'}
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted mb-4">
                  No {currentTab} wishlists to display.
                </p>
              </CardContent>
            </Card>
          )
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <div className="bg-base-200 mb-6 rounded-full p-5">
                <Users className="h-12 w-12 text-base-content/50" />
              </div>
              <p className="text-lg font-semibold text-base-content mb-2">No shared wishlists yet</p>
              <p className="text-muted max-w-md">
                When people in your groups create wishlists for upcoming events or birthdays, they&apos;ll appear here.
              </p>
            </CardContent>
          </Card>
        )}
      </PageContainer>
    </AppLayout>
  );
}
