'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import { EventNameInput } from '@/shared/components/EventNameInput';
import { SpendingRatioBar } from '@/shared/components/SpendingRatioBar';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Textarea,
  Label,
  Avatar,
  AvatarStack,
  Empty,
  Skeleton,
  DateRangePicker,
  Modal,
  Checkbox,
} from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useParams } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { notifications } from '@/shared/lib/toast';
import { useConfirmModal } from '@/shared/hooks/useConfirmModal';
import { ListChecks, UserPlus, UserMinus } from 'lucide-react';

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

  // Fetch spending data for the spending ratio bar (only when event has it enabled)
  const { data: spendingData } = trpc.spend.getCurrentUserEventSpending.useQuery(
    { eventId },
    { enabled: !!event?.showSpendingRatioBar }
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
  const [editStartDate, setEditStartDate] = useState<Date | undefined>();
  const [editEndDate, setEditEndDate] = useState<Date | undefined>();
  const [editShowSpendingRatioBar, setEditShowSpendingRatioBar] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  const { ConfirmModalComponent, openConfirmModal } = useConfirmModal();

  // Check if current user is admin
  const currentMembership = event ? myMemberships?.find((m: any) => m.group.id === event.group.id) : null;
  const isAdmin = currentMembership?.role === 'ADMIN';

  if (!session?.user) return null;

  const handleEditEvent = async () => {
    if (!event || !editStartDate) return;
    try {
      await updateEvent.mutateAsync({
        id: eventId,
        name: editName,
        description: editDescription || undefined,
        icon: editIcon || undefined,
        startDate: editStartDate,
        endDate: editEndDate || undefined,
        showSpendingRatioBar: editShowSpendingRatioBar,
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

  // Normalize date to avoid timezone issues
  // Extract year/month/day using UTC methods and create new Date in local timezone
  const normalizeDate = (date: Date | null | undefined): Date | undefined => {
    if (!date) return undefined;
    // Ensure we have a proper Date object
    const dateObj = date instanceof Date ? date : new Date(date);
    if (isNaN(dateObj.getTime())) return undefined;

    // Use UTC methods to extract date components to avoid timezone shifts
    const year = dateObj.getUTCFullYear();
    const month = dateObj.getUTCMonth();
    const day = dateObj.getUTCDate();
    return new Date(year, month, day, 12, 0, 0, 0);
  };

  const openEditDialog = () => {
    if (event) {
      setEditName(event.name);
      setEditDescription(event.description || '');
      setEditIcon(event.icon || '🎁');
      // For dates from database, parse as local date at noon to avoid timezone issues
      const startDate = new Date(event.startDate);
      startDate.setHours(12, 0, 0, 0);
      setEditStartDate(startDate);

      if (event.endDate) {
        const endDate = new Date(event.endDate);
        endDate.setHours(12, 0, 0, 0);
        setEditEndDate(endDate);
      } else {
        setEditEndDate(undefined);
      }
      setEditShowSpendingRatioBar(event.showSpendingRatioBar || false);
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
      message: `Remove ${userName}'s wishlist from this event?`,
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

  if (eventLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-4xl">
          {/* Header skeleton */}
          <div className="mb-8">
            <div className="mb-4 flex items-start justify-between">
              <div className="flex-1">
                <Skeleton className="mb-2 h-10 w-[300px]" />
                <Skeleton className="h-5 w-[200px]" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-10 w-[100px]" />
                <Skeleton className="h-10 w-[120px]" />
              </div>
            </div>
          </div>
          {/* Wishlists skeleton */}
          <div className="mb-8">
            <Skeleton className="mb-4 h-8 w-[150px]" />
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(3)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="mb-2 h-6 w-[150px]" />
                    <Skeleton className="h-4 w-[120px]" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-10 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </AppLayout>
    );
  }

  if (!event) {
    return (
      <AppLayout user={session.user}>
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-base-content/60">Event not found</p>
            <Link href="/groups">
              <Button className="mt-4">Back to Groups</Button>
            </Link>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  return (
    <AppLayout user={session.user}>
      <div className="mx-auto max-w-4xl">
        {/* Event Header */}
        <div className="mb-8">
          <div className="mb-4 flex items-start justify-between">
            <div className="flex-1">
              <h1 className="mb-2 text-4xl font-bold flex items-center gap-3">
                {event.icon && <span className="text-5xl">{event.icon}</span>}
                {event.name}
              </h1>
              {event.description && (
                <p className="text-base-content mb-2">{event.description}</p>
              )}
              <p className="text-base-content/60">
                {new Date(event.startDate).toLocaleDateString()}
                {event.endDate && ` - ${new Date(event.endDate).toLocaleDateString()}`}
              </p>
            </div>
            <div className="flex items-start gap-4">
              {'members' in event && event.members && event.members.length > 0 && (
                <AvatarStack members={event.members} maxVisible={5} size="md" />
              )}
              <div className="flex gap-2">
                {isAdmin && 'membershipMode' in event && event.membershipMode === 'SELECTED_USERS' && (
                  <Button variant="outline" onClick={() => setShowManageWishlistsDialog(true)}>
                    <UserPlus className="mr-2 h-4 w-4" />
                    Manage Wishlists
                  </Button>
                )}
                <Button variant="outline" onClick={openEditDialog}>
                  Edit Event
                </Button>
                <Button variant="destructive" onClick={() => setShowDeleteDialog(true)}>
                  Delete Event
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Spending Ratio Bar - show if feature is enabled (empty state handled by component) */}
        {event?.showSpendingRatioBar && (
          <div className="mb-8">
            <SpendingRatioBar
              totalEventSpending={spendingData?.totalEventSpending ?? 0}
              spendingByRecipient={spendingData?.spendingByRecipient ?? []}
              eventId={eventId}
            />
          </div>
        )}

        {/* Wishlists Section */}
        <div className="mb-8">
          <h2 className="mb-4 text-2xl font-bold">Wishlists</h2>

          {wishlistsLoading ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(3)].map((_, i) => (
                <Card key={i}>
                  <CardHeader>
                    <Skeleton className="mb-2 h-6 w-[150px]" />
                    <Skeleton className="h-4 w-[120px]" />
                  </CardHeader>
                  <CardContent>
                    <Skeleton className="h-10 w-full" />
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : wishlists && wishlists.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {wishlists.map((wishlist) => {
                const totalItems = wishlist.totalItems || 0;
                const claimedItems = wishlist.claimedItems || 0;
                const remainingItems = wishlist.remainingItems || 0;
                const claimedPercentage = totalItems > 0 ? Math.round((claimedItems / totalItems) * 100) : 0;

                // Check if current user is the wishlist owner
                const isOwner = session?.user?.email === wishlist.owner.email;

                // For now, we'll show claimed counts to everyone.
                // TODO: Add group setting to hide claimed counts from owners
                const showClaimedCounts = true;

                return (
                  <Link key={wishlist.id} href={`/wishlists/${wishlist.id}`} className="block">
                    <Card className="p-6 hover:shadow-lg">
                      <div className="flex flex-col items-center space-y-4">
                        {/* Avatar */}
                        <Avatar
                          src={wishlist.ownerEffectiveAvatarUrl}
                          alt={wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName || wishlist.owner.email}
                          fallback={(wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName || wishlist.owner.email || '?').charAt(0).toUpperCase()}
                          className="h-16 w-16"
                        />

                        {/* User Name */}
                        <div className="text-center">
                          <h3 className="font-heading text-lg font-semibold">
                            {wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName || wishlist.owner.email}
                          </h3>
                        </div>

                        {/* Stats */}
                        <div className="w-full space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-base-content/60">Total Items:</span>
                            <span className="font-semibold">{totalItems}</span>
                          </div>

                          {showClaimedCounts && !isOwner && (
                            <>
                              <div className="flex justify-between text-sm">
                                <span className="text-base-content/60">Claimed:</span>
                                <span className="font-semibold text-success">{claimedItems}</span>
                              </div>
                              <div className="flex justify-between text-sm">
                                <span className="text-base-content/60">Remaining:</span>
                                <span className="font-semibold text-primary">{remainingItems}</span>
                              </div>

                              {/* Progress Bar */}
                              <div className="pt-2">
                                <div className="mb-1 flex justify-between text-xs">
                                  <span className="text-base-content/60">Progress</span>
                                  <span className="font-semibold">{claimedPercentage}%</span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-base-200">
                                  <div
                                    className="h-full rounded-full bg-gradient-to-r from-success to-accent transition-all duration-300"
                                    style={{ width: `${claimedPercentage}%` }}
                                  />
                                </div>
                              </div>
                            </>
                          )}
                        </div>

                        {/* View Button */}
                        <Button className="w-full" variant="outline">
                          View Wishlist
                        </Button>
                      </div>
                    </Card>
                  </Link>
                );
              })}
            </div>
          ) : (
            <Empty
              icon={ListChecks}
              title="No wishlists yet"
              description="Group members haven't created wishlists for this event yet."
            />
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
            <div>
              <Label htmlFor="editEventDate">Event Date</Label>
              <DateRangePicker
                value={editStartDate || null}
                rangeValue={[editStartDate || null, editEndDate || null]}
                onChange={(date) => setEditStartDate(normalizeDate(date))}
                onRangeChange={([start, end]) => {
                  setEditStartDate(normalizeDate(start));
                  setEditEndDate(normalizeDate(end));
                }}
                placeholder="Select event date"
                rangePlaceholder="Select event date range"
                rangeLabel="Multi-day event"
                defaultRangeMode={false}
              />
            </div>

            {/* Spending Ratio Bar Toggle (Admin only) */}
            {isAdmin && (
              <div className="border-t border-base-300 pt-4">
                <label className="flex items-start gap-3 cursor-pointer">
                  <Checkbox
                    checked={editShowSpendingRatioBar}
                    onChange={(e) => setEditShowSpendingRatioBar(e.target.checked)}
                    className="mt-1"
                  />
                  <div>
                    <span className="font-medium text-base-content">Show Spending Ratio Bar</span>
                    <p className="text-sm text-base-content/60 mt-1">
                      Display a visualization showing how spending is distributed across recipients based on your dibs
                    </p>
                  </div>
                </label>
              </div>
            )}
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
                          // Filter out members who already have wishlists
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
