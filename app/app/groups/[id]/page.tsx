'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { InviteMembersDialog } from '@/shared/components/InviteMembersDialog';
import { BannerDisplay } from '@/shared/components/BannerDisplay';
import { BannerInlineEditor } from '@/shared/components/BannerInlineEditor';
import { BannerSelector } from '@/shared/components/BannerSelector';
import { EventCard } from '@/shared/components/EventCard';
import { NestedBirthdayCard } from '@/shared/components/NestedBirthdayCard';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import { EventNameInput } from '@/shared/components/EventNameInput';
import { InlineHomePageToggle } from '@/shared/components/HomePageToggle';
import { NotFound } from '@/shared/components/NotFound';
import { PagePinButton } from '@/shared/components/PagePinButton';
import { ScrollFade } from '@/shared/components/ScrollFade';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  Button,
  Modal,
  Input,
  Textarea,
  Label,
  Empty,
  Skeleton,
  Avatar,
  AvatarStack,
  Tabs,
  Radio,
  Checkbox,
  Tooltip,
  Badge,
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useParams, useRouter, useSearchParams } from 'next/navigation';
import { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import {
  Calendar,
  Cake,
  Clock,
  Crown,
  Gamepad2,
  Gift,
  PartyPopper,
  Plus,
  Search,
  Settings,
  Sparkles,
  Star,
  UserPlus,
  Users,
  UserX,
  Zap,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { inputValueToDate } from '@/shared/lib/date-utils';
import { getPossessive } from '@/lib/utils/wishlist-name';
import { useTrackPageVisit } from '@/lib/hooks/useRecentPages';

interface EventWithStats {
  id: string;
  name: string;
  icon?: string | null;
  startDate: Date;
  endDate?: Date | null;
  listMode?: 'ONE_LIST_PER_MEMBER' | 'SINGLE_SHARED_LIST';
  listCount?: number;
  wishCount?: number;
  dibbedCount?: number;
  members?: Array<{
    id: string;
    displayName: string | null;
    email: string;
    avatarUrl: string | null;
  }>;
}

// Helper Functions
function getUpcomingBirthdays(members: any[] | undefined, days = 30) {
  if (!members) return [];
  const now = new Date();
  // Use UTC for "today" to match how birthDate is stored (date-only, interpreted as midnight UTC)
  const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  return members
    .filter((m) => m.user.birthDate)
    .map((m) => {
      const birthDate = new Date(m.user.birthDate!);
      // Extract month/day using UTC to avoid timezone shifts
      const birthMonth = birthDate.getUTCMonth();
      const birthDay = birthDate.getUTCDate();
      const birthYear = birthDate.getUTCFullYear();

      // Calculate this year's and next year's birthday in UTC
      const thisYear = new Date(Date.UTC(todayUTC.getUTCFullYear(), birthMonth, birthDay));
      const nextYear = new Date(Date.UTC(todayUTC.getUTCFullYear() + 1, birthMonth, birthDay));
      const next = thisYear >= todayUTC ? thisYear : nextYear;
      const daysUntil = Math.ceil((next.getTime() - todayUTC.getTime()) / (1000 * 60 * 60 * 24));
      // Calculate age they'll be turning on their next birthday
      const turningAge = next.getUTCFullYear() - birthYear;
      // Format the birthday date (Month Day) using UTC
      const birthdayDisplay = next.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
      return { member: m, daysUntil, turningAge, birthdayDisplay, nextBirthday: next };
    })
    .filter((x) => x.daysUntil <= days)
    .sort((a, b) => a.daysUntil - b.daysUntil);
}

/**
 * Get ALL birthdays for linking to events (no date filtering).
 * Returns this year's birthday with a hasPassed flag.
 */
function getBirthdaysForLinking(members: any[] | undefined) {
  if (!members) return [];
  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

  return members
    .filter((m) => m.user.birthDate)
    .map((m) => {
      const birthDate = new Date(m.user.birthDate!);
      const birthMonth = birthDate.getUTCMonth();
      const birthDay = birthDate.getUTCDate();
      const birthYear = birthDate.getUTCFullYear();

      // This year's birthday
      const thisYear = new Date(Date.UTC(todayUTC.getUTCFullYear(), birthMonth, birthDay));
      const hasPassed = thisYear < todayUTC;
      const turningAge = todayUTC.getUTCFullYear() - birthYear;
      const birthdayDisplay = thisYear.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      });

      return { member: m, turningAge, birthdayDisplay, thisYearBirthday: thisYear, hasPassed };
    });
}

function filterMembers(members: any[] | undefined, query: string) {
  if (!members) return [];
  const lower = query.toLowerCase().trim();
  if (!lower) return members;
  return members.filter(
    (m) => m.user.displayName?.toLowerCase().includes(lower)
  );
}

