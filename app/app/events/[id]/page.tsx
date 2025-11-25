'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { EventNameInput } from '@/shared/components/EventNameInput';
import { SpendingRatioBar } from '@/shared/components/SpendingRatioBar';
import { AnimatedCountdown } from '@/shared/components/AnimatedCountdown';
import { WishlistRow } from '@/shared/components/WishlistRow';
import { DynamicCanvasConfettiEffect } from '@/shared/components/DynamicConfetti';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Textarea,
  Label,
  Avatar,
  AvatarStack,
  Empty,
  Skeleton,
  Modal,
  Checkbox,
  Badge,
  Select,
} from '@/shared/ui';
import { ConfettiStyle, CONFETTI_OPTIONS, ConfettiStyleType } from '@/shared/types/confetti';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useParams } from 'next/navigation';
import { useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import { dateToInputValue, inputValueToDate } from '@/shared/lib/date-utils';
import { useConfirmModal } from '@/shared/hooks/useConfirmModal';
import {
  ListChecks,
  UserPlus,
  UserMinus,
  Gift,
  List,
  CheckCircle2,
  Sparkles,
  Settings,
  Trash2,
  ArrowLeft,
  CalendarX2,
} from 'lucide-react';
import { NotFound } from '@/shared/components/NotFound';
import { PagePinButton } from '@/shared/components/PagePinButton';
import { getPossessive } from '@/lib/utils/wishlist-name';
import { useTrackPageVisit } from '@/lib/hooks/useRecentPages';

export default function EventDetailPage() {
  const params = useParams();
  const eventId = params.id as string;

  const { data: session } = useSession({
    required: true,
    onUnauthenticated() {
      redirect('/auth/signin');
    },
  });

  const { data: event, isLoading: eventLoading } = trpc.event.getById.useQuery({
    id: eventId,
    includeGroupMembers: true,
  });
  const { data: wishlists, isLoading: wishlistsLoading, refetch: refetchWishlists } = trpc.wishlist.listByEvent.useQuery({
    eventId,
  });
  const { data: myMemberships } = trpc.group.list.useQuery();

  // Fetch spending data for the spending ratio bar
  const { data: spendingData } = trpc.spend.getCurrentUserEventSpending.useQuery(
    { eventId },
    { enabled: !!event }
  );

  const updateEvent = trpc.event.update.useMutation();
  const deleteEvent = trpc.event.delete.useMutation();
  const addUserWishlist = trpc.event.addUserWishlist.useMutation();
  const removeUserWishlist = trpc.event.removeUserWishlist.useMutation();

  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [showManageWishlistsDialog, setShowManageWishlistsDialog] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editIcon, setEditIcon] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [editConfettiStyle, setEditConfettiStyle] = useState<ConfettiStyleType>(ConfettiStyle.CONFETTI_MULTI);
  const [showPreviewConfetti, setShowPreviewConfetti] = useState(false);
  const [previewConfettiKey, setPreviewConfettiKey] = useState(0);
  const [previewVariant, setPreviewVariant] = useState<'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves' | null>(null);
  const [previewButtonRect, setPreviewButtonRect] = useState<DOMRect | null>(null);
  const confettiTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  const { ConfirmModalComponent, openConfirmModal } = useConfirmModal();

  // Check if current user is admin
  const currentMembership = event ? myMemberships?.find((m: any) => m.group.id === event.group.id) : null;
  const isAdmin = currentMembership?.role === 'ADMIN';

  // Track page visit with event name
  useTrackPageVisit(event?.name);

  // Compute stats
  const stats = useMemo(() => {
    if (!wishlists) return { totalWishlists: 0, totalWishes: 0, totalClaimed: 0 };
    const totalWishlists = wishlists.length;
    const totalWishes = wishlists.reduce((sum, w) => sum + (w.totalItems || 0), 0);
    const totalClaimed = wishlists.reduce((sum, w) => sum + (w.claimedItems || 0), 0);
    return { totalWishlists, totalWishes, totalClaimed };
  }, [wishlists]);

  // Sort wishlists with current user's wishlist first
  const sortedWishlists = useMemo(() => {
    if (!wishlists) return [];
    return [...wishlists].sort((a, b) => {
      const aIsCurrentUser = session?.user?.email === a.owner.email;
      const bIsCurrentUser = session?.user?.email === b.owner.email;
      if (aIsCurrentUser && !bIsCurrentUser) return -1;
      if (!aIsCurrentUser && bIsCurrentUser) return 1;
      // Secondary sort by display name
      const aName = a.ownerEffectiveDisplayName || a.owner.displayName || '';
      const bName = b.ownerEffectiveDisplayName || b.owner.displayName || '';
      return aName.localeCompare(bName);
    });
  }, [wishlists, session?.user?.email]);

  if (!session?.user) return null;

  const handleEditEvent = async () => {
    const startDateValue = inputValueToDate(editStartDate);
    const endDateValue = editEndDate ? inputValueToDate(editEndDate) : undefined;

    if (!event || !startDateValue) return;
    try {
      await updateEvent.mutateAsync({
        id: eventId,
        name: editName,
        description: editDescription || undefined,
        icon: editIcon || undefined,
        startDate: startDateValue,
        endDate: endDateValue,
        confettiStyle: editConfettiStyle,
      });
      setShowEditDialog(false);
      notifications.success('Event updated!');
      window.location.reload();
    } catch (error) {
      notifications.error('Failed to update event', error);
    }
  };

  const handleDeleteEvent = async () => {
    try {
      await deleteEvent.mutateAsync({ id: eventId });
      notifications.success('Event deleted');
      window.location.href = `/groups/${event?.group.id}`;
    } catch (error) {
      notifications.error('Failed to delete event', error);
    }
  };

  const openEditDialog = () => {
    if (event) {
      setEditName(event.name);
      setEditDescription(event.description || '');
      setEditIcon(event.icon || '🎁');
      // Parse dates - they're stored as UTC, keep them as-is
      setEditStartDate(dateToInputValue(event.startDate));
      setEditEndDate(event.endDate ? dateToInputValue(event.endDate) : '');
      setEditConfettiStyle((event as any).confettiStyle || ConfettiStyle.CONFETTI_MULTI);
      setShowEditDialog(true);
    }
  };

  const handleAddUserWishlist = async () => {
    if (!selectedUserId) return;
    try {
      await addUserWishlist.mutateAsync({
        eventId,
        userId: selectedUserId,
      });
      notifications.success('Wishlist added!');
      setSelectedUserId(null);
      refetchWishlists();
    } catch (error) {
      notifications.error('Failed to add wishlist', error);
    }
  };

  const handleRemoveUserWishlist = async (userId: string, userName: string) => {
    openConfirmModal({
      title: 'Remove Wishlist',
      message: `Remove ${getPossessive(userName)} wishlist from this event?`,
      confirmLabel: 'Remove',
      cancelLabel: 'Cancel',
      confirmVariant: 'destructive',
      onConfirm: async () => {
        try {
          await removeUserWishlist.mutateAsync({
            eventId,
            userId,
          });
          notifications.success('Wishlist removed');
          refetchWishlists();
        } catch (error) {
          notifications.error('Failed to remove wishlist', error);
        }
      },
    });
  };

  // Loading state with new layout
  if (eventLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          {/* Hero Skeleton */}
          <Card className="overflow-hidden mb-8">
            <CardHeader className="bg-gradient-to-br from-accent/10 via-accent/5 to-base-200 pb-8">
              <div className="flex flex-row items-start gap-4 md:gap-6">
                <Skeleton className="h-20 w-20 sm:h-28 sm:w-28 md:h-32 md:w-32 rounded-full shrink-0" />
                <div className="flex-1 space-y-2 min-w-0 pt-1 sm:pt-2">
                  <Skeleton className="h-3 sm:h-4 w-20 sm:w-[100px]" />
                  <Skeleton className="h-6 sm:h-8 w-[150px] sm:w-[250px]" />
                  <Skeleton className="h-4 w-[120px] hidden sm:block" />
                </div>
                <Skeleton className="h-24 w-24 rounded-xl shrink-0 hidden md:block" />
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="stats stats-horizontal shadow-md w-full bg-base-100">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="stat p-4">
                    <Skeleton className="h-4 w-16 mb-2" />
                    <Skeleton className="h-8 w-12" />
                    <Skeleton className="h-3 w-20 mt-1" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Wishlists Skeleton */}
          <Skeleton className="mb-4 h-8 w-[150px]" />
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(3)].map((_, i) => (
              <Card key={i} className="p-6">
                <div className="flex flex-col items-center space-y-4">
                  <Skeleton className="h-16 w-16 rounded-full" />
                  <Skeleton className="h-5 w-24" />
                  <div className="w-full space-y-2">
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-4 w-full" />
                    <Skeleton className="h-2 w-full mt-2" />
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!event) {
    return (
      <AppLayout user={session.user}>
        <NotFound
          icon={CalendarX2}
          title="Event not found"
          description="This event may have been deleted or you don't have access to it."
          backHref="/groups"
          backLabel="Back to Groups"
          userEmail={session.user.email}
        />
      </AppLayout>
    );
  }

  const eventDate = new Date(event.startDate);
  const eventIcon = event.icon || '🎁';

  return (
    <AppLayout user={session.user}>
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Back Link with Avatars + Action Buttons */}
        <div className="flex items-center justify-between mb-3">
          <Link
            href={`/groups/${event.group.id}`}
            className="inline-flex items-center gap-3 text-sm text-base-content/60 hover:text-base-content transition-colors group"
          >
            <div className="flex items-center gap-2">
              <ArrowLeft className="h-4 w-4" />
              <span className="sm:hidden">Back</span>
              <span className="hidden sm:inline">Back to {event.group.name}</span>
            </div>
            {'members' in event && event.members && event.members.length > 0 && (
              <AvatarStack members={event.members} maxVisible={4} size="xxs" />
            )}
          </Link>

          <div className="flex gap-2">
            {isAdmin && 'membershipMode' in event && event.membershipMode === 'SELECTED_USERS' && (
              <Button variant="ghost" size="sm" onClick={() => setShowManageWishlistsDialog(true)}>
                <UserPlus className="h-4 w-4" />
              </Button>
            )}
            <Button variant="ghost" size="sm" onClick={openEditDialog}>
              <Settings className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="text-error hover:bg-error/10" onClick={() => setShowDeleteDialog(true)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Hero Card */}
        <Card className="mb-8 bg-linear-to-br from-accent/10 via-accent/5 to-base-200 border-2 border-accent/20">
          <CardHeader className="relative bg-gradient-to-r from-accent/15 to-accent/5 border-b border-accent/20 pb-6">
            {/* Banner backdrop with vignetting */}
            {event.group.bannerUrl && (
              <>
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-[0.07]"
                  style={{ backgroundImage: `url(${event.group.bannerUrl})` }}
                />
                {/* Subtle vignette */}
                <div className="absolute inset-0 bg-gradient-to-r from-base-100/20 via-transparent to-base-100/20" />
                <div className="absolute inset-0 bg-gradient-to-b from-base-100/10 via-transparent to-base-100/30" />
              </>
            )}
            <div className="relative flex flex-row items-center gap-4 md:gap-6">
              {/* Emoji Avatar */}
              <div className="shrink-0">
                <div className="flex items-center justify-center h-24 w-24 sm:h-32 sm:w-32 md:h-40 md:w-40 rounded-full bg-base-100 ring-4 ring-accent/30 shadow-lg">
                  <span className="text-5xl sm:text-7xl md:text-8xl">{eventIcon}</span>
                </div>
              </div>

              {/* Event Info */}
              <div className="flex-1 min-w-0">
                <Link
                  href={`/groups/${event.group.id}`}
                  className="text-sm sm:text-base md:text-lg font-semibold text-accent hover:text-accent/80 transition-colors mb-1 inline-block"
                >
                  {event.group.name}
                </Link>
                <div className="flex items-center gap-2">
                  <CardTitle className="text-3xl sm:text-5xl md:text-6xl font-bold font-heading text-base-content wrap-anywhere">
                    {event.name}
                  </CardTitle>
                  <PagePinButton
                    path={`/events/${eventId}`}
                    title={event.name}
                  />
                </div>
                {event.description && (
                  <CardDescription className="text-base-content/70 text-sm sm:text-base max-w-2xl line-clamp-2">
                    {event.description}
                  </CardDescription>
                )}
              </div>

              {/* Calendar Badge with Countdown */}
              <div className="shrink-0 hidden md:block">
                <div className="rounded-xl bg-base-100 shadow-lg px-5 py-4 text-center border-2 border-accent/30 min-w-20">
                  <div className="text-xs font-bold text-accent/80 uppercase tracking-wide mb-1">
                    {eventDate.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}
                  </div>
                  <div className="text-5xl font-black leading-none text-accent">
                    {eventDate.getUTCDate()}
                  </div>
                  <div className="text-xs font-semibold text-accent mt-2">
                    <AnimatedCountdown targetDate={eventDate} />
                  </div>
                </div>
              </div>
            </div>
          </CardHeader>

          {/* Spending Ratio Bar - always visible */}
          <div className="px-6 pt-6">
            <SpendingRatioBar
              totalEventSpending={spendingData?.totalEventSpending ?? 0}
              spendingByRecipient={spendingData?.spendingByRecipient ?? []}
              eventId={eventId}
            />
          </div>

          {/* Compact Stats */}
          <CardContent className="pt-4 pb-4">
            <div className="flex flex-wrap items-center gap-4 text-sm">
              <div className="flex items-center gap-1.5">
                <List className="h-4 w-4 text-accent" />
                <span className="font-semibold text-accent">{stats.totalWishlists}</span>
                <span className="text-base-content/60">{stats.totalWishlists === 1 ? 'wishlist' : 'wishlists'}</span>
              </div>
              <div className="text-base-content/30">•</div>
              <div className="flex items-center gap-1.5">
                <Gift className="h-4 w-4 text-secondary" />
                <span className="font-semibold text-secondary">{stats.totalWishes}</span>
                <span className="text-base-content/60">{stats.totalWishes === 1 ? 'item' : 'items'}</span>
              </div>
              <div className="text-base-content/30">•</div>
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <span className="font-semibold text-success">{stats.totalClaimed}</span>
                <span className="text-base-content/60">dibbed</span>
                {stats.totalWishes > 0 && (
                  <span className="text-base-content/40">
                    ({Math.round((stats.totalClaimed / stats.totalWishes) * 100)}%)
                  </span>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Wishlists Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold font-heading flex items-center gap-2">
              <ListChecks className="h-6 w-6 text-accent" />
              Wishlists
              {wishlists && wishlists.length > 0 && (
                <span className="badge badge-accent">{wishlists.length}</span>
              )}
            </h2>
          </div>

          {wishlistsLoading ? (
            <div className="flex flex-col gap-2">
              {[...Array(3)].map((_, i) => (
                <Card key={i} className="p-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-[140px]" />
                      <Skeleton className="h-3 w-[80px]" />
                    </div>
                    <Skeleton className="h-4 w-[60px]" />
                  </div>
                </Card>
              ))}
            </div>
          ) : sortedWishlists && sortedWishlists.length > 0 ? (
            <div className="flex flex-col gap-2">
              {sortedWishlists.map((wishlist) => {
                const isOwner = session?.user?.email === wishlist.owner.email;

                return (
                  <WishlistRow
                    key={wishlist.id}
                    wishlist={{
                      id: wishlist.id,
                      name: wishlist.name,
                      type: wishlist.type as 'BIRTHDAY' | 'EVENT' | 'CUSTOM',
                      event: wishlist.event ? {
                        id: wishlist.event.id,
                        name: wishlist.event.name,
                        startDate: wishlist.event.startDate,
                      } : undefined,
                      owner: {
                        id: wishlist.owner.id,
                        email: wishlist.owner.email,
                        displayName: wishlist.owner.displayName,
                      },
                    }}
                    totalItems={wishlist.totalItems}
                    claimedItems={wishlist.claimedItems}
                    remainingItems={wishlist.remainingItems}
                    ownerEffectiveAvatarUrl={wishlist.ownerEffectiveAvatarUrl}
                    ownerEffectiveDisplayName={wishlist.ownerEffectiveDisplayName}
                    isCurrentUser={isOwner}
                    showEventInfo={false}
                    showClaimProgress={true}
                    variant="compact"
                  />
                );
              })}
            </div>
          ) : (
            <Card className="border-2 border-dashed border-base-300">
              <CardContent className="py-16">
                <Empty
                  icon={ListChecks}
                  title="No wishlists yet"
                  description="Group members haven't created wishlists for this event yet."
                />
              </CardContent>
            </Card>
          )}
        </div>

        {/* Edit Event Modal */}
        <Modal opened={showEditDialog} onClose={() => setShowEditDialog(false)} title="Edit Event" size="lg">
          <div className="space-y-4">
            {/* Event Name with Icon */}
            <div className="space-y-2">
              <Label className="font-medium text-base-content">Event Name</Label>
              <EventNameInput
                eventName={editName}
                onEventNameChange={setEditName}
                eventIcon={editIcon}
                onEventIconChange={setEditIcon}
                placeholder="e.g., Christmas 2025"
                id="editEventName"
              />
            </div>

            {/* Description */}
            <div>
              <Label htmlFor="editEventDescription">Description</Label>
              <Textarea
                id="editEventDescription"
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                placeholder="Add details about the event..."
                rows={3}
              />
              <p className="text-base-content/60 mt-2 text-sm">
                Optional
              </p>
            </div>

            {/* Event Date */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="editEventStartDate">Start Date</Label>
                <input
                  type="date"
                  id="editEventStartDate"
                  value={editStartDate}
                  onChange={(e) => setEditStartDate(e.target.value)}
                  className="input w-full"
                />
              </div>
              <div>
                <Label htmlFor="editEventEndDate">End Date (optional)</Label>
                <input
                  type="date"
                  id="editEventEndDate"
                  value={editEndDate}
                  onChange={(e) => setEditEndDate(e.target.value)}
                  min={editStartDate || undefined}
                  className="input w-full"
                />
              </div>
            </div>

            {/* Confetti Style */}
            <div>
              <Label>Dibs Effect</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {CONFETTI_OPTIONS.map((option) => {
                  const isEffectVariant = option.value !== 'none';
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setEditConfettiStyle(option.value as ConfettiStyleType)}
                      onMouseEnter={(e) => {
                        if (isEffectVariant) {
                          // Cancel any existing timeout
                          if (confettiTimeoutRef.current) {
                            clearTimeout(confettiTimeoutRef.current);
                          }
                          // Get button position for confetti origin
                          const rect = e.currentTarget.getBoundingClientRect();
                          setPreviewButtonRect(rect);
                          // Trigger preview
                          setPreviewVariant(option.value as 'confetti-pink' | 'confetti-blue' | 'confetti-multi' | 'snowfall' | 'leaves');
                          setPreviewConfettiKey(prev => prev + 1);
                          setShowPreviewConfetti(true);
                          // Auto-hide after duration
                          confettiTimeoutRef.current = setTimeout(() => {
                            setShowPreviewConfetti(false);
                            setPreviewVariant(null);
                            setPreviewButtonRect(null);
                          }, 3000);
                        }
                      }}
                      className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-2 text-sm font-medium transition-all ${
                        editConfettiStyle === option.value
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-base-300 hover:border-base-content/30 hover:bg-base-200/50'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-base-content/60 mt-2 text-sm">
                Plays when someone dibs an item
              </p>
              {/* Preview Confetti Effect */}
              {showPreviewConfetti && previewVariant && (
                <DynamicCanvasConfettiEffect
                  key={previewConfettiKey}
                  variant={previewVariant}
                  buttonRect={previewButtonRect || undefined}
                  duration={2500}
                />
              )}
            </div>

          </div>

          {/* Action Buttons */}
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditEvent} disabled={!editName.trim() || !editStartDate}>
              Save Changes
            </Button>
          </div>
        </Modal>

        {/* Delete Event Modal */}
        <Modal
          opened={showDeleteDialog}
          onClose={() => setShowDeleteDialog(false)}
          title="Delete Event?"
        >
          <p className="text-base-content/60 mb-4 text-sm">
            This will delete the event. Associated wishlists will be archived for 3 days before
            permanent deletion.
          </p>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteEvent}>
              Delete
            </Button>
          </div>
        </Modal>

        {/* Manage Wishlists Modal (Selected Users Mode Only) */}
        <Modal
          opened={showManageWishlistsDialog}
          onClose={() => {
            setShowManageWishlistsDialog(false);
            setSelectedUserId(null);
          }}
          title="Manage Event Wishlists"
          size="lg"
        >
          <div className="space-y-6">
            {/* Add User Section */}
            <div className="space-y-3">
              <Label>Add Member Wishlist</Label>
              <p className="text-sm text-base-content/60">
                Select a group member to create a wishlist for this event
              </p>
              <div className="flex gap-2">
                <select
                  className="select flex-1"
                  value={selectedUserId || ''}
                  onChange={(e) => setSelectedUserId(e.target.value || null)}
                >
                  <option value="">Select a member</option>
                  {event && 'members' in event && event.members
                    ? event.members
                        .filter((member: any) => {
                          return !wishlists?.some((w: any) => w.owner.id === member.id);
                        })
                        .map((member: any) => (
                          <option key={member.id} value={member.id}>
                            {member.perGroupDisplayName || member.displayName}
                          </option>
                        ))
                    : null}
                </select>
                <Button
                  onClick={handleAddUserWishlist}
                  disabled={!selectedUserId || addUserWishlist.isPending}
                >
                  <UserPlus className="mr-2 h-4 w-4" />
                  Add
                </Button>
              </div>
            </div>

            {/* Current Wishlists Section */}
            <div className="space-y-3 border-t border-base-300 pt-4">
              <Label>Current Wishlists ({wishlists?.length || 0})</Label>
              <div className="max-h-96 space-y-2 overflow-y-auto rounded-lg border border-base-300 p-3">
                {wishlists && wishlists.length > 0 ? (
                  wishlists.map((wishlist: any) => (
                    <div
                      key={wishlist.id}
                      className="flex items-center justify-between rounded-lg border border-base-300 bg-base-200/30 p-3"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={wishlist.ownerEffectiveAvatarUrl}
                          alt={wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName}
                          fallback={(wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName || '?').charAt(0).toUpperCase()}
                          className="h-8 w-8"
                        />
                        <div>
                          <p className="text-sm font-medium text-base-content">
                            {wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName}
                          </p>
                          <p className="text-xs text-base-content/60">
                            {wishlist.totalItems || 0} items
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          handleRemoveUserWishlist(
                            wishlist.owner.id,
                            wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName
                          )
                        }
                        disabled={removeUserWishlist.isPending}
                      >
                        <UserMinus className="h-4 w-4 text-error" />
                      </Button>
                    </div>
                  ))
                ) : (
                  <p className="py-8 text-center text-sm text-base-content/60">
                    No wishlists yet
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={() => {
                  setShowManageWishlistsDialog(false);
                  setSelectedUserId(null);
                }}
              >
                Done
              </Button>
            </div>
          </div>
        </Modal>

        {/* Confirm Modal */}
        {ConfirmModalComponent}
      </div>
    </AppLayout>
  );
}
