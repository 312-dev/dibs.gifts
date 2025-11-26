'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Label,
  Badge,
  Skeleton,
  Avatar,
  Modal,
  Stack,
  Group,
  Text,
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useRouter } from 'next/navigation';
import { useState, useMemo } from 'react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import { Gift, Calendar as CalendarIcon, Cake, PartyPopper, Bookmark, FileText, ListChecks, AlertCircle } from 'lucide-react';
import { PendingGroupInvites } from '@/shared/components/PendingGroupInvites';
import { PendingWishlistInvites } from '@/shared/components/PendingWishlistInvites';

function getDaysUntil(date: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

export default function WishlistsPage() {
  const router = useRouter();
  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const { data: wishlists, isLoading, isError, refetch } = trpc.wishlist.listByUser.useQuery({});
  const { data: emptyUpcomingWishlists } = trpc.wishlist.getEmptyUpcoming.useQuery();
  const createWishlist = trpc.wishlist.create.useMutation();

  // Create a Set of empty upcoming wishlist IDs for quick lookup
  const emptyUpcomingIds = useMemo(() => {
    return new Set(emptyUpcomingWishlists?.map(w => w.id) || []);
  }, [emptyUpcomingWishlists]);

  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [newWishlistName, setNewWishlistName] = useState('');
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past'>('upcoming');

  const handleCreateWishlist = async () => {
    try {
      await createWishlist.mutateAsync({
        name: newWishlistName,
        type: 'CUSTOM',
      });
      setShowCreateDialog(false);
      setNewWishlistName('');
      refetch();
      notifications.success('Wishlist created!');
    } catch (error) {
      notifications.error('Failed to create wishlist', error);
    }
  };

  const getWishlistTypeBadge = (type: string) => {
    switch (type) {
      case 'BIRTHDAY':
        return <Badge variant="default">🎂 Birthday</Badge>;
      case 'EVENT':
        return <Badge className="bg-accent/15 text-accent border-accent/30">🎉 Event</Badge>;
      case 'CUSTOM':
        return <Badge variant="secondary">Custom</Badge>;
      default:
        return null;
    }
  };

  // Memoize filtered and sorted wishlists to avoid recalculating on every render
  const { upcomingWishlists, pastWishlists } = useMemo(() => {
    if (!wishlists) return { upcomingWishlists: [], pastWishlists: [] };

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayTime = today.getTime();

    const upcoming = wishlists.filter((wishlist) => {
      const event = wishlist.event as { startDate: Date } | undefined;
      if (!event?.startDate) return true; // Non-event wishlists always show in upcoming

      const eventDate = new Date(event.startDate);
      eventDate.setHours(0, 0, 0, 0);
      const eventTime = eventDate.getTime();

      // For birthday wishlists, check if it's been more than 7 days since the birthday
      if (wishlist.type === 'BIRTHDAY') {
        const daysSinceBirthday = Math.floor((todayTime - eventTime) / (1000 * 60 * 60 * 24));
        // If more than 7 days have passed, it moves back to upcoming (for next year)
        if (daysSinceBirthday > 7) return true;
        // Otherwise, show in the appropriate tab based on the date
        return eventTime >= todayTime;
      }

      // For non-birthday events, just check if the date is in the future
      return eventTime >= todayTime;
    }).sort((a, b) => {
      const eventA = a.event as { startDate: Date } | undefined;
      const eventB = b.event as { startDate: Date } | undefined;
      // Wishlists without dates go to the end
      if (!eventA?.startDate && !eventB?.startDate) return 0;
      if (!eventA?.startDate) return 1;
      if (!eventB?.startDate) return -1;
      // Sort by soonest first
      return new Date(eventA.startDate).getTime() - new Date(eventB.startDate).getTime();
    });

    const past = wishlists.filter((wishlist) => {
      const event = wishlist.event as { startDate: Date } | undefined;
      if (!event?.startDate) return false; // Non-event wishlists don't show in past

      const eventDate = new Date(event.startDate);
      eventDate.setHours(0, 0, 0, 0);
      const eventTime = eventDate.getTime();

      // Birthday wishlists only show in past for 7 days after the birthday
      if (wishlist.type === 'BIRTHDAY') {
        const daysSinceBirthday = Math.floor((todayTime - eventTime) / (1000 * 60 * 60 * 24));
        return daysSinceBirthday >= 0 && daysSinceBirthday <= 7;
      }

      // For non-birthday events, show in past if the date has passed
      return eventTime < todayTime;
    }).sort((a, b) => {
      const eventA = a.event as { startDate: Date } | undefined;
      const eventB = b.event as { startDate: Date } | undefined;
      if (!eventA?.startDate && !eventB?.startDate) return 0;
      if (!eventA?.startDate) return 1;
      if (!eventB?.startDate) return -1;
      // Sort by most recent first
      return new Date(eventB.startDate).getTime() - new Date(eventA.startDate).getTime();
    });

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
          title="My Wishlists"
          description="Create and manage your wishlists"
          icon={ListChecks}
          homePageToggle={{ pageType: 'wishlists' }}
          pinnable={{ path: '/wishlists', title: 'My Wishlists' }}
          action={
            <Button onClick={() => setShowCreateDialog(true)}>+ Create</Button>
          }
        />

        {/* Pending Group Invites Banner */}
        <PendingGroupInvites variant="banner" />

        {/* Pending Wishlist Collaboration Invites Banner */}
        <PendingWishlistInvites variant="banner" />

        {/* Tabs for Upcoming vs Past */}
        {!isLoading && wishlists && wishlists.length > 0 && (upcomingWishlists.length > 0 || pastWishlists.length > 0) && (
          <div className="mb-6 flex gap-2 border-b border-base-300" role="tablist" aria-label="Wishlist filters">
            <button
              onClick={() => setActiveTab('upcoming')}
              className={`relative px-4 py-3 text-sm font-semibold tracking-wide transition-colors ${
                currentTab === 'upcoming'
                  ? 'text-primary'
                  : upcomingWishlists.length === 0
                  ? 'text-base-content/60/50 cursor-not-allowed'
                  : 'text-base-content/60 hover:text-base-content'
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
                  ? 'text-primary'
                  : pastWishlists.length === 0
                  ? 'text-base-content/60/50 cursor-not-allowed'
                  : 'text-base-content/60 hover:text-base-content'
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
                <CardHeader>
                  <div className="mb-2 flex items-start justify-between">
                    <Skeleton className="h-6 w-[180px]" />
                    <Skeleton className="h-5 w-[70px]" />
                  </div>
                  <Skeleton className="h-4 w-[140px]" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-10 w-full" />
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
              <p className="text-muted mb-6">We couldn&apos;t load your wishlists. Please try again.</p>
              <Button onClick={() => refetch()} variant="outline">Try Again</Button>
            </CardContent>
          </Card>
        ) : wishlists && wishlists.length > 0 ? (
          displayedWishlists.length > 0 ? (
          <div className="flex flex-col gap-4">
            {displayedWishlists.map((wishlist) => {
              const group = (wishlist.event as { group?: { id: string; name: string; avatarUrl?: string } })?.group;
              const event = wishlist.event as { id: string; name: string; startDate: Date; icon?: string } | undefined;
              const owner = wishlist.owner as { name?: string; displayName?: string; avatarUrl?: string; birthDate?: Date };
              // Use the effective avatar URL from the API response
              const effectiveAvatarUrl = (wishlist as any).ownerEffectiveAvatarUrl;
              const effectiveDisplayName = (wishlist as any).ownerEffectiveDisplayName;
              // When there's a group, always use group avatar (or null for fallback), never user's personal avatar
              const avatarSrc = group ? group.avatarUrl : effectiveAvatarUrl;
              const avatarAlt = group?.name || effectiveDisplayName || owner?.displayName || owner?.name || 'User';
              const avatarFallback = avatarAlt.charAt(0).toUpperCase();
              const itemCount = (wishlist as any).itemCount || 0;

              // Calendar badge data for event wishlists and birthday wishlists
              let calendarData = null;
              let eventDateToUse = null;

              if (event?.startDate) {
                // For EVENT wishlists, use the event's start date
                eventDateToUse = new Date(event.startDate);
              } else if (wishlist.type === 'BIRTHDAY' && owner?.birthDate) {
                // For BIRTHDAY wishlists, calculate next occurrence of birthday
                // Use UTC to avoid timezone shifts since birthDate is stored as UTC midnight
                const birthDate = new Date(owner.birthDate);
                const now = new Date();
                const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

                // Extract birthday month/day using UTC
                const birthMonth = birthDate.getUTCMonth();
                const birthDay = birthDate.getUTCDate();

                // Get this year's birthday in UTC
                const thisYearBirthday = new Date(Date.UTC(todayUTC.getUTCFullYear(), birthMonth, birthDay));

                // If this year's birthday has passed (more than 7 days ago), use next year
                const daysSince = Math.floor((todayUTC.getTime() - thisYearBirthday.getTime()) / (1000 * 60 * 60 * 24));
                if (daysSince > 7) {
                  eventDateToUse = new Date(Date.UTC(todayUTC.getUTCFullYear() + 1, birthMonth, birthDay));
                } else {
                  eventDateToUse = thisYearBirthday;
                }
              }

              if (eventDateToUse) {
                const daysUntil = getDaysUntil(eventDateToUse);
                const month = eventDateToUse.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
                const day = eventDateToUse.getUTCDate();
                const fullYear = eventDateToUse.getUTCFullYear();
                const year = fullYear.toString().slice(-2);
                const isCurrentYear = fullYear === new Date().getFullYear();
                calendarData = { month, day, year, daysUntil, isCurrentYear };
              }

              const typeConfig = {
                BIRTHDAY: { bg: 'bg-info/10', border: 'border-info/30', text: 'text-info', icon: Cake },
                EVENT: { bg: 'bg-primary/10', border: 'border-primary/30', text: 'text-primary', icon: PartyPopper },
                CUSTOM: { bg: 'bg-secondary/10', border: 'border-secondary/30', text: 'text-secondary', icon: FileText },
              };

              const config = typeConfig[wishlist.type as keyof typeof typeConfig];

              // Navigate to event page if this wishlist is part of an event, otherwise go to wishlist directly
              const href = event ? `/events/${event.id}` : `/wishlists/${wishlist.id}`;

              return (
                <Link key={wishlist.id} href={href} className="block w-full">
                  <Card className="p-0 overflow-hidden card-twist-hover transition-all duration-200 cursor-pointer">
                    <div className="flex flex-col sm:flex-row items-stretch">
                      {/* Header section - Calendar and Title */}
                      <div className={`${config.bg} border-b sm:border-b-0 sm:border-r ${config.border} px-4 sm:px-6 py-4 flex items-center gap-3 sm:gap-4 sm:w-[45%] sm:shrink-0`}>
                        {calendarData && (
                          <div className="shrink-0 rounded-lg bg-base-100/60 px-2.5 sm:px-3 py-1.5 sm:py-2 text-center border border-base-300/50 min-w-12 sm:min-w-14">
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
                            <div className="flex items-center gap-2 flex-wrap">
                              {event?.icon ? (
                                <span className="text-xl sm:text-2xl leading-none">{event.icon}</span>
                              ) : (
                                <config.icon className={`h-5 w-5 sm:h-6 sm:w-6 ${config.text}`} />
                              )}
                              <h3 className="text-base sm:text-lg font-bold leading-tight font-heading text-base-content">
                                {wishlist.event
                                  ? wishlist.event.name
                                  : wishlist.type === 'BIRTHDAY'
                                    ? 'My Birthday'
                                    : wishlist.name}
                              </h3>
                              <Badge className="badge-xs bg-accent/20 text-accent border-accent/30 shrink-0">
                                You
                              </Badge>
                            </div>
                            {eventDateToUse && (
                              <div className="text-xs font-semibold text-base-content">
                                <AnimatedCountdown targetDate={eventDateToUse} />
                              </div>
                            )}
                          </div>
                        </div>
                        {/* Items count - mobile only, inline */}
                        <div className={`sm:hidden shrink-0 rounded-lg ${config.bg} border ${config.border} px-3 py-1.5 text-center relative`}>
                          {emptyUpcomingIds.has(wishlist.id) && (
                            <div className="absolute -top-1.5 -right-1.5 bg-base-100 rounded-full p-0.5 flex items-center justify-center">
                              <AlertCircle className="h-3.5 w-3.5 text-warning" />
                            </div>
                          )}
                          <div className={`text-lg font-black ${config.text}`}>{itemCount}</div>
                          <div className="text-xs font-semibold text-muted">
                            {itemCount === 1 ? 'item' : 'items'}
                          </div>
                        </div>
                      </div>

                      {/* Bottom row on mobile / Middle+Right sections on desktop */}
                      <div className="flex items-center sm:flex-1">
                        {/* Owner/Group info */}
                        <div className="flex-1 sm:w-[55%] border-r border-base-300/50 px-4 sm:px-6 py-3 sm:py-4 flex items-center gap-3">
                          {wishlist.event && group ? (
                            <div
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                router.push(`/groups/${group.id}`);
                              }}
                              className="flex items-center gap-3 w-full hover:opacity-80 transition-opacity cursor-pointer"
                            >
                              <Avatar
                                src={avatarSrc}
                                alt={avatarAlt}
                                fallback={avatarFallback}
                                size="sm"
                                className="shrink-0 sm:w-10 sm:h-10"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="text-xs text-muted font-semibold uppercase tracking-wide">
                                  Group
                                </div>
                                <p className="text-sm font-bold text-base-content truncate">
                                  {group.name}
                                </p>
                              </div>
                            </div>
                          ) : (
                            <div className="flex items-center gap-3 w-full">
                              <Avatar
                                src={avatarSrc}
                                alt={avatarAlt}
                                fallback={avatarFallback}
                                size="sm"
                                className="shrink-0 sm:w-10 sm:h-10"
                              />
                              <div className="flex-1 min-w-0">
                                <div className="text-xs text-muted font-semibold uppercase tracking-wide">
                                  Personal
                                </div>
                                <p className="text-sm font-bold text-base-content truncate">
                                  Your wishlist
                                </p>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Items count (desktop) */}
                        <div className="shrink-0 flex items-center px-4 sm:px-6 py-3 sm:py-4">
                          <div className={`hidden sm:block rounded-lg ${config.bg} border ${config.border} px-4 py-2.5 text-center min-w-20 relative`}>
                            {emptyUpcomingIds.has(wishlist.id) && (
                              <div className="absolute -top-2 -right-2 bg-base-100 rounded-full p-0.5 flex items-center justify-center">
                                <AlertCircle className="h-4 w-4 text-warning" />
                              </div>
                            )}
                            <div className={`text-2xl font-black ${config.text}`}>{itemCount}</div>
                            <div className="text-xs font-semibold text-muted">
                              {itemCount === 1 ? 'item' : 'items'}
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
                  No {currentTab} events to display.
                </p>
              </CardContent>
            </Card>
          )
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <p className="text-muted mb-4">You don&apos;t have any wishlists yet.</p>
              <Button onClick={() => setShowCreateDialog(true)}>Create Your First Wishlist</Button>
            </CardContent>
          </Card>
        )}

        {/* Bookmarklet link */}
        <div className="mt-8 text-center">
          <Link
            href="/bookmarklet"
            className="text-sm text-primary hover:text-primary/80 transition-colors"
          >
            <Bookmark className="h-4 w-4 inline-block align-middle mr-1 -mt-0.5" />Add items from any website with our bookmarklet
          </Link>
        </div>

        {/* Create Wishlist Modal */}
        <Modal
          opened={showCreateDialog}
          onClose={() => setShowCreateDialog(false)}
          title="Create New Wishlist"
        >
          <Stack gap="md">
            <Text size="sm" variant="muted">
              Create a wishlist to organize your gift ideas
            </Text>
            <div>
              <Label htmlFor="wishlistName">Wishlist Name</Label>
              <Input
                id="wishlistName"
                value={newWishlistName}
                onChange={(e) => setNewWishlistName(e.target.value)}
                placeholder="e.g., Christmas 2025"
              />
            </div>
            <Group justify="end" className="mt-4">
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateWishlist} disabled={!newWishlistName.trim()}>
                Create Wishlist
              </Button>
            </Group>
          </Stack>
        </Modal>
      </PageContainer>
    </AppLayout>
  );
}
