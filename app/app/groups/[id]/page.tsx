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
  Button,
  Modal,
  Input,
  Textarea,
  Label,
  Empty,
  Skeleton,
  Avatar,
  Badge,
  Tabs,
  Radio,
  Checkbox,
  Tooltip,
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useParams } from 'next/navigation';
import { useState, useCallback } from 'react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import { Calendar, Gift, Gamepad2, UserPlus, Settings, Users, Zap, Share2, Crown, Star, Sparkles, PartyPopper, Flame, Clock, List } from 'lucide-react';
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
  const [activeTab, setActiveTab] = useState<string | null>('upcoming');
  const [showAllEvents, setShowAllEvents] = useState(false);

  // Check if current user is admin or super admin
  const { data: myMemberships } = trpc.group.list.useQuery();
  const currentMembership = myMemberships?.find((m) => m.group.id === groupId);
  const isAdmin = currentMembership?.role === 'ADMIN';
  const isSuperAdmin = session?.user?.id === group?.superAdmin?.id;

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
    async (newPosition: number, newHeight: number) => {
      await repositionBanner.mutateAsync({ groupId, y: newPosition, height: newHeight });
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
            <p className="text-muted-foreground">Group not found</p>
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
        {/* Banner Section */}
        <div className="relative w-full">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            {isRepositioning && group.bannerOriginalUrl ? (
              <BannerInlineEditor
                bannerUrl={group.bannerOriginalUrl}
                currentPosition={group.bannerPosition?.y ?? 50}
                currentHeight={group.bannerHeightPercent}
                onSave={handleRepositionBanner}
                onCancel={() => setIsRepositioning(false)}
                height="sm"
              />
            ) : (
              <div className="group relative">
                <BannerDisplay
                  bannerUrl={group.bannerUrl}
                  bannerPosition={group.bannerPosition}
                  bannerHeightPercent={group.bannerHeightPercent}
                  canEdit={isAdmin}
                  onChangeBanner={() => setShowBannerSelector(true)}
                  onRepositionBanner={() => setIsRepositioning(true)}
                  onRemoveBanner={handleRemoveBanner}
                  height="sm"
                />
              </div>
            )}
          </div>

          {/* Group Avatar - Centered at bottom edge of banner */}
          <div className="absolute left-1/2 bottom-0 -translate-x-1/2 translate-y-1/2">
            {group.avatarUrl && (
              <div className="h-32 w-32 rounded-full shadow-xl ring-4 ring-background md:h-40 md:w-40">
                <Avatar
                  src={group.avatarUrl}
                  alt={group.name}
                  className="h-full w-full !border-0 rounded-full object-cover"
                  fallback={group.name.charAt(0)}
                />
              </div>
            )}
          </div>
        </div>

        {/* Banner Selector (Unsplash + Custom) */}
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

        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Group Actions - Centered on mobile, right-aligned on larger screens */}
          <div className="flex flex-row justify-center sm:justify-end gap-2 mb-6 mt-20 sm:mt-4">
            <Button
              variant="outline"
              onClick={() => setShowInviteDialog(true)}
              size="sm"
              leftIcon={<UserPlus className="h-4 w-4" />}
            >
              <span className="text-xs sm:text-sm">Invite</span>
            </Button>
            <Link href={`/groups/${groupId}/settings`}>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Settings className="h-4 w-4" />}
              >
                <span className="text-xs sm:text-sm">Settings</span>
              </Button>
            </Link>
          </div>
        </div>

        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Group Header */}
          <div className="mt-12 mb-8 text-center md:mt-16">
            <h1 className="mb-2 text-4xl font-bold">{group.name}</h1>
            {group.description && <p className="text-muted-foreground">{group.description}</p>}
          </div>

          {/* Members Section */}
          <div className="mb-12">
            <div className="mb-6 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Users className="h-8 w-8 text-accent flex-shrink-0" />
                <div className="flex items-center gap-2">
                  <h2 className="text-3xl font-bold font-heading">Group Members</h2>
                  {members && members.length > 0 && (
                    <Badge className="bg-accent/15 text-accent border-accent/30 text-lg px-3 py-1">
                      {members.length}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            {membersLoading ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="flex flex-col items-center gap-2">
                    <Skeleton className="h-[100px] w-[100px] rounded-full" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                ))}
              </div>
            ) : members && members.length > 0 ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {members.map((member, index) => {
                  const colors = [
                    'bg-accent/10 border-accent/30',
                    'bg-primary/10 border-primary/30',
                    'bg-success/10 border-success/30',
                    'bg-warning/10 border-warning/30',
                  ];
                  const colorClass = colors[index % colors.length];

                  const getRoleIcon = () => {
                    if (member.isSuperAdmin) {
                      return (
                        <Tooltip label="Group Owner" position="right">
                          <Crown className="h-5 w-5 text-warning" />
                        </Tooltip>
                      );
                    } else if (member.role === 'ADMIN') {
                      return (
                        <Tooltip label="Group Admin" position="right">
                          <Star className="h-5 w-5 text-info" />
                        </Tooltip>
                      );
                    } else {
                      return (
                        <Tooltip label="Group Member" position="right">
                          <Sparkles className="h-5 w-5 text-accent" />
                        </Tooltip>
                      );
                    }
                  };

                  return (
                    <Link key={member.id} href={`/profile/${member.user.id}`}>
                      <Card className={`border ${colorClass} transition-shadow transition-transform duration-300 hover:shadow-lg hover:-translate-y-0.5 cursor-pointer`}>
                        <CardContent className="flex flex-col items-center p-3">
                          <div className="relative mb-3">
                            <Avatar
                              src={member.user.avatarUrl || undefined}
                              alt={member.user.displayName}
                              fallback={member.user.displayName?.charAt(0) || '?'}
                              size="xxl"
                            />
                            <div className="absolute -bottom-2 -right-2 bg-background border-2 border-border rounded-full p-1.5 shadow-md">
                              {getRoleIcon()}
                            </div>
                          </div>
                          <p className="text-center font-bold text-sm leading-tight text-foreground line-clamp-2">
                            {member.user.displayName}
                          </p>
                          <div className="mt-2 text-center">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide line-clamp-1">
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
                icon={Gift}
                title="No members yet"
                description="Invite members to start building your group."
              />
            )}
          </div>

          {/* Events Section */}
          <div className="mb-12">
            <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Calendar className="h-8 w-8 text-accent flex-shrink-0" />
                <div className="flex items-center gap-2">
                  <h2 className="text-3xl font-bold font-heading">Events</h2>
                  {upcomingEvents.length > 0 && (
                    <Badge className="bg-accent/15 text-accent border-accent/30 text-lg px-3 py-1">
                      {upcomingEvents.length}
                    </Badge>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <Button onClick={() => setShowCreateEventDialog(true)} className="flex-1 sm:flex-none">+ Create Event</Button>
                {((activeTab === 'upcoming' && upcomingEvents.length > 6) ||
                  (activeTab === 'past' && pastEvents.length > 6)) && (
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

            {/* Tabs for Upcoming vs Past */}
            {!eventsLoading && events && events.length > 0 && (upcomingEvents.length > 0 || pastEvents.length > 0) && (
              <div className="mb-6 flex gap-2 border-b border-border">
                <button
                  onClick={() => {
                    setActiveTab('upcoming');
                    setShowAllEvents(false);
                  }}
                  className={`relative px-4 py-3 text-sm font-semibold tracking-wide transition-colors ${
                    activeTab === 'upcoming'
                      ? 'text-primary'
                      : upcomingEvents.length === 0
                      ? 'text-muted-foreground/50 cursor-not-allowed'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Upcoming
                  {upcomingEvents.length > 0 && (
                    <Badge className="ml-2 bg-primary/15 text-primary border-primary/30">
                      {upcomingEvents.length}
                    </Badge>
                  )}
                  {activeTab === 'upcoming' && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                  )}
                </button>
                <button
                  onClick={() => {
                    setActiveTab('past');
                    setShowAllEvents(false);
                  }}
                  className={`relative px-4 py-3 text-sm font-semibold tracking-wide transition-colors ${
                    activeTab === 'past'
                      ? 'text-primary'
                      : pastEvents.length === 0
                      ? 'text-muted-foreground/50 cursor-not-allowed'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  Past
                  {pastEvents.length > 0 && (
                    <Badge className="ml-2 bg-muted text-muted-foreground border-border">
                      {pastEvents.length}
                    </Badge>
                  )}
                  {activeTab === 'past' && (
                    <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary" />
                  )}
                </button>
              </div>
            )}

            {eventsLoading ? (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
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
            ) : activeTab === 'upcoming' || !activeTab ? (
              upcomingEvents.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {(showAllEvents ? upcomingEvents : upcomingEvents.slice(0, 6)).map((event) => {
                    const eventDate = new Date(event.startDate);
                    const month = eventDate.toLocaleDateString('en-US', { month: 'short' });
                    const day = eventDate.getDate();
                    const year = eventDate.getFullYear().toString().slice(-2);

                    const getDaysUntil = (date: Date): number => {
                      const today = new Date();
                      today.setHours(0, 0, 0, 0);
                      const targetDate = new Date(date);
                      targetDate.setHours(0, 0, 0, 0);
                      const diffTime = targetDate.getTime() - today.getTime();
                      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                      return diffDays;
                    };

                    const daysUntil = getDaysUntil(eventDate);

                    return (
                      <Link key={event.id} href={`/events/${event.id}`}>
                        <Card className="p-0 overflow-hidden flex flex-col h-full bg-accent/5 border-accent/30 hover:shadow-xl hover:-translate-y-1 transition-shadow transition-transform duration-300 cursor-pointer">
                          {/* Header with accent background */}
                          <div className="bg-accent/10 border-b border-accent/30 px-6 py-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex flex-col gap-2 flex-1">
                                <div className="flex items-center gap-2">
                                  {event.icon ? (
                                    <span className="text-2xl flex-shrink-0">{event.icon}</span>
                                  ) : (
                                    <PartyPopper className="h-6 w-6 text-accent flex-shrink-0" />
                                  )}
                                  <h3 className="text-lg font-bold leading-tight font-heading text-foreground">
                                    {event.name}
                                  </h3>
                                </div>
                                <div className="text-xs font-semibold text-accent">
                                  <AnimatedCountdown targetDate={eventDate} />
                                </div>
                              </div>
                              <div className="flex-shrink-0 rounded-lg bg-background/60 px-3 py-2 text-center border border-border/50">
                                <div className="text-3xl font-black leading-none text-accent">
                                  {day}
                                </div>
                                <div className="text-xs font-semibold text-muted-foreground leading-tight">
                                  {month} '{year}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Content section */}
                          <div className="flex-1 px-6 py-4 flex flex-col gap-4">
                            {/* Wishlist and member counts */}
                            <div className="flex gap-3">
                              <div className="flex-1 rounded-lg bg-accent/10 border border-accent/30 px-4 py-3 text-center">
                                <div className="flex items-center justify-center gap-1 mb-1">
                                  <List className="h-4 w-4 text-accent" />
                                  <div className="text-2xl font-black text-accent">{event.listCount || 0}</div>
                                </div>
                                <div className="text-xs font-semibold text-muted-foreground">
                                  {event.listCount === 1 ? 'list' : 'lists'}
                                </div>
                              </div>
                              <div className="flex-1 rounded-lg bg-accent/10 border border-accent/30 px-4 py-3 text-center">
                                <div className="flex items-center justify-center gap-1 mb-1">
                                  <Gift className="h-4 w-4 text-accent" />
                                  <div className="text-2xl font-black text-accent">{event.wishCount || 0}</div>
                                </div>
                                <div className="text-xs font-semibold text-muted-foreground">
                                  {event.wishCount === 1 ? 'wish' : 'wishes'}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* CTA Link */}
                          <div className="px-6 py-4 border-t border-accent/30 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary/80 w-full transition-colors">
                            View Event
                            <Gift className="h-4 w-4" />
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
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  {(showAllEvents ? pastEvents : pastEvents.slice(0, 6)).map((event) => {
                    const eventDate = new Date(event.startDate);
                    const month = eventDate.toLocaleDateString('en-US', { month: 'short' });
                    const day = eventDate.getDate();
                    const year = eventDate.getFullYear().toString().slice(-2);

                    return (
                      <Link key={event.id} href={`/events/${event.id}`}>
                        <Card className="p-0 overflow-hidden flex flex-col h-full bg-neutral/20 border-neutral/40 hover:shadow-xl hover:-translate-y-1 transition-shadow transition-transform duration-300 cursor-pointer">
                          {/* Header with neutral background */}
                          <div className="bg-neutral/10 border-b border-neutral/40 px-6 py-4">
                            <div className="flex items-start justify-between gap-3">
                              <div className="flex flex-col gap-2 flex-1">
                                <div className="flex items-center gap-2">
                                  {event.icon ? (
                                    <span className="text-2xl flex-shrink-0 opacity-60">{event.icon}</span>
                                  ) : (
                                    <PartyPopper className="h-6 w-6 text-muted-foreground opacity-60 flex-shrink-0" />
                                  )}
                                  <h3 className="text-lg font-bold leading-tight font-heading text-foreground opacity-80">
                                    {event.name}
                                  </h3>
                                </div>
                                <div className="text-xs font-semibold text-muted-foreground opacity-70">
                                  <AnimatedCountdown targetDate={eventDate} />
                                </div>
                              </div>
                              <div className="flex-shrink-0 rounded-lg bg-background/60 px-3 py-2 text-center border border-border/50">
                                <div className="text-3xl font-black leading-none text-muted-foreground opacity-60">
                                  {day}
                                </div>
                                <div className="text-xs font-semibold text-muted-foreground/60 leading-tight">
                                  {month} '{year}
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Content section */}
                          <div className="flex-1 px-6 py-4 flex flex-col gap-4">
                            {/* Wishlist and member counts */}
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

                          {/* CTA Link */}
                          <div className="px-6 py-4 border-t border-neutral/40 inline-flex items-center gap-1.5 text-sm font-semibold text-neutral-content hover:text-neutral w-full transition-colors opacity-70">
                            View Event
                            <Gift className="h-4 w-4" />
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

          {/* Recent Activity Section */}
          <div className="mb-8">
            <div className="flex items-start gap-3">
              <Zap className="h-8 w-8 text-accent flex-shrink-0 mt-1" />
              <div>
                <h2 className="text-3xl font-bold font-heading">Recent Activity</h2>
                <p className="text-sm text-muted-foreground mt-1">See what your group has been up to</p>
              </div>
            </div>

            {activityLoading ? (
              <div className="mt-6 space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="flex items-start gap-4 rounded-lg border border-border/50 p-4">
                    <Skeleton className="h-12 w-12 rounded-full flex-shrink-0" />
                    <div className="flex-1">
                      <Skeleton className="mb-2 h-4 w-full" />
                      <Skeleton className="h-3 w-32" />
                    </div>
                  </div>
                ))}
              </div>
            ) : activity && activity.length > 0 ? (
              <div className="mt-6 space-y-3">
                {activity.map((item, idx) => (
                  <div key={item.id} className="group relative">
                    <div className="relative flex items-start gap-4 rounded-lg border border-border/50 bg-card p-4 transition-shadow transition-colors duration-300 hover:shadow-md hover:border-border">
                      {/* Timeline connector */}
                      {idx < activity.length - 1 && (
                        <div className="absolute left-8 top-16 h-3 w-0.5 bg-gradient-to-b from-accent/50 to-transparent" />
                      )}

                      <Avatar
                        src={item.actor?.avatarUrl || undefined}
                        alt={item.actor?.displayName || 'User'}
                        fallback={item.actor?.displayName?.charAt(0) || '?'}
                        className="h-12 w-12 flex-shrink-0 ring-2 ring-accent/30"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm leading-relaxed">
                          <span className="font-semibold text-foreground">{item.actor?.displayName || 'Someone'}</span>
                          <span className="text-muted-foreground"> added </span>
                          <Link
                            href={`/wishlists/${item.wishlistId}`}
                            className="inline font-medium text-accent hover:text-accent/80 transition-colors hover:underline break-words"
                          >
                            &quot;{item.itemName}&quot;
                          </Link>
                          <span className="text-muted-foreground"> to </span>
                          <span className="font-medium text-foreground">{item.wishlistOwner.displayName}&apos;s</span>
                          <span className="text-muted-foreground"> list for </span>
                          <span className="font-medium text-foreground">{item.eventName}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1.5 flex items-center gap-1">
                          <span>📌</span>
                          {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="mt-6">
                <Empty
                  icon={Calendar}
                  title="No recent activity"
                  description="Activity will appear here as members interact with wishlists."
                />
              </div>
            )}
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
              <p className="mb-4 text-sm text-muted-foreground">
                Create an event like &quot;Christmas 2025&quot; or &quot;Secret Santa&quot;
              </p>
              <div className="space-y-2">
                <Label className="font-medium text-foreground">Event Name</Label>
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
                <p className="text-xs text-muted-foreground mt-1">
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
                    <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                      <Radio
                        value="ALL_MEMBERS"
                        checked={eventMembershipMode === 'ALL_MEMBERS'}
                        onChange={(e) => setEventMembershipMode(e.target.value as 'ALL_MEMBERS' | 'SELECTED_USERS')}
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-foreground">All group members (current and future)</div>
                        <div className="text-xs text-muted-foreground">New members who join later will automatically get a wishlist</div>
                      </div>
                    </label>
                    <label className="flex items-start gap-3 cursor-pointer p-3 rounded-lg border border-border hover:bg-muted/50 transition-colors">
                      <Radio
                        value="SELECTED_USERS"
                        checked={eventMembershipMode === 'SELECTED_USERS'}
                        onChange={(e) => setEventMembershipMode(e.target.value as 'ALL_MEMBERS' | 'SELECTED_USERS')}
                      />
                      <div className="flex-1">
                        <div className="text-sm font-medium text-foreground">Selected members only</div>
                        <div className="text-xs text-muted-foreground">You choose which members get wishlists (can add/remove anytime)</div>
                      </div>
                    </label>
                  </div>
                </Radio.Group>
              </div>

              {eventMembershipMode === 'SELECTED_USERS' && (
                <div className="space-y-3 pt-2 border-t border-border">
                  <Label>Select Members (Optional - can add later)</Label>
                  <div className="max-h-64 overflow-y-auto space-y-2 rounded-lg border border-border p-3">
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
                              <span className="text-sm text-foreground">
                                {member.user.displayName}
                              </span>
                            </div>
                          }
                        />
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground">No members available</p>
                    )}
                  </div>
                  {selectedUserIds.length > 0 && (
                    <p className="text-xs text-muted-foreground">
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
      </div>
    </AppLayout>
  );
}