export default function GroupDetailPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const groupId = params.id as string;

  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const { data: group, isLoading: groupLoading } = trpc.group.getById.useQuery({ id: groupId });
  const {
    data: eventsData,
    isLoading: eventsLoading,
    refetch: refetchEvents,
  } = trpc.event.listByGroup.useQuery({ groupId, includeStats: true });
  const { data: members, isLoading: membersLoading } = trpc.group.listMembers.useQuery({ groupId });

  // Fetch birthday-to-event links (always fetch - nested birthdays show on events even if group birthdays disabled)
  const { data: birthdayEventLinks } = trpc.wishlistLink.getBirthdayEventLinks.useQuery(
    { groupId }
  );

  // Activity pagination state
  const [allActivities, setAllActivities] = useState<any[]>([]);
  const [activityCursor, setActivityCursor] = useState<string | null>(null);
  const prevCursorRef = useRef<string | null>(null);

  const { data: activityData, isLoading: activityLoading, isFetching: activityFetching } = trpc.group.getRecentActivity.useQuery(
    { groupId, limit: 5, cursor: activityCursor ?? undefined }
  );

  // Handle activity data updates for pagination
  useEffect(() => {
    if (activityData) {
      if (activityCursor && activityCursor !== prevCursorRef.current) {
        // Append new activities when loading more
        setAllActivities((prev) => [...prev, ...activityData.activities]);
        prevCursorRef.current = activityCursor;
      } else if (!activityCursor) {
        // Reset on initial load
        setAllActivities(activityData.activities);
        prevCursorRef.current = null;
      }
    }
  }, [activityData, activityCursor]);

  // Cast events to the proper type
  const events = eventsData as EventWithStats[] | undefined;
  const activity = activityCursor ? allActivities : activityData?.activities;
  const hasMoreActivity = activityData?.hasMore ?? false;
  const nextActivityCursor = activityData?.nextCursor ?? null;
  const isLoadingMore = activityFetching && !!activityCursor;

  const handleLoadMoreActivity = useCallback(() => {
    if (nextActivityCursor && !activityFetching) {
      setActivityCursor(nextActivityCursor);
    }
  }, [nextActivityCursor, activityFetching]);
  const createEvent = trpc.event.create.useMutation();

  const [showCreateEventDialog, setShowCreateEventDialog] = useState(false);
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [newEventName, setNewEventName] = useState('');
  const [newEventDescription, setNewEventDescription] = useState('');
  const [newEventIcon, setNewEventIcon] = useState('');
  const [newEventStartDate, setNewEventStartDate] = useState('');
  const [newEventEndDate, setNewEventEndDate] = useState('');
  const [eventMembershipMode, setEventMembershipMode] = useState<'ALL_MEMBERS' | 'SELECTED_USERS'>('ALL_MEMBERS');
  const [eventListMode, setEventListMode] = useState<'ONE_LIST_PER_MEMBER' | 'SINGLE_SHARED_LIST'>('ONE_LIST_PER_MEMBER');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedCollaboratorIds, setSelectedCollaboratorIds] = useState<string[]>([]);
  const [isRepositioning, setIsRepositioning] = useState(false);
  const [showBannerSelector, setShowBannerSelector] = useState(false);
  const [activeMainTab, setActiveMainTab] = useState<'overview' | 'events' | 'members'>('overview');
  const [activeEventTab, setActiveEventTab] = useState<'upcoming' | 'past'>('upcoming');
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [memberSearchQuery, setMemberSearchQuery] = useState('');

  // Check for editBanner URL param to trigger reposition mode from settings redirect
  useEffect(() => {
    if (searchParams.get('editBanner') === 'true' && group?.bannerOriginalUrl) {
      setIsRepositioning(true);
      // Clean up URL param without navigation
      router.replace(`/groups/${groupId}`, { scroll: false });
    }
  }, [searchParams, group?.bannerOriginalUrl, groupId, router]);

  // Check if current user is admin or super admin
  const { data: membership } = trpc.group.getMyMembership.useQuery({ groupId });
  const isAdmin = membership?.role === 'ADMIN';
  const isSuperAdmin = session?.user?.id === group?.superAdmin?.id;
  const canEditBanner = isAdmin || isSuperAdmin;

  // Track page visit with group name
  useTrackPageVisit(group?.name);

  // Check if user can invite members
  // Admins can always invite; members can only invite if allowMemberInvites is explicitly set to true (default is false)
  const allowMemberInvites = group?.settings?.allowMemberInvites === true;
  const canInvite = isAdmin || allowMemberInvites;

  // Check if user can create events
  // Admins can always create events; members can only create if allowMemberEventCreation is explicitly set to true (default is false)
  const allowMemberEventCreation = group?.settings?.allowMemberEventCreation === true;
  const canCreateEvents = isAdmin || allowMemberEventCreation;

  // Memoized computed values
  const upcomingBirthdays = useMemo(() => getUpcomingBirthdays(members, 90), [members]);
  const birthdaysForLinking = useMemo(() => getBirthdaysForLinking(members), [members]);
  const filteredMembers = useMemo(() => filterMembers(members, memberSearchQuery), [members, memberSearchQuery]);

  // Create a map: userId -> eventId (for users whose birthday is linked to an event)
  const birthdayToEventMap = useMemo(() => {
    if (!birthdayEventLinks) return new Map<string, string>();
    return new Map(
      birthdayEventLinks.map((link) => [link.birthdayOwnerId, link.eventId])
    );
  }, [birthdayEventLinks]);

  // Split events into upcoming and past, sorted appropriately
  const { upcomingEvents, pastEvents } = useMemo(() => {
    const now = new Date();
    const upcoming = (events?.filter((e) => new Date(e.startDate) >= now) || [])
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()); // Soonest first
    const past = (events?.filter((e) => new Date(e.startDate) < now) || [])
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()); // Most recent first
    return { upcomingEvents: upcoming, pastEvents: past };
  }, [events]);

  // Combined calendar items (events + birthdays) for the Events tab
  // Events can have nestedBirthdays when users link their birthday wishlist to an event wishlist
  type CalendarItem =
    | { type: 'event'; data: EventWithStats; date: Date; nestedBirthdays: typeof birthdaysForLinking }
    | { type: 'birthday'; data: typeof upcomingBirthdays[number]; date: Date };

  const upcomingCalendarItems: CalendarItem[] = useMemo(() => {
    const items: CalendarItem[] = [];

    // Collect birthdays that are linked to each event
    // Use birthdaysForLinking to include passed birthdays for upcoming events
    const eventNestedBirthdays = new Map<string, typeof birthdaysForLinking>();

    birthdaysForLinking.forEach((birthday) => {
      const linkedEventId = birthdayToEventMap.get(birthday.member.user.id);
      if (linkedEventId) {
        const existing = eventNestedBirthdays.get(linkedEventId) || [];
        existing.push(birthday);
        eventNestedBirthdays.set(linkedEventId, existing);
      }
    });

    // Add upcoming events with their nested birthdays
    upcomingEvents.forEach((event) => {
      items.push({
        type: 'event',
        data: event,
        date: new Date(event.startDate),
        nestedBirthdays: eventNestedBirthdays.get(event.id) || [],
      });
    });

    // Add birthdays NOT linked to any event (standalone) - only if birthdays enabled for the group
    if (group?.settings?.enableBirthdays) {
      upcomingBirthdays.forEach((birthday) => {
        const linkedEventId = birthdayToEventMap.get(birthday.member.user.id);
        if (!linkedEventId) {
          items.push({
            type: 'birthday',
            data: birthday,
            date: birthday.nextBirthday,
          });
        }
      });
    }

    // Sort by date
    return items.sort((a, b) => a.date.getTime() - b.date.getTime());
  }, [upcomingEvents, birthdaysForLinking, upcomingBirthdays, group?.settings?.enableBirthdays, birthdayToEventMap]);

  // tRPC utilities for invalidating queries
  const utils = trpc.useUtils();

  // Banner mutations
  const repositionBanner = trpc.group.repositionGroupBanner.useMutation({
    onSuccess: async () => {
      await utils.group.getById.invalidate();
      notifications.success('Banner position updated');
      setIsRepositioning(false);
    },
    onError: (error) => {
      notifications.error('Failed to update banner position', error);
    },
  });

  const selectUnsplashBanner = trpc.group.selectUnsplashBanner.useMutation({
    onSuccess: async () => {
      await utils.group.getById.invalidate();
      notifications.success('Banner updated!');
      setShowBannerSelector(false);
    },
    onError: (error) => {
      notifications.error('Failed to update banner', error);
    },
  });

  const uploadCustomBanner = trpc.group.uploadGroupBanner.useMutation({
    onSuccess: async () => {
      await utils.group.getById.invalidate();
      notifications.success('Banner uploaded!');
    },
    onError: (error) => {
      notifications.error('Failed to upload banner', error);
    },
  });

  const removeBanner = trpc.group.removeGroupBanner.useMutation({
    onSuccess: async () => {
      await utils.group.getById.invalidate();
      notifications.success('Banner removed');
    },
    onError: (error) => {
      notifications.error('Failed to remove banner', error);
    },
  });

  // Handle banner reposition
  const handleRepositionBanner = useCallback(
    async (newPosition: number, newHeight: number, newXPosition?: number, newZoom?: number, newCropArea?: { x: number; y: number; width: number; height: number }) => {
      await repositionBanner.mutateAsync({
        groupId,
        y: newPosition,
        x: newXPosition ?? 50,
        height: newHeight,
        zoom: newZoom ?? 1,
        cropArea: newCropArea
      });
    },
    [repositionBanner, groupId]
  );

  // Handle Unsplash banner selection
  const handleSelectUnsplash = useCallback(
    async (photoUrl: string, photoId: string, photographer: string) => {
      await selectUnsplashBanner.mutateAsync({
        groupId,
        photoUrl,
        photoId,
        photographer,
      });
    },
    [selectUnsplashBanner, groupId]
  );

  // Handle custom banner upload - upload immediately without crop modal, then enter reposition mode
  const handleCustomUpload = useCallback(
    async (file: File) => {
      setShowBannerSelector(false);

      // Read file as data URL and upload directly (no cropping in modal)
      const reader = new FileReader();
      reader.onload = async () => {
        const imageData = reader.result as string;
        try {
          await uploadCustomBanner.mutateAsync({
            groupId,
            imageData,
            filename: file.name,
            // No cropArea - upload the full image as original
          });
          // Wait for the group data to be refetched before entering reposition mode
          await utils.group.getById.invalidate({ id: groupId });
          // After upload succeeds, enter repositioning mode so user can crop/position inline
          setIsRepositioning(true);
        } catch {
          // Error already handled by mutation's onError callback
        }
      };
      reader.readAsDataURL(file);
    },
    [uploadCustomBanner, groupId, utils.group.getById]
  );


  // Handle remove banner
  const handleRemoveBanner = useCallback(async () => {
    await removeBanner.mutateAsync({ groupId });
  }, [removeBanner, groupId]);

  if (!session?.user) return null;

  const handleCreateEvent = async () => {
    const startDateValue = inputValueToDate(newEventStartDate);
    const endDateValue = newEventEndDate ? inputValueToDate(newEventEndDate) : undefined;

    if (!startDateValue) return;

    try {
      await createEvent.mutateAsync({
        groupId,
        name: newEventName,
        description: newEventDescription || undefined,
        icon: newEventIcon || undefined,
        startDate: startDateValue,
        endDate: endDateValue,
        membershipMode: eventMembershipMode,
        listMode: eventListMode,
        selectedUserIds: eventMembershipMode === 'SELECTED_USERS' ? selectedUserIds : undefined,
        collaboratorIds: eventListMode === 'SINGLE_SHARED_LIST' ? selectedCollaboratorIds : undefined,
      });
      setShowCreateEventDialog(false);
      setNewEventName('');
      setNewEventDescription('');
      setNewEventIcon('');
      setNewEventStartDate('');
      setNewEventEndDate('');
      setEventMembershipMode('ALL_MEMBERS');
      setEventListMode('ONE_LIST_PER_MEMBER');
      setSelectedUserIds([]);
      setSelectedCollaboratorIds([]);
      refetchEvents();
      notifications.success('Event created!');
    } catch (error) {
      notifications.error('Failed to create event', error);
    }
  };

  if (groupLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <Skeleton className="mb-8 h-32 w-full" />
          <Skeleton className="mb-4 h-10 w-[300px]" />
          <Skeleton className="h-64 w-full" />
        </div>
      </AppLayout>
    );
  }

  if (!group) {
    return (
      <AppLayout user={session.user}>
        <NotFound
          icon={UserX}
          title="Group not found"
          description="This group may have been deleted or you don't have access to it."
          backHref="/groups"
          backLabel="Back to Groups"
          userEmail={session.user.email}
        />
      </AppLayout>
    );
  }

  return (
    <AppLayout user={session.user}>
      <div className="-mt-8 w-full">
        {/* Hero Profile Header */}
        <section className="relative w-full">
          {/* Banner - only show full height when there's a banner */}
          <div className="relative w-full">
            {isRepositioning && group.bannerOriginalUrl ? (
              <div className="h-48 md:h-64">
                <BannerInlineEditor
                  bannerUrl={group.bannerOriginalUrl}
                  currentPosition={group.bannerPosition?.y ?? 50}
                  currentXPosition={group.bannerPosition?.x ?? 50}
                  currentZoom={group.bannerPosition?.zoom ?? 1}
                  currentHeight={group.bannerHeightPercent ?? 100}
                  cropArea={group.bannerPosition?.cropArea}
                  onSave={handleRepositionBanner}
                  onCancel={() => setIsRepositioning(false)}
                  height="md"
                />
              </div>
            ) : group.bannerUrl ? (
              <div className="h-48 md:h-64">
                {(() => {
                  // If we have zoom or crop metadata, prefer original for accurate rendering
                  const needsOriginal = !!group.bannerPosition?.cropArea || (group.bannerPosition?.zoom && group.bannerPosition.zoom > 1);
                  const displayBannerUrl = needsOriginal ? (group.bannerOriginalUrl || group.bannerUrl) : group.bannerUrl;
                  return (
                    <BannerDisplay
                      bannerUrl={displayBannerUrl}
                      bannerPosition={group.bannerPosition}
                      bannerHeightPercent={group.bannerHeightPercent}
                      canEdit={canEditBanner}
                      onChangeBanner={() => setShowBannerSelector(true)}
                      onRepositionBanner={() => setIsRepositioning(true)}
                      onRemoveBanner={handleRemoveBanner}
                      height="md"
                    />
                  );
                })()}
              </div>
            ) : (
              /* No banner - same height as banner to prevent avatar clipping */
              <div className="h-48 md:h-64 bg-linear-to-r from-primary/10 via-accent/10 to-secondary/10 relative">
                {canEditBanner && (
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity bg-black/20 backdrop-blur-sm">
                    <Button
                      variant="default"
                      size="default"
                      onClick={() => setShowBannerSelector(true)}
                      className="shadow-lg"
                    >
                      Add Banner
                    </Button>
                  </div>
                )}
              </div>
            )}

            {/* Overlapping Avatar - absolutely positioned at bottom of banner, translated down 50% to center on edge */}
            <div className="absolute bottom-0 left-0 right-0 translate-y-1/2 z-10">
              <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
                <div className="flex justify-center">
                  <div className="ring-8 ring-base-100 rounded-full">
                    <Avatar
                      src={group.avatarUrl || undefined}
                      alt={group.name}
                      fallback={group.name.charAt(0)}
                      className="h-32 w-32 border-0! rounded-full"
                    />
                  </div>
                </div>
              </div>
            </div>

          </div>

          {/* Banner Selector Dialog */}
          {canEditBanner && (
            <BannerSelector
              open={showBannerSelector}
              onClose={() => setShowBannerSelector(false)}
              onSelectUnsplash={handleSelectUnsplash}
              onUploadCustom={handleCustomUpload}
            />
          )}
        </section>

        {/* Content Container */}
        <div className="relative w-full bg-base-100 pt-20">
          <div className="mx-auto max-w-5xl">
            {/* Header Bar */}
            <div className="px-4 sm:px-6 lg:px-8 relative">
              {/* Action buttons - absolute positioned top right */}
              <div className="absolute top-0 right-4 sm:right-6 lg:right-8 -mt-16 flex gap-2 z-20">
                {canInvite ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowInviteDialog(true)}
                  >
                    <UserPlus className="h-4 w-4" />
                  </Button>
                ) : (
                  <Tooltip label="Only admins can invite members to this group">
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled
                    >
                      <UserPlus className="h-4 w-4" />
                    </Button>
                  </Tooltip>
                )}
                <Link href={`/groups/${groupId}/settings`}>
                  <Button variant="ghost" size="sm">
                    <Settings className="h-4 w-4" />
                  </Button>
                </Link>
              </div>
              <div className="flex flex-col items-center justify-between gap-4 pb-6">
                <div className="flex-1 text-center">
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <InlineHomePageToggle pageType="group" groupId={groupId} defaultIcon={Users} />
                    <h1 className="text-3xl md:text-4xl font-bold font-heading text-base-content">
                      {(() => {
                        const words = group.name.split(' ');
                        const lastWord = words.pop();
                        return (
                          <>
                            {words.length > 0 && words.join(' ') + ' '}
                            <span className="whitespace-nowrap">{lastWord}<PagePinButton
                              path={`/groups/${groupId}`}
                              title={group.name}
                              className="ml-1 align-[0.125em]"
                            /></span>
                          </>
                        );
                      })()}
                    </h1>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="bg-base-100 border-b border-base-300" role="navigation" aria-label="Group navigation">
          <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
            <ScrollFade className="-mb-px">
              <div className="flex gap-1 whitespace-nowrap">
                <button
                  onClick={() => setActiveMainTab('overview')}
                  className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                    activeMainTab === 'overview'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-base-content/70 hover:text-base-content hover:border-base-300'
                  }`}
                  role="tab"
                  aria-selected={activeMainTab === 'overview'}
                  aria-controls="overview-panel"
                >
                  <Sparkles className="h-4 w-4" />
                  Overview
                </button>
                <button
                  onClick={() => setActiveMainTab('events')}
                  className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                    activeMainTab === 'events'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-base-content/70 hover:text-base-content hover:border-base-300'
                  }`}
                  role="tab"
                  aria-selected={activeMainTab === 'events'}
                  aria-controls="events-panel"
                >
                  <Calendar className="h-4 w-4" />
                  Events
                  {(() => {
                    const totalCount = (events?.length || 0) + (group?.settings?.enableBirthdays ? upcomingBirthdays.length : 0);
                    return totalCount > 0 ? (
                      <Badge className={`badge-sm ${activeMainTab === 'events' ? 'badge-primary' : 'badge-ghost'}`} aria-label={`${totalCount} events`}>{totalCount}</Badge>
                    ) : null;
                  })()}
                </button>
                <button
                  onClick={() => setActiveMainTab('members')}
                  className={`px-4 py-3 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2 cursor-pointer ${
                    activeMainTab === 'members'
                      ? 'border-primary text-primary'
                      : 'border-transparent text-base-content/70 hover:text-base-content hover:border-base-300'
                  }`}
                  role="tab"
                  aria-selected={activeMainTab === 'members'}
                  aria-controls="members-panel"
                >
                  <Users className="h-4 w-4" />
                  Members
                  {members && members.length > 0 && (
                    <Badge className={`badge-sm ${activeMainTab === 'members' ? 'badge-primary' : 'badge-ghost'}`} aria-label={`${members.length} members`}>{members.length}</Badge>
                  )}
                </button>
              </div>
            </ScrollFade>
          </div>
        </nav>

        {/* Tab Content */}
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-8 bg-base-100">
          {/* Overview Tab */}
          {activeMainTab === 'overview' && (
            <div role="tabpanel" id="overview-panel" aria-labelledby="overview-tab">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Feed */}
              <div className="lg:col-span-2 space-y-12">
                {/* Upcoming Events - shows up to 3 upcoming items within 30 days of the first */}
                {(() => {
                  // Filter to only show items within 30 days of the first upcoming item
                  const firstItem = upcomingCalendarItems[0];
                  const displayItems = firstItem
                    ? upcomingCalendarItems
                        .filter((item) => {
                          const daysDiff = Math.ceil(
                            (item.date.getTime() - firstItem.date.getTime()) / (1000 * 60 * 60 * 24)
                          );
                          return daysDiff <= 30;
                        })
                        .slice(0, 3)
                    : [];
                  const itemCount = displayItems.length;

                  if (itemCount === 0) {
                    return (
                      <Card className="border-2 border-dashed border-base-300">
                        <CardContent className="flex flex-col items-center justify-center py-12">
                          <div className="icon-circle-lg mb-3">
                            <Calendar className="h-8 w-8 text-base-content/30" strokeWidth={2.5} />
                          </div>
                          <h3 className="text-lg font-bold text-muted mb-1">No upcoming events</h3>
                          <p className="text-sm text-hint mb-4 max-w-md text-center">
                            {canCreateEvents
                              ? 'Create your first event to start organizing group wishlists.'
                              : 'No events have been created for this group yet.'}
                          </p>
                          {canCreateEvents && (
                            <Button onClick={() => setShowCreateEventDialog(true)} size="sm" className="gap-2">
                              <Plus className="h-4 w-4" />
                              Create Event
                            </Button>
                          )}
                        </CardContent>
                      </Card>
                    );
                  }

                  return (
                    <div className="flex flex-col gap-4">
                      {displayItems.map((item, index) => {
                        // Determine the tag label based on position and date
                        const getTagLabel = () => {
                          if (index === 0) return 'Next Up';
                          const prevItem = displayItems[index - 1];
                          const currentDate = item.date;
                          const prevDate = prevItem.date;
                          // Check if same day (compare year, month, day in UTC)
                          const isSameDay =
                            currentDate.getUTCFullYear() === prevDate.getUTCFullYear() &&
                            currentDate.getUTCMonth() === prevDate.getUTCMonth() &&
                            currentDate.getUTCDate() === prevDate.getUTCDate();
                          return isSameDay ? '...Also...' : '...Then';
                        };
                        const tagLabel = getTagLabel();

                        if (item.type === 'event') {
                          const event = item.data;
                          const isFirst = index === 0;
                          return (
                            <Link key={`event-${event.id}`} href={`/events/${event.id}`}>
                              <Card className={`overflow-hidden bg-gradient-to-br from-accent/10 via-accent/5 to-base-200 border ${isFirst ? 'border-2 border-accent/40' : 'border-accent/30'} hover:shadow-xl hover:shadow-accent/20 hover:-translate-y-1 transition-all duration-300 cursor-pointer group h-full`}>
                                <CardHeader className="bg-gradient-to-r from-accent/20 to-accent/10 border-b border-accent/30 py-3 px-4">
                                  <div className="flex items-start justify-between gap-3">
                                    <div className="flex-1 min-w-0">
                                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-accent/20 border border-accent/30 mb-1.5">
                                        <Sparkles className="h-2.5 w-2.5 text-accent" />
                                        <span className="text-[10px] font-bold text-accent uppercase tracking-wide">{tagLabel}</span>
                                      </div>
                                      <CardTitle className="flex items-center gap-1.5 text-base font-bold group-hover:text-accent transition-colors leading-tight">
                                        {event.icon && <span className="text-lg">{event.icon}</span>}
                                        <span className="truncate">{event.name}</span>
                                        {event.members && event.members.length === 1 && event.members[0].id === session?.user?.id && (
                                          <Badge className="badge-xs badge-accent shrink-0">You</Badge>
                                        )}
                                        {event.listMode === 'SINGLE_SHARED_LIST' && (
                                          <Tooltip label="Collaborative list" position="bottom">
                                            <Users className="h-3.5 w-3.5 text-base-content/40 shrink-0" />
                                          </Tooltip>
                                        )}
                                      </CardTitle>
                                      <CardDescription className="text-accent font-semibold mt-1 text-xs">
                                        <AnimatedCountdown targetDate={new Date(event.startDate)} />
                                      </CardDescription>
                                    </div>
                                    <div className="shrink-0 rounded-lg bg-base-100 shadow py-1.5 text-center border border-accent/30 group-hover:border-accent transition-all duration-300 w-14">
                                      <div className="text-2xl font-black leading-none text-accent">
                                        {new Date(event.startDate).getUTCDate()}
                                      </div>
                                      <div className="text-[10px] font-bold text-accent/80 leading-tight uppercase">
                                        {new Date(event.startDate).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}
                                      </div>
                                    </div>
                                  </div>
                                </CardHeader>
                                <CardContent className="py-3 px-4">
                                  <div className="flex items-center gap-3">
                                    {event.members && event.members.length > 0 && (
                                      <AvatarStack members={event.members} maxVisible={4} size="xs" />
                                    )}
                                    <div className="flex items-center gap-1.5 text-base-content/70 text-xs">
                                      <Gift className="h-3.5 w-3.5 text-accent" />
                                      <span className="font-bold text-accent">{event.wishCount || 0}</span>
                                      <span>{event.wishCount === 1 ? 'gift' : 'gifts'}</span>
                                      {(event.wishCount || 0) > 0 && (
                                        <span className="dib-percentage-badge text-base-content/50">
                                          · {Math.round(((event.dibbedCount || 0) / (event.wishCount || 1)) * 100)}%
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </CardContent>
                                {/* Nested birthdays section */}
                                {item.nestedBirthdays && item.nestedBirthdays.length > 0 && (
                                  <div className="px-4 pb-3 border-t border-accent/20">
                                    <div className="flex items-center gap-1.5 pt-2 pb-1.5">
                                      <Cake className="h-3 w-3 text-accent/60" />
                                      <span className="text-[10px] font-bold text-accent/60 uppercase tracking-wide">Also celebrating</span>
                                    </div>
                                    <div className="flex flex-col">
                                      {item.nestedBirthdays.map((birthday, idx) => (
                                        <NestedBirthdayCard
                                          key={`nested-${birthday.member.user.id}`}
                                          member={birthday.member}
                                          turningAge={birthday.turningAge}
                                          birthdayDisplay={birthday.birthdayDisplay}
                                          eventId={event.id}
                                          isFirst={idx === 0}
                                          isLast={idx === item.nestedBirthdays!.length - 1}
                                          hasPassed={birthday.hasPassed}
                                        />
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </Card>
                            </Link>
                          );
                        } else {
                          // Birthday card (standalone - not linked to any event)
                          const birthday = item.data;
                          const birthdayDate = birthday.nextBirthday;
                          const birthdayHref = birthday.member.user.birthdayWishlistId
                            ? `/wishlists/${birthday.member.user.birthdayWishlistId}`
                            : null;
                          const isFirst = index === 0;

                          const birthdayCard = (
                            <Card className={`overflow-hidden bg-gradient-to-br from-info/10 via-info/5 to-base-200 border ${isFirst ? 'border-2 border-info/40' : 'border-info/30'} hover:shadow-xl hover:shadow-info/20 hover:-translate-y-1 transition-all duration-300 cursor-pointer group h-full`}>
                              <CardHeader className="bg-gradient-to-r from-info/20 to-info/10 border-b border-info/30 py-3 px-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex-1 min-w-0">
                                    <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-info/20 border border-info/30 mb-1.5">
                                      <Cake className="h-2.5 w-2.5 text-info" />
                                      <span className="text-[10px] font-bold text-info uppercase tracking-wide">{tagLabel}</span>
                                    </div>
                                    <CardTitle className="flex items-center gap-1.5 text-base font-bold group-hover:text-info transition-colors leading-tight">
                                      <Cake className="h-5 w-5 text-info shrink-0" />
                                      <span className="truncate">{getPossessive(birthday.member.user.displayName || 'User')} Birthday</span>
                                    </CardTitle>
                                    <CardDescription className="text-info font-semibold mt-1 text-xs">
                                      <AnimatedCountdown targetDate={birthdayDate} />
                                    </CardDescription>
                                  </div>
                                  <div className="shrink-0 rounded-lg bg-base-100 shadow py-1.5 text-center border border-info/30 group-hover:border-info transition-all duration-300 w-14">
                                    <div className="text-2xl font-black leading-none text-info">
                                      {birthdayDate.getUTCDate()}
                                    </div>
                                    <div className="text-[10px] font-bold text-info/80 leading-tight uppercase">
                                      {birthdayDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}
                                    </div>
                                  </div>
                                </div>
                              </CardHeader>
                              <CardContent className="py-3 px-4">
                                <div className="flex items-center gap-3">
                                  <Avatar
                                    src={birthday.member.user.avatarUrl || undefined}
                                    alt={birthday.member.user.displayName}
                                    fallback={birthday.member.user.displayName?.charAt(0) || '?'}
                                    size="sm"
                                    className="h-8 w-8 ring-2 ring-info/20"
                                  />
                                  <div className="flex items-center gap-1.5 text-base-content/70 text-xs">
                                    {birthday.member.user.showAge && (
                                      <>
                                        <span className="font-bold text-info">Turning {birthday.turningAge}</span>
                                        <span className="text-base-content/50">•</span>
                                      </>
                                    )}
                                    <span>
                                      {birthday.daysUntil === 0 ? (
                                        <span className="flex items-center gap-1">
                                          <PartyPopper className="h-3.5 w-3.5 text-info" />
                                          Today!
                                        </span>
                                      ) : birthday.daysUntil === 1 ? 'Tomorrow' : `${birthday.daysUntil} days`}
                                    </span>
                                  </div>
                                </div>
                              </CardContent>
                            </Card>
                          );

                          return birthdayHref ? (
                            <Link key={`birthday-${birthday.member.user.id}`} href={birthdayHref}>{birthdayCard}</Link>
                          ) : (
                            <div key={`birthday-${birthday.member.user.id}`}>{birthdayCard}</div>
                          );
                        }
                      })}
                    </div>
                  );
                })()}

                {/* Activity Timeline */}
                <Card className="overflow-hidden mt-6">
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-lg">
                          <Zap className="h-5 w-5 text-accent" />
                          Recent Activity
                        </CardTitle>
                        <CardDescription className="mt-1">See what your group has been up to</CardDescription>
                      </div>
                      {activity && activity.length > 0 && (
                        <Badge className="badge-accent badge-sm hidden sm:inline-flex">
                          {activity.length} {activity.length === 1 ? 'update' : 'updates'}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4">
                    {activityLoading ? (
                      <div className="space-y-4">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="flex items-start gap-4">
                            <Skeleton className="h-12 w-12 rounded-full shrink-0" />
                            <div className="flex-1">
                              <Skeleton className="mb-2 h-4 w-full" />
                              <Skeleton className="h-3 w-32" />
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : activity && activity.length > 0 ? (
                      <div className="space-y-0">
                        <div className="space-y-4">
                          {activity.map((item) => (
                            <div key={item.id} className="flex items-start gap-4" data-activity-type={item.type}>
                              <Avatar
                                src={item.actor?.avatarUrl || undefined}
                                alt={item.actor?.displayName || 'User'}
                                fallback={item.actor?.displayName?.charAt(0) || '?'}
                                className="h-10 w-10 shrink-0"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm leading-relaxed">
                                  <span className="font-semibold text-base-content">{item.actor?.displayName || 'Someone'}</span>
                                  <span className="text-base-content/60"> {item.action} </span>
                                  {item.wishlistUrl && item.target ? (
                                    <Link href={item.wishlistUrl} className="font-medium text-accent hover:underline">
                                      {item.target}
                                    </Link>
                                  ) : item.target ? (
                                    <span className="font-medium text-accent">{item.target}</span>
                                  ) : null}
                                </p>
                                <p className="text-xs text-base-content/50 mt-1">
                                  {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                        {hasMoreActivity && (
                          <div className="pt-4 border-t border-base-300 mt-3">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={handleLoadMoreActivity}
                              disabled={isLoadingMore}
                              className="w-full"
                            >
                              {isLoadingMore ? (
                                <>
                                  <span className="loading loading-spinner loading-sm mr-2" />
                                  Loading...
                                </>
                              ) : (
                                'Load more activity'
                              )}
                            </Button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <div className="icon-circle-md mb-4">
                          <Zap className="h-8 w-8 text-faint" />
                        </div>
                        <p className="text-base font-medium text-muted mb-2">No recent activity</p>
                        <p className="text-sm text-disabled max-w-sm mx-auto">
                          Activity will appear here as members interact with wishlists.
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Sidebar */}
              <div className="space-y-6">
                {/* About Widget */}
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Users className="h-5 w-5 text-info" />
                      About
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {group.description ? (
                      <p className="text-sm text-muted leading-relaxed">{group.description}</p>
                    ) : (
                      <div className="text-center py-6">
                        <div className="icon-circle-sm mb-3">
                          <Users className="h-6 w-6 text-disabled" />
                        </div>
                        <p className="text-sm font-medium text-muted mb-1">No description yet</p>
                        <p className="text-xs text-disabled">
                          {isAdmin ? 'Add one in settings to tell members about this group.' : 'The group description will appear here.'}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Birthdays Widget */}
                {group.settings?.enableBirthdays && (
                  <Card className="bg-gradient-to-br from-info/5 via-base-200 to-base-200 border-info/20">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Cake className="h-5 w-5 text-info" />
                        Upcoming Birthdays
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {upcomingBirthdays.length > 0 ? (
                        <div className="space-y-2">
                          {upcomingBirthdays.map(({ member, daysUntil, turningAge, birthdayDisplay }) => {
                            const birthdayHref = member.user.birthdayWishlistId
                              ? `/wishlists/${member.user.birthdayWishlistId}`
                              : null;
                            const content = (
                              <>
                                <Avatar
                                  src={member.user.avatarUrl || undefined}
                                  alt={member.user.displayName}
                                  fallback={member.user.displayName?.charAt(0) || '?'}
                                  size="sm"
                                  className="h-9 w-9 ring-2 ring-info/20"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-sm text-base-content truncate">
                                    {member.user.displayName}
                                    {member.user.showAge && (
                                      <span className="font-normal text-base-content/50 ml-1">
                                        turns {turningAge}
                                      </span>
                                    )}
                                  </p>
                                  <p className="text-xs text-base-content/60 mt-0.5">
                                    {daysUntil === 0 && <PartyPopper className="inline h-3 w-3 mr-1 text-info" />}
                                    {birthdayDisplay}
                                    <span className="mx-1.5 text-base-content/30">•</span>
                                    <span className="font-medium text-info">
                                      {daysUntil === 0 ? 'Today!' : daysUntil === 1 ? 'Tomorrow' : `${daysUntil} days`}
                                    </span>
                                  </p>
                                </div>
                              </>
                            );
                            return birthdayHref ? (
                              <Link
                                key={member.id}
                                href={birthdayHref}
                                className="flex items-center gap-3 p-2.5 rounded-lg border border-base-300 bg-base-100 hover:border-info/40 hover:bg-info/5 transition-colors"
                              >
                                {content}
                              </Link>
                            ) : (
                              <div key={member.id} className="flex items-center gap-3 p-2.5 rounded-lg border border-base-300 bg-base-100">
                                {content}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <div className="icon-circle-sm mb-3">
                            <Cake className="h-6 w-6 text-disabled" />
                          </div>
                          <p className="text-sm font-medium text-muted mb-1">No upcoming birthdays</p>
                          <p className="text-xs text-disabled">No birthdays in the next 90 days.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
            </div>
          )}

          {/* Events Tab */}
          {activeMainTab === 'events' && (
            <div role="tabpanel" id="events-panel" aria-labelledby="events-tab">
              <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="icon-box-md bg-accent/10">
                    <Calendar className="h-6 w-6 text-accent" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold font-heading text-base-content">Events</h2>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  {canCreateEvents && (
                    <Button onClick={() => setShowCreateEventDialog(true)} className="gap-2 flex-1 sm:flex-none">
                      <Plus className="h-4 w-4" />
                      <span>Create Event</span>
                    </Button>
                  )}
                  {((activeEventTab === 'upcoming' && upcomingCalendarItems.length > 6) ||
                    (activeEventTab === 'past' && pastEvents.length > 6)) && (
                    <Button
                      variant="outline"
                      onClick={() => setShowAllEvents(!showAllEvents)}
                      className="flex-1 sm:flex-none"
                    >
                      {showAllEvents ? 'Show Less' : 'View All'}
                    </Button>
                  )}
                </div>
              </div>

              {/* Upcoming/Past Sub-Tabs */}
              {!eventsLoading && (upcomingCalendarItems.length > 0 || pastEvents.length > 0) && (
                <div className="mb-6 flex gap-2 border-b border-base-300" role="tablist" aria-label="Event filters">
                  <button
                    onClick={() => {
                      setActiveEventTab('upcoming');
                      setShowAllEvents(false);
                    }}
                    className={`relative px-4 py-3 text-sm font-semibold tracking-wide transition-colors ${
                      activeEventTab === 'upcoming'
                        ? 'text-primary cursor-pointer'
                        : upcomingCalendarItems.length === 0
                        ? 'text-base-content/60/50 cursor-not-allowed'
                        : 'text-base-content/60 hover:text-base-content cursor-pointer'
                    }`}
                    role="tab"
                    aria-selected={activeEventTab === 'upcoming'}
                    aria-controls="upcoming-events"
                    disabled={upcomingCalendarItems.length === 0}
                  >
                    Upcoming
                    {upcomingCalendarItems.length > 0 && (
                      <Badge className="ml-2 bg-primary/15 text-primary border-primary/30" aria-label={`${upcomingCalendarItems.length} upcoming items`}>
                        {upcomingCalendarItems.length}
                      </Badge>
                    )}
                    {activeEventTab === 'upcoming' && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" aria-hidden="true" />
                    )}
                  </button>
                  <button
                    onClick={() => {
                      setActiveEventTab('past');
                      setShowAllEvents(false);
                    }}
                    className={`relative px-4 py-3 text-sm font-semibold tracking-wide transition-colors ${
                      activeEventTab === 'past'
                        ? 'text-primary cursor-pointer'
                        : pastEvents.length === 0
                        ? 'text-base-content/60/50 cursor-not-allowed'
                        : 'text-base-content/60 hover:text-base-content cursor-pointer'
                    }`}
                    role="tab"
                    aria-selected={activeEventTab === 'past'}
                    aria-controls="past-events"
                    disabled={pastEvents.length === 0}
                  >
                    Past
                    {pastEvents.length > 0 && (
                      <Badge className="ml-2 bg-base-200 text-base-content/60 border-base-300" aria-label={`${pastEvents.length} past events`}>
                        {pastEvents.length}
                      </Badge>
                    )}
                    {activeEventTab === 'past' && (
                      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" aria-hidden="true" />
                    )}
                  </button>
                </div>
              )}

              {/* Events Loading/Content */}
              {eventsLoading ? (
                <div className="flex flex-col gap-4">
                  {[...Array(3)].map((_, i) => (
                    <Card key={i}>
                      <CardHeader>
                        <Skeleton className="h-6 w-[180px] mb-2" />
                        <Skeleton className="h-4 w-[140px]" />
                      </CardHeader>
                      <CardContent>
                        <Skeleton className="h-10 w-full" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : activeEventTab === 'upcoming' ? (
                upcomingCalendarItems.length > 0 ? (
                  <div className="flex flex-col gap-4">
                    {(showAllEvents ? upcomingCalendarItems : upcomingCalendarItems.slice(0, 6)).map((item, index) => {
                      if (item.type === 'event') {
                        const event = item.data;
                        const eventDate = new Date(event.startDate);
                        const month = eventDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
                        const day = eventDate.getUTCDate();
                        const fullYear = eventDate.getUTCFullYear();
                        const year = fullYear.toString().slice(-2);
                        const isCurrentYear = fullYear === new Date().getFullYear();

                        return (
                          <Link key={`event-${event.id}`} href={`/events/${event.id}`}>
                            <Card className="p-0 overflow-hidden flex flex-col h-full bg-accent/5 border-accent/30 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer">
                              <div className="bg-accent/10 border-b border-accent/30 px-6 py-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex flex-col gap-2 flex-1">
                                    <div className="flex items-center gap-2">
                                      {event.icon ? (
                                        <span className="text-2xl">{event.icon}</span>
                                      ) : (
                                        <PartyPopper className="h-6 w-6 text-accent" />
                                      )}
                                      <h3 className="text-lg font-bold leading-tight font-heading text-base-content">
                                        {event.name}
                                      </h3>
                                      {event.listMode === 'SINGLE_SHARED_LIST' && (
                                        <Tooltip label="Collaborative list" position="bottom">
                                          <Users className="h-4 w-4 text-base-content/40" />
                                        </Tooltip>
                                      )}
                                    </div>
                                    <div className="text-xs font-semibold text-accent">
                                      <AnimatedCountdown targetDate={eventDate} />
                                    </div>
                                  </div>
                                  <div className="rounded-lg bg-base-100/60 px-3 py-2 text-center border border-base-300 min-w-14">
                                    <div className="text-3xl font-black leading-none text-accent">{day}</div>
                                    <div className="text-xs font-semibold text-base-content/60 leading-tight">
                                      {month}{!isCurrentYear && ` '${year}`}
                                    </div>
                                  </div>
                                </div>
                              </div>
                              <div className="flex-1 px-6 py-4">
                                <div className="flex items-center gap-3">
                                  {event.members && event.members.length > 0 && (
                                    <AvatarStack members={event.members} maxVisible={4} size="xs" />
                                  )}
                                  <div className="flex items-center gap-2 text-base-content/70">
                                    <Gift className="h-4 w-4 text-accent" />
                                    <span className="font-bold text-accent">{event.wishCount || 0}</span>
                                    <span className="text-sm">{event.wishCount === 1 ? 'gift' : 'gifts'}</span>
                                    {(event.wishCount || 0) > 0 && (
                                      <span className="dib-percentage-badge text-base-content/50 text-sm">
                                        · {Math.round(((event.dibbedCount || 0) / (event.wishCount || 1)) * 100)}% dibbed
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                              {/* Nested birthdays section */}
                              {item.nestedBirthdays && item.nestedBirthdays.length > 0 && (
                                <div className="px-6 pb-4 border-t border-accent/20">
                                  <div className="flex items-center gap-1.5 pt-3 pb-1.5">
                                    <Cake className="h-3 w-3 text-accent/60" />
                                    <span className="text-[10px] font-bold text-accent/60 uppercase tracking-wide">Also celebrating</span>
                                  </div>
                                  <div className="flex flex-col">
                                    {item.nestedBirthdays.map((birthday, idx) => (
                                      <NestedBirthdayCard
                                        key={`nested-events-${birthday.member.user.id}`}
                                        member={birthday.member}
                                        turningAge={birthday.turningAge}
                                        birthdayDisplay={birthday.birthdayDisplay}
                                        eventId={event.id}
                                        isFirst={idx === 0}
                                        isLast={idx === item.nestedBirthdays!.length - 1}
                                        hasPassed={birthday.hasPassed}
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}
                            </Card>
                          </Link>
                        );
                      } else {
                        // Birthday item (standalone - not linked to any event)
                        const birthday = item.data;
                        const birthdayDate = birthday.nextBirthday;
                        // Use UTC to match how birthDate is stored
                        const month = birthdayDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
                        const day = birthdayDate.getUTCDate();
                        const fullYear = birthdayDate.getUTCFullYear();
                        const year = fullYear.toString().slice(-2);
                        const isCurrentYear = fullYear === new Date().getFullYear();

                        // Link to birthday wishlist if available, otherwise just show the card without a link
                        const birthdayHref = birthday.member.user.birthdayWishlistId
                          ? `/wishlists/${birthday.member.user.birthdayWishlistId}`
                          : null;

                        const cardContent = (
                            <Card className="p-0 overflow-hidden flex flex-col h-full bg-info/5 border-info/30 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer">
                              <div className="bg-info/10 border-b border-info/30 px-6 py-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="flex flex-col gap-2 flex-1">
                                    <div className="flex items-center gap-2">
                                      <Cake className="h-6 w-6 text-info" />
                                      <h3 className="text-lg font-bold leading-tight font-heading text-base-content">
                                        {getPossessive(birthday.member.user.displayName || 'User')} Birthday
                                      </h3>
                                    </div>
                                    <div className="text-xs font-semibold text-info">
                                      <AnimatedCountdown targetDate={birthdayDate} />
                                    </div>
                                  </div>
                                  <div className="rounded-lg bg-base-100/60 px-3 py-2 text-center border border-base-300 min-w-14">
                                    <div className="text-3xl font-black leading-none text-info">{day}</div>
                                    <div className="text-xs font-semibold text-base-content/60 leading-tight">
                                      {month}{!isCurrentYear && ` '${year}`}
                                    </div>
                                  </div>
                                </div>
                              </div>
                              <div className="flex-1 px-6 py-4">
                                <div className="flex items-center gap-3">
                                  <Avatar
                                    src={birthday.member.user.avatarUrl || undefined}
                                    alt={birthday.member.user.displayName}
                                    fallback={birthday.member.user.displayName?.charAt(0) || '?'}
                                    size="sm"
                                    className="h-8 w-8 ring-2 ring-info/20"
                                  />
                                  <div className="flex items-center gap-2 text-base-content/70">
                                    {birthday.member.user.showAge && (
                                      <>
                                        <span className="font-bold text-info">Turning {birthday.turningAge}</span>
                                        <span className="text-base-content/50">•</span>
                                      </>
                                    )}
                                    <span className="text-sm">
                                      {birthday.daysUntil === 0 ? 'Today!' : birthday.daysUntil === 1 ? 'Tomorrow' : `In ${birthday.daysUntil} days`}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </Card>
                        );

                        return birthdayHref ? (
                          <Link key={`birthday-${birthday.member.user.id}`} href={birthdayHref}>
                            {cardContent}
                          </Link>
                        ) : (
                          <div key={`birthday-${birthday.member.user.id}`}>{cardContent}</div>
                        );
                      }
                    })}
                  </div>
                ) : (
                  <Empty
                    icon={Calendar}
                    title="No upcoming events"
                    description={canCreateEvents
                      ? 'Create your first event to start organizing group wishlists.'
                      : 'No events have been created for this group yet.'}
                    action={canCreateEvents ? {
                      label: 'Create Event',
                      onClick: () => setShowCreateEventDialog(true),
                    } : undefined}
                  />
                )
              ) : (
                pastEvents.length > 0 ? (
                  <div className="flex flex-col gap-4">
                    {(showAllEvents ? pastEvents : pastEvents.slice(0, 6)).map((event) => {
                      const eventDate = new Date(event.startDate);
                      const month = eventDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' });
                      const day = eventDate.getUTCDate();
                      const fullYear = eventDate.getUTCFullYear();
                      const year = fullYear.toString().slice(-2);
                      const isCurrentYear = fullYear === new Date().getFullYear();

                      return (
                        <Link key={event.id} href={`/events/${event.id}`}>
                          <Card className="p-0 overflow-hidden flex flex-col h-full bg-neutral/20 border-neutral/40 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer opacity-75">
                            <div className="bg-neutral/10 border-b border-neutral/40 px-6 py-4">
                              <div className="flex items-start justify-between gap-3">
                                <div className="flex flex-col gap-2 flex-1">
                                  <div className="flex items-center gap-2">
                                    {event.icon ? (
                                      <span className="text-2xl opacity-60">{event.icon}</span>
                                    ) : (
                                      <PartyPopper className="h-6 w-6 text-base-content/60" />
                                    )}
                                    <h3 className="text-lg font-bold leading-tight font-heading text-base-content opacity-80">
                                      {event.name}
                                    </h3>
                                    {event.listMode === 'SINGLE_SHARED_LIST' && (
                                      <Tooltip label="Collaborative list" position="bottom">
                                        <Users className="h-4 w-4 text-base-content/30" />
                                      </Tooltip>
                                    )}
                                  </div>
                                  <div className="text-xs font-semibold text-base-content/60 opacity-70">
                                    <AnimatedCountdown targetDate={eventDate} />
                                  </div>
                                </div>
                                <div className="rounded-lg bg-base-100/60 px-3 py-2 text-center border border-base-300 min-w-14">
                                  <div className="text-3xl font-black leading-none text-base-content/60 opacity-60">{day}</div>
                                  <div className="text-xs font-semibold text-base-content/60/60 leading-tight">
                                    {month}{!isCurrentYear && ` '${year}`}
                                  </div>
                                </div>
                              </div>
                            </div>
                            <div className="flex-1 px-6 py-4">
                              <div className="flex items-center gap-3">
                                {event.members && event.members.length > 0 && (
                                  <AvatarStack members={event.members} maxVisible={4} size="xs" />
                                )}
                                <div className="flex items-center gap-2 text-base-content/50">
                                  <Gift className="h-4 w-4" />
                                  <span className="font-bold">{event.wishCount || 0}</span>
                                  <span className="text-sm">{event.wishCount === 1 ? 'gift' : 'gifts'}</span>
                                  {(event.wishCount || 0) > 0 && (
                                    <span className="dib-percentage-badge text-sm">
                                      · {Math.round(((event.dibbedCount || 0) / (event.wishCount || 1)) * 100)}% dibbed
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </Card>
                        </Link>
                      );
                    })}
                  </div>
                ) : (
                  <Empty icon={Calendar} title="No past events" description="Past events will appear here." />
                )
              )}
            </div>
          )}

          {/* Members Tab */}
          {activeMainTab === 'members' && (
            <div role="tabpanel" id="members-panel" aria-labelledby="members-tab">
              <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="icon-box-md bg-primary/10">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold font-heading text-base-content">Group Members</h2>
                </div>
              </div>

              {/* Search Bar */}
              <div className="mb-6">
                <Input
                  type="text"
                  placeholder="Search members..."
                  value={memberSearchQuery}
                  onChange={(e) => setMemberSearchQuery(e.target.value)}
                  leftIcon={<Search className="h-5 w-5 text-base-content/60" />}
                />
                {memberSearchQuery && (
                  <p className="text-sm text-base-content/60 mt-2">
                    Showing {filteredMembers.length} of {members?.length || 0} members
                  </p>
                )}
              </div>

              {/* Members Grid */}
              {membersLoading ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {[...Array(6)].map((_, i) => (
                    <div key={i} className="flex flex-col items-center gap-3">
                      <Skeleton className="h-24 w-24 rounded-full" />
                      <Skeleton className="h-4 w-20" />
                      <Skeleton className="h-3 w-16" />
                    </div>
                  ))}
                </div>
              ) : filteredMembers && filteredMembers.length > 0 ? (
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                  {filteredMembers.map((member, index) => {
                    const colors = [
                      'border-primary',
                      'border-secondary',
                      'border-accent',
                      'border-info',
                      'border-success',
                    ];
                    const gradients = [
                      'from-primary/5',
                      'from-secondary/5',
                      'from-accent/5',
                      'from-info/5',
                      'from-success/5',
                    ];
                    const colorClass = colors[index % colors.length];
                    const gradientClass = gradients[index % gradients.length];

                    const getRoleIcon = () => {
                      if (member.isSuperAdmin) {
                        return (
                          <Tooltip label="Group Owner" position="top">
                            <Crown className="h-4 w-4 text-warning" />
                          </Tooltip>
                        );
                      } else if (member.role === 'ADMIN') {
                        return (
                          <Tooltip label="Group Admin" position="top">
                            <Star className="h-4 w-4 text-info" />
                          </Tooltip>
                        );
                      } else {
                        return (
                          <Tooltip label="Group Member" position="top">
                            <Sparkles className="h-4 w-4 text-accent" />
                          </Tooltip>
                        );
                      }
                    };

                    return (
                      <Card key={member.id} className={`border-l-4 ${colorClass} bg-gradient-to-br ${gradientClass} via-base-200 to-base-200 h-full`}>
                        <CardContent className="flex flex-col items-center p-4 h-full">
                          <div className="relative mb-3">
                            <Avatar
                              src={member.user.avatarUrl || undefined}
                              alt={member.user.displayName}
                              fallback={member.user.displayName?.charAt(0) || '?'}
                              size="lg"
                              className="h-20 w-20 border-2! border-base-300"
                            />
                            <div className="absolute -bottom-1 -right-1 bg-base-100 border-2 border-base-300 rounded-full p-1.5">
                              {getRoleIcon()}
                            </div>
                          </div>
                          <div className="text-center w-full">
                            <p className="font-bold text-sm text-base-content line-clamp-2 leading-tight mb-1">
                              {member.user.displayName}
                            </p>
                            <p className="text-xs font-semibold text-base-content/60 uppercase tracking-wide">
                              {member.isSuperAdmin ? 'Owner' : member.role === 'ADMIN' ? 'Admin' : 'Member'}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <Empty
                  icon={Users}
                  title={memberSearchQuery ? "No members found" : "No members yet"}
                  description={memberSearchQuery ? "Try a different search query." : "Invite members to start building your group."}
                />
              )}
            </div>
          )}
        </div>

        {/* Mobile FAB */}
        <div className="lg:hidden fixed bottom-6 right-6 z-50">
          <div className="dropdown dropdown-top dropdown-end">
            <label
              tabIndex={0}
              role="button"
              aria-label="Quick actions"
              className="btn btn-primary btn-circle btn-lg shadow-xl"
            >
              <Plus className="w-6 h-6" />
            </label>
            <ul tabIndex={0} className="dropdown-content menu bg-base-100 rounded-box shadow-xl p-2 w-52 mb-2">
              {canCreateEvents && (
                <li>
                  <button onClick={() => setShowCreateEventDialog(true)} className="gap-2">
                    <Calendar className="h-4 w-4" />
                    Create Event
                  </button>
                </li>
              )}
              <li>
                {canInvite ? (
                  <button
                    onClick={() => setShowInviteDialog(true)}
                    className="gap-2"
                  >
                    <UserPlus className="h-4 w-4" />
                    Invite Members
                  </button>
                ) : (
                  <Tooltip label="Only admins can invite members" position="left">
                    <button
                      className="gap-2 opacity-50 cursor-not-allowed"
                      disabled
                    >
                      <UserPlus className="h-4 w-4" />
                      Invite Members
                    </button>
                  </Tooltip>
                )}
              </li>
            </ul>
          </div>
        </div>

        {/* Create Event Modal */}
        <Modal
            opened={showCreateEventDialog}
            onClose={() => {
              setShowCreateEventDialog(false);
              setNewEventIcon('');
              setEventMembershipMode('ALL_MEMBERS');
              setEventListMode('ONE_LIST_PER_MEMBER');
              setSelectedUserIds([]);
              setSelectedCollaboratorIds([]);
            }}
            title="Create New Event"
            size="lg"
          >
            <div className="space-y-4">
              <p className="mb-4 text-sm text-base-content/60">
                Create an event like &quot;Christmas 2025&quot; or &quot;Secret Santa&quot;
              </p>
              <div className="space-y-2">
                <Label className="font-medium text-base-content">Event Name</Label>
                <EventNameInput
                  eventName={newEventName}
                  onEventNameChange={setNewEventName}
                  eventIcon={newEventIcon}
                  onEventIconChange={setNewEventIcon}
                  placeholder="e.g., Christmas 2025"
                  id="eventName"
                />
              </div>
              <div>
                <Label htmlFor="eventDescription">Description (Optional)</Label>
                <Textarea
                  id="eventDescription"
                  value={newEventDescription}
                  onChange={(e) => setNewEventDescription(e.target.value)}
                  placeholder="Add details about the event..."
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="eventStartDate">Start Date</Label>
                <Input
                  type="date"
                  id="eventStartDate"
                  value={newEventStartDate}
                  onChange={(e) => setNewEventStartDate(e.target.value)}
                  className="w-full"
                />
              </div>
              <div>
                <Label htmlFor="eventEndDate">End Date (Optional)</Label>
                <Input
                  type="date"
                  id="eventEndDate"
                  value={newEventEndDate}
                  onChange={(e) => setNewEventEndDate(e.target.value)}
                  min={newEventStartDate || undefined}
                  className="w-full"
                />
                <p className="text-xs text-base-content/60 mt-1">
                  Leave blank for single-day events
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <Label>List Mode</Label>
                <Radio.Group
                  value={eventListMode}
                  onValueChange={(value) => {
                    setEventListMode(value as 'ONE_LIST_PER_MEMBER' | 'SINGLE_SHARED_LIST');
                    // Reset membership mode when switching to single shared list
                    if (value === 'SINGLE_SHARED_LIST') {
                      setEventMembershipMode('ALL_MEMBERS');
                      setSelectedUserIds([]);
                    }
                  }}
                >
                  <div className="space-y-2">
                    <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg border border-base-300 hover:bg-base-200/50 transition-colors">
                      <Radio
                        value="ONE_LIST_PER_MEMBER"
                        checked={eventListMode === 'ONE_LIST_PER_MEMBER'}
                        onChange={(e) => setEventListMode(e.target.value as 'ONE_LIST_PER_MEMBER' | 'SINGLE_SHARED_LIST')}
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-base-content">One list per member</div>
                        <div className="text-xs text-base-content/60">Each member has their own wishlist for this event</div>
                      </div>
                    </label>
                    <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg border border-base-300 hover:bg-base-200/50 transition-colors">
                      <Radio
                        value="SINGLE_SHARED_LIST"
                        checked={eventListMode === 'SINGLE_SHARED_LIST'}
                        onChange={(e) => setEventListMode(e.target.value as 'ONE_LIST_PER_MEMBER' | 'SINGLE_SHARED_LIST')}
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-base-content">Single shared list</div>
                        <div className="text-xs text-base-content/60">One collaborative list that you and selected members can edit together</div>
                      </div>
                    </label>
                  </div>
                </Radio.Group>
              </div>

              {eventListMode === 'ONE_LIST_PER_MEMBER' && (
              <div className="space-y-3 pt-2">
                <Label>Who should have a wishlist for this event?</Label>
                <Radio.Group
                  value={eventMembershipMode}
                  onValueChange={(value) => setEventMembershipMode(value as 'ALL_MEMBERS' | 'SELECTED_USERS')}
                >
                  <div className="space-y-2">
                    <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg border border-base-300 hover:bg-base-200/50 transition-colors">
                      <Radio
                        value="ALL_MEMBERS"
                        checked={eventMembershipMode === 'ALL_MEMBERS'}
                        onChange={(e) => setEventMembershipMode(e.target.value as 'ALL_MEMBERS' | 'SELECTED_USERS')}
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-base-content">All group members (current and future)</div>
                        <div className="text-xs text-base-content/60">New members who join later will automatically get a wishlist</div>
                      </div>
                    </label>
                    <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg border border-base-300 hover:bg-base-200/50 transition-colors">
                      <Radio
                        value="SELECTED_USERS"
                        checked={eventMembershipMode === 'SELECTED_USERS'}
                        onChange={(e) => setEventMembershipMode(e.target.value as 'ALL_MEMBERS' | 'SELECTED_USERS')}
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-base-content">Selected members only</div>
                        <div className="text-xs text-base-content/60">You choose which members get wishlists (can add/remove anytime)</div>
                      </div>
                    </label>
                  </div>
                </Radio.Group>
              </div>
              )}

              {eventListMode === 'ONE_LIST_PER_MEMBER' && eventMembershipMode === 'SELECTED_USERS' && (
                <div className="space-y-3 pt-2 border-t border-base-300">
                  <Label>Select Members (Optional - can add later)</Label>
                  {members && members.length > 0 ? (
                    <>
                      <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-base-300 p-3 scrollbar-none">
                        {members.map((member: any) => (
                          <Checkbox
                            key={member.user.id}
                            checked={selectedUserIds.includes(member.user.id)}
                            onChange={(e) => {
                              if (e.currentTarget.checked) {
                                setSelectedUserIds([...selectedUserIds, member.user.id]);
                              } else {
                                setSelectedUserIds(selectedUserIds.filter(id => id !== member.user.id));
                              }
                            }}
                            label={
                              <div className="flex items-center gap-2">
                                <Avatar
                                  src={member.user.avatarUrl}
                                  alt={member.user.displayName}
                                  size="sm"
                                  className="h-6 w-6"
                                />
                                <span className="text-sm text-base-content">
                                  {member.user.displayName}
                                </span>
                              </div>
                            }
                          />
                        ))}
                      </div>
                      {selectedUserIds.length > 0 && (
                        <p className="text-xs text-base-content/60">
                          {selectedUserIds.length} member{selectedUserIds.length !== 1 ? 's' : ''} selected
                        </p>
                      )}
                    </>
                  ) : (
                    <div className="rounded-lg border border-base-300 p-4 text-center">
                      <p className="text-sm text-base-content/60">No group members yet</p>
                      <p className="text-xs text-base-content/40 mt-1">
                        Invite people to this group first, then you can add them to this event
                      </p>
                    </div>
                  )}
                </div>
              )}

              {eventListMode === 'SINGLE_SHARED_LIST' && (
                <div className="space-y-3 pt-2 border-t border-base-300">
                  <Label>Select Collaborators (Optional - can add later)</Label>
                  <p className="text-xs text-base-content/60">
                    You&apos;ll be the list owner. Select other group members who can add, edit, and organize items on the shared list.
                  </p>
                  {(() => {
                    const otherMembers = members?.filter((member: any) => member.user.id !== session?.user?.id) ?? [];
                    return otherMembers.length > 0 ? (
                      <>
                        <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-base-300 p-3 scrollbar-none">
                          {otherMembers.map((member: any) => (
                            <Checkbox
                              key={member.user.id}
                              checked={selectedCollaboratorIds.includes(member.user.id)}
                              onChange={(e) => {
                                if (e.currentTarget.checked) {
                                  setSelectedCollaboratorIds([...selectedCollaboratorIds, member.user.id]);
                                } else {
                                  setSelectedCollaboratorIds(selectedCollaboratorIds.filter(id => id !== member.user.id));
                                }
                              }}
                              label={
                                <div className="flex items-center gap-2">
                                  <Avatar
                                    src={member.user.avatarUrl}
                                    alt={member.user.displayName}
                                    size="sm"
                                    className="h-6 w-6"
                                  />
                                  <span className="text-sm text-base-content">
                                    {member.user.displayName}
                                  </span>
                                </div>
                              }
                            />
                          ))}
                        </div>
                        {selectedCollaboratorIds.length > 0 && (
                          <p className="text-xs text-base-content/60">
                            {selectedCollaboratorIds.length} collaborator{selectedCollaboratorIds.length !== 1 ? 's' : ''} selected
                          </p>
                        )}
                      </>
                    ) : (
                      <div className="rounded-lg border border-base-300 p-4 text-center">
                        <p className="text-sm text-base-content/60">No other group members yet</p>
                        <p className="text-xs text-base-content/40 mt-1">
                          Invite people to this group first, then you can add them as collaborators
                        </p>
                      </div>
                    );
                  })()}
                </div>
              )}

              <div className="mt-6 flex justify-end gap-2">
                <Button variant="outline" onClick={() => {
                  setShowCreateEventDialog(false);
                  setEventMembershipMode('ALL_MEMBERS');
                  setEventListMode('ONE_LIST_PER_MEMBER');
                  setSelectedUserIds([]);
                  setSelectedCollaboratorIds([]);
                }}>
                  Cancel
                </Button>
                <Button
                  onClick={handleCreateEvent}
                  disabled={!newEventName.trim() || !newEventStartDate}
                >
                  Create Event
                </Button>
              </div>
            </div>
        </Modal>

        {/* Invite Members Dialog */}
        <InviteMembersDialog
          opened={showInviteDialog}
          onClose={() => setShowInviteDialog(false)}
          groupId={groupId}
          groupName={group?.name || ''}
        />
      </div>
    </AppLayout>
  );
}
