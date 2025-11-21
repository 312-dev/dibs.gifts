'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { InviteMembersDialog } from '@/shared/components/InviteMembersDialog';
import { BannerDisplay } from '@/shared/components/BannerDisplay';
import { BannerInlineEditor } from '@/shared/components/BannerInlineEditor';
import { BannerSelector } from '@/shared/components/BannerSelector';
import { AvatarUploadDialog } from '@/shared/components/AvatarUploadDialog';
import { EventCard } from '@/shared/components/EventCard';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import { EventNameInput } from '@/shared/components/EventNameInput';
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
  Tabs,
  Radio,
  Checkbox,
  Tooltip,
  Badge,
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useParams, useRouter } from 'next/navigation';
import { useState, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import {
  Calendar,
  Cake,
  Clock,
  Crown,
  Gamepad2,
  Gift,
  List,
  PartyPopper,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

interface EventWithStats {
  id: string;
  name: string;
  icon?: string | null;
  startDate: Date;
  endDate?: Date | null;
  listCount?: number;
  wishCount?: number;
  members?: Array<{
    id: string;
    displayName: string | null;
    email: string;
    avatarUrl: string | null;
  }>;
}

// Helper Functions
function getNextEvent(events: EventWithStats[] | undefined): EventWithStats | null {
  if (!events) return null;
  const now = new Date();
  const upcoming = events.filter((e) => new Date(e.startDate) >= now);
  return (
    upcoming.sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())[0] || null
  );
}

function getUpcomingBirthdays(members: any[] | undefined, days = 30) {
  if (!members) return [];
  const now = new Date();
  return members
    .filter((m) => m.user.birthDate)
    .map((m) => {
      const birthDate = new Date(m.user.birthDate!);
      const thisYear = new Date(now.getFullYear(), birthDate.getMonth(), birthDate.getDate());
      const nextYear = new Date(now.getFullYear() + 1, birthDate.getMonth(), birthDate.getDate());
      const next = thisYear >= now ? thisYear : nextYear;
      const daysUntil = Math.ceil((next.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      return { member: m, daysUntil };
    })
    .filter((x) => x.daysUntil <= days)
    .sort((a, b) => a.daysUntil - b.daysUntil);
}

function filterMembers(members: any[] | undefined, query: string) {
  if (!members) return [];
  const lower = query.toLowerCase().trim();
  if (!lower) return members;
  return members.filter(
    (m) =>
      m.user.displayName?.toLowerCase().includes(lower) ||
      m.user.email?.toLowerCase().includes(lower)
  );
}

function getAdminMembers(members: any[] | undefined) {
  if (!members) return [];
  const admins = members.filter((m) => m.role === 'ADMIN' || m.isSuperAdmin);
  return admins.sort((a, b) => {
    if (a.isSuperAdmin) return -1;
    if (b.isSuperAdmin) return 1;
    return 0;
  });
}

export default function GroupDetailPage() {
  const params = useParams();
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
  const { data: activityData, isLoading: activityLoading } = trpc.group.getRecentActivity.useQuery({ groupId, limit: 5 });

  // Cast events to the proper type
  const events = eventsData as EventWithStats[] | undefined;
  const activity = activityData as any[] | undefined;
  const createEvent = trpc.event.create.useMutation();

  const [showCreateEventDialog, setShowCreateEventDialog] = useState(false);
  const [showInviteDialog, setShowInviteDialog] = useState(false);
  const [newEventName, setNewEventName] = useState('');
  const [newEventDescription, setNewEventDescription] = useState('');
  const [newEventIcon, setNewEventIcon] = useState('');
  const [newEventStartDate, setNewEventStartDate] = useState<Date | undefined>(undefined);
  const [newEventEndDate, setNewEventEndDate] = useState<Date | undefined>(undefined);
  const [eventMembershipMode, setEventMembershipMode] = useState<'ALL_MEMBERS' | 'SELECTED_USERS'>('ALL_MEMBERS');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [isRepositioning, setIsRepositioning] = useState(false);
  const [showBannerSelector, setShowBannerSelector] = useState(false);
  const [showCustomUpload, setShowCustomUpload] = useState(false);
  const [activeMainTab, setActiveMainTab] = useState<'overview' | 'events' | 'members'>('overview');
  const [activeEventTab, setActiveEventTab] = useState<'upcoming' | 'past'>('upcoming');
  const [showAllEvents, setShowAllEvents] = useState(false);
  const [memberSearchQuery, setMemberSearchQuery] = useState('');

  // Check if current user is admin or super admin
  const { data: myMemberships } = trpc.group.list.useQuery();
  const currentMembership = myMemberships?.find((m) => m.group.id === groupId);
  const isAdmin = currentMembership?.role === 'ADMIN';
  const isSuperAdmin = session?.user?.id === group?.superAdmin?.id;

  // Memoized computed values
  const nextEvent = useMemo(() => getNextEvent(events), [events]);
  const upcomingBirthdays = useMemo(() => getUpcomingBirthdays(members), [members]);
  const filteredMembers = useMemo(() => filterMembers(members, memberSearchQuery), [members, memberSearchQuery]);
  const adminMembers = useMemo(() => getAdminMembers(members), [members]);

  // tRPC utilities for invalidating queries
  const utils = trpc.useUtils();

  // Banner mutations
  const repositionBanner = trpc.group.repositionGroupBanner.useMutation({
    onSuccess: async () => {
      await utils.group.getById.invalidate();
      notifications.show({
        title: 'Success',
        message: 'Banner position updated',
        color: 'success',
      });
      setIsRepositioning(false);
    },
    onError: (error) => {
      notifications.show({
        title: 'Error',
        message: error.message || 'Failed to update banner position',
        color: 'error',
      });
    },
  });

  const selectUnsplashBanner = trpc.group.selectUnsplashBanner.useMutation({
    onSuccess: async () => {
      await utils.group.getById.invalidate();
      notifications.show({
        title: 'Success',
        message: 'Banner updated successfully',
        color: 'success',
      });
      setShowBannerSelector(false);
    },
    onError: (error) => {
      notifications.show({
        title: 'Error',
        message: error.message || 'Failed to update banner',
        color: 'error',
      });
    },
  });

  const uploadCustomBanner = trpc.group.uploadGroupBanner.useMutation({
    onSuccess: async () => {
      await utils.group.getById.invalidate();
      notifications.show({
        title: 'Success',
        message: 'Banner uploaded successfully',
        color: 'success',
      });
      setShowCustomUpload(false);
    },
    onError: (error) => {
      notifications.show({
        title: 'Error',
        message: error.message || 'Failed to upload banner',
        color: 'error',
      });
    },
  });

  const removeBanner = trpc.group.removeGroupBanner.useMutation({
    onSuccess: async () => {
      await utils.group.getById.invalidate();
      notifications.show({
        title: 'Success',
        message: 'Banner removed successfully',
        color: 'success',
      });
    },
    onError: (error) => {
      notifications.show({
        title: 'Error',
        message: error.message || 'Failed to remove banner',
        color: 'error',
      });
    },
  });

  // Handle banner reposition
  const handleRepositionBanner = useCallback(
    async (newPosition: number, newHeight: number, newXPosition?: number, newZoom?: number, newCropArea?: any) => {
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

  // Handle custom banner upload
  const handleCustomUpload = useCallback(
    (file: File) => {
      setShowBannerSelector(false);
      setShowCustomUpload(true);
    },
    []
  );

  // Handle custom banner upload from dialog
  const handleCustomBannerUpload = useCallback(
    async (imageData: string, filename: string, cropArea?: any) => {
      await uploadCustomBanner.mutateAsync({
        groupId,
        imageData,
        filename,
        cropArea,
      });
    },
    [uploadCustomBanner, groupId]
  );

  // Handle remove banner
  const handleRemoveBanner = useCallback(async () => {
    await removeBanner.mutateAsync({ groupId });
  }, [removeBanner, groupId]);

  if (!session?.user) return null;

  const handleCreateEvent = async () => {
    if (!newEventStartDate) return;

    try {
      await createEvent.mutateAsync({
        groupId,
        name: newEventName,
        description: newEventDescription || undefined,
        icon: newEventIcon || undefined,
        startDate: newEventStartDate,
        endDate: newEventEndDate,
        membershipMode: eventMembershipMode,
        selectedUserIds: eventMembershipMode === 'SELECTED_USERS' ? selectedUserIds : undefined,
      });
      setShowCreateEventDialog(false);
      setNewEventName('');
      setNewEventDescription('');
      setNewEventIcon('');
      setNewEventStartDate(undefined);
      setNewEventEndDate(undefined);
      setEventMembershipMode('ALL_MEMBERS');
      setSelectedUserIds([]);
      refetchEvents();
      notifications.show({
        title: 'Success',
        message: 'Event created successfully!',
        color: 'success',
      });
    } catch (error: any) {
      notifications.show({
        title: 'Error',
        message: error?.message || 'Failed to create event',
        color: 'error',
      });
    }
  };

  if (groupLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-4xl">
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
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-base-content/60">Group not found</p>
            <Link href="/groups">
              <Button className="mt-4">Back to Groups</Button>
            </Link>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  // Split events into upcoming and past
  const now = new Date();
  const upcomingEvents = events?.filter((e) => new Date(e.startDate) >= now) || [];
  const pastEvents = events?.filter((e) => new Date(e.startDate) < now) || [];

  return (
    <AppLayout user={session.user}>
      <div className="-mt-8 w-full">
        {/* Hero Profile Header */}
        <section className="relative w-full">
          {/* Banner */}
          <div className="relative w-full">
            {isRepositioning && group.bannerOriginalUrl ? (
              <div className="h-48 md:h-64 lg:h-80">
                <BannerInlineEditor
                  bannerUrl={group.bannerOriginalUrl}
                  currentPosition={group.bannerPosition?.y ?? 50}
                  currentXPosition={group.bannerPosition?.x ?? 50}
                  currentZoom={group.bannerPosition?.zoom ?? 1}
                  currentHeight={group.bannerHeightPercent}
                  cropArea={group.bannerPosition?.cropArea}
                  onSave={handleRepositionBanner}
                  onCancel={() => setIsRepositioning(false)}
                  height="md"
                />
              </div>
            ) : (
              <div className="h-48 md:h-64 lg:h-80">
                {(() => {
                  // If we have zoom or crop metadata, prefer original for accurate rendering
                  const needsOriginal = !!group.bannerPosition?.cropArea || (group.bannerPosition?.zoom && group.bannerPosition.zoom > 1);
                  const displayBannerUrl = needsOriginal ? (group.bannerOriginalUrl || group.bannerUrl) : group.bannerUrl;
                  return (
                    <BannerDisplay
                      bannerUrl={displayBannerUrl}
                      bannerPosition={group.bannerPosition}
                      bannerHeightPercent={group.bannerHeightPercent}
                      canEdit={isAdmin}
                      onChangeBanner={() => setShowBannerSelector(true)}
                      onRepositionBanner={() => setIsRepositioning(true)}
                      onRemoveBanner={handleRemoveBanner}
                      height="md"
                    />
                  );
                })()}
              </div>
            )}
          </div>

          {/* Banner Selector Dialogs */}
          {isAdmin && (
            <>
              <BannerSelector
                open={showBannerSelector}
                onClose={() => setShowBannerSelector(false)}
                onSelectUnsplash={handleSelectUnsplash}
                onUploadCustom={handleCustomUpload}
              />
              <AvatarUploadDialog
                open={showCustomUpload}
                onOpenChange={setShowCustomUpload}
                onUpload={handleCustomBannerUpload}
                type="banner"
                title="Upload Custom Banner"
              />
            </>
          )}

          {/* Overlapping Avatar - positioned to float at midpoint */}
          <div className="relative -mt-16 mx-auto max-w-6xl z-10">
            <div className="px-4 sm:px-6 lg:px-8">
              <div className="flex justify-start">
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

          {/* Full-width Content Container with Rounded Top Corners */}
          <div className="relative -mt-16 w-full bg-base-100 rounded-t-3xl shadow-xl pt-20 z-0">
            <div className="mx-auto max-w-6xl">
              {/* Header Bar */}
              <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6">
            <div className="flex-1">
              <h1 className="text-3xl md:text-4xl font-bold font-heading text-base-content mb-2">
                {group.name}
              </h1>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => setShowInviteDialog(true)}
                className="gap-2"
              >
                <UserPlus className="h-4 w-4" />
                <span>Invite Members</span>
              </Button>
              <Link href={`/groups/${groupId}/settings`}>
                <Button variant="outline" className="gap-2">
                  <Settings className="h-4 w-4" />
                  <span>Settings</span>
                </Button>
              </Link>
            </div>
          </div>
              </div>
            </div>
          </div>
        </section>

        {/* Sticky Glass Navigation */}
        <nav className="sticky top-20 z-30 bg-base-100" role="navigation" aria-label="Group navigation">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="tabs tabs-box bg-base-200 gap-1 overflow-x-auto whitespace-nowrap scrollbar-hide">
              <button
                onClick={() => setActiveMainTab('overview')}
                className={`tab ${activeMainTab === 'overview' ? 'tab-active' : ''}`}
                role="tab"
                aria-selected={activeMainTab === 'overview'}
                aria-controls="overview-panel"
              >
                Overview
              </button>
              <button
                onClick={() => setActiveMainTab('events')}
                className={`tab ${activeMainTab === 'events' ? 'tab-active' : ''}`}
                role="tab"
                aria-selected={activeMainTab === 'events'}
                aria-controls="events-panel"
              >
                Events
                {events && events.length > 0 && (
                  <Badge className="ml-2 badge-sm" aria-label={`${events.length} events`}>{events.length}</Badge>
                )}
              </button>
              <button
                onClick={() => setActiveMainTab('members')}
                className={`tab ${activeMainTab === 'members' ? 'tab-active' : ''}`}
                role="tab"
                aria-selected={activeMainTab === 'members'}
                aria-controls="members-panel"
              >
                Members
                {members && members.length > 0 && (
                  <Badge className="ml-2 badge-sm" aria-label={`${members.length} members`}>{members.length}</Badge>
                )}
              </button>
              <Link href={`/groups/${groupId}/settings`} className="tab" aria-label="Group settings">
                Settings
              </Link>
            </div>
          </div>
        </nav>

        {/* Tab Content */}
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 bg-base-100">
          {/* Overview Tab */}
          {activeMainTab === 'overview' && (
            <div role="tabpanel" id="overview-panel" aria-labelledby="overview-tab">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Left Column - Feed */}
              <div className="lg:col-span-2 space-y-12">
                {/* Next Up Hero Card */}
                {nextEvent ? (
                  <Link href={`/events/${nextEvent.id}`}>
                    <Card className="overflow-hidden bg-gradient-to-br from-accent/10 via-accent/5 to-base-200 border-2 border-accent/30 hover:shadow-2xl hover:shadow-accent/20 hover:-translate-y-1 transition-all duration-300 cursor-pointer group">
                      <CardHeader className="bg-gradient-to-r from-accent/20 to-accent/10 border-b-2 border-accent/40">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex-1">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-accent/20 border border-accent/40 mb-2">
                              <Sparkles className="h-3 w-3 text-accent" />
                              <span className="text-xs font-bold text-accent uppercase tracking-wide">Coming Up Next</span>
                            </div>
                            <CardTitle className="flex items-center gap-2 text-2xl md:text-3xl font-bold group-hover:text-accent transition-colors">
                              {nextEvent.icon && <span className="text-3xl md:text-4xl">{nextEvent.icon}</span>}
                              {nextEvent.name}
                            </CardTitle>
                            <CardDescription className="text-accent font-bold mt-3 text-base">
                              <AnimatedCountdown targetDate={new Date(nextEvent.startDate)} />
                            </CardDescription>
                          </div>
                          <div className="shrink-0 rounded-xl bg-base-100 shadow-lg px-4 py-3 text-center border-2 border-accent/50 group-hover:border-accent group-hover:scale-105 transition-all duration-300">
                            <div className="text-4xl font-black leading-none text-accent">
                              {new Date(nextEvent.startDate).getDate()}
                            </div>
                            <div className="text-xs font-bold text-accent/80 leading-tight mt-1 uppercase">
                              {new Date(nextEvent.startDate).toLocaleDateString('en-US', { month: 'short' })}
                            </div>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="pt-6 pb-6">
                        <div className="stats stats-horizontal shadow-md w-full bg-base-100">
                          <div className="stat p-4">
                            <div className="stat-figure text-accent">
                              <List className="h-6 w-6" />
                            </div>
                            <div className="stat-title text-xs">Wishlists</div>
                            <div className="stat-value text-3xl text-accent">{nextEvent.listCount || 0}</div>
                            <div className="stat-desc font-medium">{nextEvent.listCount === 1 ? 'list' : 'lists'} created</div>
                          </div>

                          <div className="stat p-4">
                            <div className="stat-figure text-secondary">
                              <Gift className="h-6 w-6" />
                            </div>
                            <div className="stat-title text-xs">Wishes</div>
                            <div className="stat-value text-3xl text-secondary">{nextEvent.wishCount || 0}</div>
                            <div className="stat-desc font-medium">{nextEvent.wishCount === 1 ? 'wish' : 'wishes'} added</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ) : (
                  <Card className="border-2 border-dashed border-base-300/50">
                    <CardContent className="text-center py-16">
                      <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-base-200 mb-4">
                        <Calendar className="h-10 w-10 text-base-content/30" />
                      </div>
                      <h3 className="text-xl font-bold text-base-content/70 mb-2">No upcoming events</h3>
                      <p className="text-sm text-base-content/50 mb-6 max-w-md mx-auto">
                        Create your first event to start organizing group wishlists.
                      </p>
                      <Button onClick={() => setShowCreateEventDialog(true)} size="lg" className="gap-2">
                        <Plus className="h-5 w-5" />
                        Create Event
                      </Button>
                    </CardContent>
                  </Card>
                )}

                {/* Activity Timeline */}
                <Card className="overflow-hidden mt-6">
                  <CardHeader className="bg-gradient-to-br from-accent/5 to-transparent">
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-xl">
                          <Zap className="h-5 w-5 text-accent" />
                          Recent Activity
                        </CardTitle>
                        <CardDescription className="mt-1">See what your group has been up to</CardDescription>
                      </div>
                      {activity && activity.length > 0 && (
                        <div className="badge badge-accent badge-outline">
                          {activity.length} {activity.length === 1 ? 'update' : 'updates'}
                        </div>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="pt-6">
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
                      <div className="timeline timeline-vertical timeline-compact">
                        {activity.map((item, idx) => (
                          <div key={item.id} className="timeline-start timeline-box mb-4 last:mb-0">
                            <div className="flex items-start gap-4 p-3 rounded-lg bg-base-100 border border-base-300/50 hover:shadow-md hover:border-accent/30 transition-all duration-200">
                              <Avatar
                                src={item.actor?.avatarUrl || undefined}
                                alt={item.actor?.displayName || 'User'}
                                fallback={item.actor?.displayName?.charAt(0) || '?'}
                                className="h-10 w-10 shrink-0 ring-2 ring-accent/20"
                              />
                              <div className="flex-1 min-w-0">
                                <p className="text-sm leading-relaxed">
                                  <span className="font-semibold text-base-content">{item.actor?.displayName || 'Someone'}</span>
                                  <span className="text-base-content/60"> {item.action} </span>
                                  <span className="font-medium text-accent">{item.target}</span>
                                </p>
                                <div className="flex items-center gap-2 mt-1.5">
                                  <Clock className="h-3 w-3 text-base-content/60" />
                                  <p className="text-xs text-base-content/60">
                                    {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-12">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-base-200 mb-4">
                          <Zap className="h-8 w-8 text-base-content/30" />
                        </div>
                        <p className="text-base font-medium text-base-content/60 mb-2">No recent activity</p>
                        <p className="text-sm text-base-content/40 max-w-sm mx-auto">
                          Activity will appear here as members interact with wishlists.
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Sidebar */}
              <div className="space-y-6">
                {/* Quick Stats Widget */}
                <Card className="bg-gradient-to-br from-primary/5 via-base-200 to-base-200 border-primary/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Sparkles className="h-5 w-5 text-primary" />
                      Quick Stats
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="stats stats-vertical shadow-sm w-full bg-base-100">
                      <div className="stat p-4">
                        <div className="stat-figure text-primary">
                          <Calendar className="h-6 w-6" />
                        </div>
                        <div className="stat-title text-xs">Total Events</div>
                        <div className="stat-value text-2xl text-primary">{events?.length || 0}</div>
                        <div className="stat-desc">{upcomingEvents.length} upcoming</div>
                      </div>

                      {group.settings?.enableBirthdays && (
                        <div className="stat p-4">
                          <div className="stat-figure text-accent">
                            <Cake className="h-6 w-6" />
                          </div>
                          <div className="stat-title text-xs">Birthdays</div>
                          <div className="stat-value text-2xl text-accent">{upcomingBirthdays.length}</div>
                          <div className="stat-desc">in next 30 days</div>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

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
                      <p className="text-sm text-base-content/60 leading-relaxed">{group.description}</p>
                    ) : (
                      <div className="text-center py-6">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-base-200 mb-3">
                          <Users className="h-6 w-6 text-base-content/40" />
                        </div>
                        <p className="text-sm font-medium text-base-content/60 mb-1">No description yet</p>
                        <p className="text-xs text-base-content/40">
                          {isAdmin ? 'Add one in settings to tell members about this group.' : 'The group description will appear here.'}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Birthdays Widget */}
                {group.settings?.enableBirthdays && (
                  <Card className="bg-gradient-to-br from-warning/5 via-base-200 to-base-200 border-warning/20">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-lg">
                        <Cake className="h-5 w-5 text-warning" />
                        Upcoming Birthdays
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {upcomingBirthdays.length > 0 ? (
                        <div className="space-y-2">
                          {upcomingBirthdays.map(({ member, daysUntil }) => (
                            <Link key={member.id} href={`/profile/${member.user.id}`}>
                              <div className="flex items-center gap-3 p-3 rounded-lg border border-base-300/50 bg-base-100 hover:shadow-md hover:border-warning/30 transition-all duration-200 cursor-pointer">
                                <Avatar
                                  src={member.user.avatarUrl || undefined}
                                  alt={member.user.displayName}
                                  fallback={member.user.displayName?.charAt(0) || '?'}
                                  size="sm"
                                  className="h-10 w-10 ring-2 ring-warning/20"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="font-semibold text-sm text-base-content truncate">
                                    {member.user.displayName}
                                  </p>
                                  <div className="flex items-center gap-1.5 mt-0.5">
                                    {daysUntil === 0 && <span className="text-xs">🎉</span>}
                                    <p className="text-xs font-medium text-warning">
                                      {daysUntil === 0 ? 'Today!' : daysUntil === 1 ? 'Tomorrow' : `${daysUntil} days`}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </Link>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-8">
                          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-base-200 mb-3">
                            <Cake className="h-6 w-6 text-base-content/40" />
                          </div>
                          <p className="text-sm font-medium text-base-content/60 mb-1">No upcoming birthdays</p>
                          <p className="text-xs text-base-content/40">No birthdays in the next 30 days.</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Admins Widget */}
                <Card className="bg-gradient-to-br from-info/5 via-base-200 to-base-200 border-info/20">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Shield className="h-5 w-5 text-info" />
                      Group Admins
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {adminMembers.length > 0 ? (
                      <div className="space-y-2">
                        {adminMembers.map((member) => (
                          <Link key={member.id} href={`/profile/${member.user.id}`}>
                            <div className="flex items-center gap-3 p-3 rounded-lg bg-base-100/50 border border-base-300/30 hover:bg-base-200/70 hover:border-info/20 transition-all duration-200 cursor-pointer">
                              <div className="relative">
                                <Avatar
                                  src={member.user.avatarUrl || undefined}
                                  alt={member.user.displayName}
                                  fallback={member.user.displayName?.charAt(0) || '?'}
                                  size="sm"
                                  className="h-10 w-10 ring-2 ring-info/20"
                                />
                                <div className="absolute -bottom-1 -right-1 bg-base-100 rounded-full p-0.5">
                                  {member.isSuperAdmin ? (
                                    <Crown className="h-3 w-3 text-warning" />
                                  ) : (
                                    <Star className="h-3 w-3 text-info" />
                                  )}
                                </div>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-semibold text-sm text-base-content truncate">
                                  {member.user.displayName}
                                </p>
                                <p className="text-xs font-medium flex items-center gap-1">
                                  {member.isSuperAdmin ? (
                                    <span className="text-warning">Owner</span>
                                  ) : (
                                    <span className="text-info">Admin</span>
                                  )}
                                </p>
                              </div>
                            </div>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center py-8">
                        <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-base-200 mb-3">
                          <Shield className="h-6 w-6 text-base-content/40" />
                        </div>
                        <p className="text-sm font-medium text-base-content/60 mb-1">No admins</p>
                        <p className="text-xs text-base-content/40">This group has no administrators.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>
            </div>
          )}

          {/* Events Tab */}
          {activeMainTab === 'events' && (
            <div role="tabpanel" id="events-panel" aria-labelledby="events-tab">
              <div className="mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-accent/10">
                    <Calendar className="h-6 w-6 text-accent" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold font-heading text-base-content">Events</h2>
                </div>
                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <Button onClick={() => setShowCreateEventDialog(true)} className="gap-2 flex-1 sm:flex-none">
                    <Gamepad2 className="h-4 w-4" />
                    <span>Create Event</span>
                  </Button>
                  {((activeEventTab === 'upcoming' && upcomingEvents.length > 6) ||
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
              {!eventsLoading && events && events.length > 0 && (upcomingEvents.length > 0 || pastEvents.length > 0) && (
                <div className="mb-6 flex gap-2 border-b border-base-300" role="tablist" aria-label="Event filters">
                  <button
                    onClick={() => {
                      setActiveEventTab('upcoming');
                      setShowAllEvents(false);
                    }}
                    className={`relative px-4 py-3 text-sm font-semibold tracking-wide transition-colors ${
                      activeEventTab === 'upcoming'
                        ? 'text-primary'
                        : upcomingEvents.length === 0
                        ? 'text-base-content/60/50 cursor-not-allowed'
                        : 'text-base-content/60 hover:text-base-content'
                    }`}
                    role="tab"
                    aria-selected={activeEventTab === 'upcoming'}
                    aria-controls="upcoming-events"
                    disabled={upcomingEvents.length === 0}
                  >
                    Upcoming
                    {upcomingEvents.length > 0 && (
                      <Badge className="ml-2 bg-primary/15 text-primary border-primary/30" aria-label={`${upcomingEvents.length} upcoming events`}>
                        {upcomingEvents.length}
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
                        ? 'text-primary'
                        : pastEvents.length === 0
                        ? 'text-base-content/60/50 cursor-not-allowed'
                        : 'text-base-content/60 hover:text-base-content'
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
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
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
                upcomingEvents.length > 0 ? (
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {(showAllEvents ? upcomingEvents : upcomingEvents.slice(0, 6)).map((event) => {
                      const eventDate = new Date(event.startDate);
                      const month = eventDate.toLocaleDateString('en-US', { month: 'short' });
                      const day = eventDate.getDate();
                      const year = eventDate.getFullYear().toString().slice(-2);

                      return (
                        <Link key={event.id} href={`/events/${event.id}`}>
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
                                  </div>
                                  <div className="text-xs font-semibold text-accent">
                                    <AnimatedCountdown targetDate={eventDate} />
                                  </div>
                                </div>
                                <div className="rounded-lg bg-base-100/60 px-3 py-2 text-center border border-base-300/50">
                                  <div className="text-3xl font-black leading-none text-accent">{day}</div>
                                  <div className="text-xs font-semibold text-base-content/60 leading-tight">
                                    {month} '{year}
                                  </div>
                                </div>
                              </div>
                            </div>
                            <div className="flex-1 px-6 py-4 flex flex-col gap-4">
                              <div className="flex gap-3">
                                <div className="flex-1 rounded-lg bg-accent/10 border border-accent/30 px-4 py-3 text-center">
                                  <div className="flex items-center justify-center gap-1 mb-1">
                                    <List className="h-4 w-4 text-accent" />
                                    <div className="text-2xl font-black text-accent">{event.listCount || 0}</div>
                                  </div>
                                  <div className="text-xs font-semibold text-base-content/60">
                                    {event.listCount === 1 ? 'list' : 'lists'}
                                  </div>
                                </div>
                                <div className="flex-1 rounded-lg bg-accent/10 border border-accent/30 px-4 py-3 text-center">
                                  <div className="flex items-center justify-center gap-1 mb-1">
                                    <Gift className="h-4 w-4 text-accent" />
                                    <div className="text-2xl font-black text-accent">{event.wishCount || 0}</div>
                                  </div>
                                  <div className="text-xs font-semibold text-base-content/60">
                                    {event.wishCount === 1 ? 'wish' : 'wishes'}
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
                  <Empty
                    icon={Calendar}
                    title="No upcoming events"
                    description="Create your first event to start organizing group wishlists."
                    action={{
                      label: 'Create Event',
                      onClick: () => setShowCreateEventDialog(true),
                    }}
                  />
                )
              ) : (
                pastEvents.length > 0 ? (
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
                    {(showAllEvents ? pastEvents : pastEvents.slice(0, 6)).map((event) => {
                      const eventDate = new Date(event.startDate);
                      const month = eventDate.toLocaleDateString('en-US', { month: 'short' });
                      const day = eventDate.getDate();
                      const year = eventDate.getFullYear().toString().slice(-2);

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
                                      <PartyPopper className="h-6 w-6 text-base-content/60 opacity-60" />
                                    )}
                                    <h3 className="text-lg font-bold leading-tight font-heading text-base-content opacity-80">
                                      {event.name}
                                    </h3>
                                  </div>
                                  <div className="text-xs font-semibold text-base-content/60 opacity-70">
                                    <AnimatedCountdown targetDate={eventDate} />
                                  </div>
                                </div>
                                <div className="rounded-lg bg-base-100/60 px-3 py-2 text-center border border-base-300/50">
                                  <div className="text-3xl font-black leading-none text-base-content/60 opacity-60">{day}</div>
                                  <div className="text-xs font-semibold text-base-content/60/60 leading-tight">
                                    {month} '{year}
                                  </div>
                                </div>
                              </div>
                            </div>
                            <div className="flex-1 px-6 py-4 flex flex-col gap-4">
                              <div className="flex gap-3">
                                <div className="flex-1 rounded-lg bg-neutral/20 border border-neutral/40 px-4 py-3 text-center">
                                  <div className="flex items-center justify-center gap-1 mb-1">
                                    <List className="h-4 w-4 text-neutral-content opacity-60" />
                                    <div className="text-2xl font-black text-neutral-content opacity-60">{event.listCount || 0}</div>
                                  </div>
                                  <div className="text-xs font-semibold text-neutral-content/70">
                                    {event.listCount === 1 ? 'list' : 'lists'}
                                  </div>
                                </div>
                                <div className="flex-1 rounded-lg bg-neutral/20 border border-neutral/40 px-4 py-3 text-center">
                                  <div className="flex items-center justify-center gap-1 mb-1">
                                    <Gift className="h-4 w-4 text-neutral-content opacity-60" />
                                    <div className="text-2xl font-black text-neutral-content opacity-60">{event.wishCount || 0}</div>
                                  </div>
                                  <div className="text-xs font-semibold text-neutral-content/70">
                                    {event.wishCount === 1 ? 'wish' : 'wishes'}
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
                  <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-primary/10">
                    <Users className="h-6 w-6 text-primary" />
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-bold font-heading text-base-content">Group Members</h2>
                </div>
              </div>

              {/* Search Bar */}
              <div className="mb-6">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-base-content/60" />
                  <Input
                    type="text"
                    placeholder="Search members..."
                    value={memberSearchQuery}
                    onChange={(e) => setMemberSearchQuery(e.target.value)}
                    className="pl-10 w-full"
                  />
                </div>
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
                      <Link key={member.id} href={`/profile/${member.user.id}`}>
                        <Card className={`border-l-4 ${colorClass} bg-gradient-to-br ${gradientClass} via-base-200 to-base-200 h-full transition-all duration-200 hover:shadow-md card-twist-hover cursor-pointer`}>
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
                      </Link>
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
              <li>
                <button onClick={() => setShowCreateEventDialog(true)} className="gap-2">
                  <Calendar className="h-4 w-4" />
                  Create Event
                </button>
              </li>
              <li>
                <button onClick={() => setShowInviteDialog(true)} className="gap-2">
                  <UserPlus className="h-4 w-4" />
                  Invite Members
                </button>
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
              setSelectedUserIds([]);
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
                  value={newEventStartDate ? newEventStartDate.toISOString().split('T')[0] : ''}
                  onChange={(e) => {
                    const date = e.target.value ? new Date(e.target.value + 'T00:00:00') : undefined;
                    setNewEventStartDate(date);
                  }}
                  className="w-full"
                />
              </div>
              <div>
                <Label htmlFor="eventEndDate">End Date (Optional)</Label>
                <Input
                  type="date"
                  id="eventEndDate"
                  value={newEventEndDate ? newEventEndDate.toISOString().split('T')[0] : ''}
                  onChange={(e) => {
                    const date = e.target.value ? new Date(e.target.value + 'T00:00:00') : undefined;
                    setNewEventEndDate(date);
                  }}
                  min={newEventStartDate ? newEventStartDate.toISOString().split('T')[0] : undefined}
                  className="w-full"
                />
                <p className="text-xs text-base-content/60 mt-1">
                  Leave blank for single-day events
                </p>
              </div>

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

              {eventMembershipMode === 'SELECTED_USERS' && (
                <div className="space-y-3 pt-2 border-t border-base-300">
                  <Label>Select Members (Optional - can add later)</Label>
                  <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-base-300 p-3">
                    {members && members.length > 0 ? (
                      members.map((member: any) => (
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
                      ))
                    ) : (
                      <p className="text-sm text-base-content/60">No members available</p>
                    )}
                  </div>
                  {selectedUserIds.length > 0 && (
                    <p className="text-xs text-base-content/60">
                      {selectedUserIds.length} member{selectedUserIds.length !== 1 ? 's' : ''} selected
                    </p>
                  )}
                </div>
              )}

              <div className="mt-6 flex justify-end gap-2">
                <Button variant="outline" onClick={() => {
                  setShowCreateEventDialog(false);
                  setEventMembershipMode('ALL_MEMBERS');
                  setSelectedUserIds([]);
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
