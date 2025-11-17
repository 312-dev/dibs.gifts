'use client';

import { AppLayout } from '@/shared/components/AppLayout';
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  Button,
  Input,
  Label,
  AvatarStack,
  Empty,
  Skeleton,
} from '@/shared/ui';
import { Modal, Group as MantineGroup, Breadcrumbs, Anchor, Text } from '@mantine/core';
import { trpc } from '@/lib/trpc/client';
import { useSession } from 'next-auth/react';
import { redirect, useParams } from 'next/navigation';
import { useState } from 'react';
import Link from 'next/link';
import { notifications } from '@mantine/notifications';
import { ListChecks } from 'lucide-react';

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
  const { data: wishlists, isLoading: wishlistsLoading } = trpc.wishlist.listByEvent.useQuery({
    eventId,
  });
  const updateEvent = trpc.event.update.useMutation();
  const deleteEvent = trpc.event.delete.useMutation();

  const [showEditDialog, setShowEditDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [editName, setEditName] = useState('');
  const [editStartDate, setEditStartDate] = useState('');
  const [editEndDate, setEditEndDate] = useState('');

  if (!session?.user) return null;

  const handleEditEvent = async () => {
    if (!event) return;
    try {
      await updateEvent.mutateAsync({
        id: eventId,
        name: editName,
        startDate: new Date(editStartDate),
        endDate: editEndDate ? new Date(editEndDate) : undefined,
      });
      setShowEditDialog(false);
      notifications.show({
        title: 'Success',
        message: 'Event updated successfully!',
        color: 'green',
      });
      window.location.reload();
    } catch {
      notifications.show({ title: 'Error', message: 'Failed to update event', color: 'red' });
    }
  };

  const handleDeleteEvent = async () => {
    try {
      await deleteEvent.mutateAsync({ id: eventId });
      notifications.show({
        title: 'Success',
        message: 'Event deleted successfully',
        color: 'green',
      });
      window.location.href = `/groups/${event?.group.id}`;
    } catch {
      notifications.show({ title: 'Error', message: 'Failed to delete event', color: 'red' });
    }
  };

  const openEditDialog = () => {
    if (event) {
      setEditName(event.name);
      setEditStartDate(new Date(event.startDate).toISOString().split('T')[0]);
      setEditEndDate(event.endDate ? new Date(event.endDate).toISOString().split('T')[0] : '');
      setShowEditDialog(true);
    }
  };

  if (eventLoading) {
    return (
      <AppLayout user={session.user}>
        <div className="mx-auto max-w-4xl">
          {/* Breadcrumb skeleton */}
          <div className="mb-4 flex items-center gap-2">
            <Skeleton className="h-4 w-[60px]" />
            <span className="text-muted-foreground">/</span>
            <Skeleton className="h-4 w-[80px]" />
            <span className="text-muted-foreground">/</span>
            <Skeleton className="h-4 w-[120px]" />
          </div>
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
            <p className="text-muted-foreground">Event not found</p>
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
        {/* Breadcrumbs */}
        <Breadcrumbs className="mb-4">
          <Anchor component={Link} href="/dashboard">
            Home
          </Anchor>
          <Anchor component={Link} href="/groups">
            Groups
          </Anchor>
          <Anchor component={Link} href={`/groups/${event.group.id}`}>
            {event.group.name}
          </Anchor>
          <Text component="span" c="dimmed">
            {event.name}
          </Text>
        </Breadcrumbs>

        {/* Event Header */}
        <div className="mb-8">
          <div className="mb-4 flex items-start justify-between">
            <div className="flex-1">
              <h1 className="mb-2 text-4xl font-bold">{event.name}</h1>
              <p className="text-muted-foreground">
                {new Date(event.startDate).toLocaleDateString()}
                {event.endDate && ` - ${new Date(event.endDate).toLocaleDateString()}`}
              </p>
            </div>
            <div className="flex items-start gap-4">
              {'members' in event && event.members && event.members.length > 0 && (
                <AvatarStack members={event.members} maxVisible={5} size="md" />
              )}
              <div className="flex gap-2">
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
              {wishlists.map((wishlist) => (
                <Card key={wishlist.id}>
                  <CardHeader>
                    <CardTitle>
                      {wishlist.ownerEffectiveDisplayName || wishlist.owner.displayName || wishlist.owner.email}
                    </CardTitle>
                    <CardDescription>{wishlist.name}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Link href={`/wishlists/${wishlist.id}`}>
                      <Button className="w-full" variant="outline">
                        View Wishlist
                      </Button>
                    </Link>
                  </CardContent>
                </Card>
              ))}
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
        <Modal opened={showEditDialog} onClose={() => setShowEditDialog(false)} title="Edit Event">
          <div className="space-y-4">
            <div>
              <Label htmlFor="editEventName">Event Name</Label>
              <Input
                id="editEventName"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="e.g., Christmas 2025"
              />
            </div>
            <div>
              <Label htmlFor="editStartDate">Start Date</Label>
              <Input
                id="editStartDate"
                type="date"
                value={editStartDate}
                onChange={(e) => setEditStartDate(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="editEndDate">End Date (Optional)</Label>
              <Input
                id="editEndDate"
                type="date"
                value={editEndDate}
                onChange={(e) => setEditEndDate(e.target.value)}
              />
            </div>
          </div>
          <MantineGroup justify="flex-end" mt="md">
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEditEvent} disabled={!editName.trim() || !editStartDate}>
              Save Changes
            </Button>
          </MantineGroup>
        </Modal>

        {/* Delete Event Modal */}
        <Modal
          opened={showDeleteDialog}
          onClose={() => setShowDeleteDialog(false)}
          title="Delete Event?"
        >
          <p className="text-muted-foreground mb-4 text-sm">
            This will delete the event. Associated wishlists will be archived for 3 days before
            permanent deletion.
          </p>
          <MantineGroup justify="flex-end" mt="md">
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteEvent}>
              Delete
            </Button>
          </MantineGroup>
        </Modal>
      </div>
    </AppLayout>
  );
}
