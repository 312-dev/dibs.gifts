'use client';

import { useState } from 'react';
import { Link2, Search, ChevronRight, PartyPopper, Users, AlertCircle } from 'lucide-react';
import { Modal, Button, Input, Empty, Tooltip } from '@/shared/ui';
import { trpc } from '@/lib/trpc/client';
import { notifications } from '@/shared/lib/toast';
import { cn } from '@/lib/utils/cn';

interface LinkToEventModalProps {
  opened: boolean;
  onClose: () => void;
  wishlistId: string;
  wishlistName: string;
  onLinked?: () => void;
}

export function LinkToEventModal({
  opened,
  onClose,
  wishlistId,
  wishlistName,
  onLinked,
}: LinkToEventModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedEventWishlistId, setSelectedEventWishlistId] = useState<string | null>(null);
  const utils = trpc.useUtils();

  const { data, isLoading } = trpc.wishlistLink.getAvailableEventsToLinkTo.useQuery(
    { wishlistId },
    { enabled: opened }
  );

  const linkMutation = trpc.wishlistLink.linkWishlist.useMutation({
    onSuccess: () => {
      notifications.success('List linked to event successfully! Your items will now appear on both lists.');
      utils.wishlistLink.getLinkedList.invalidate();
      utils.wishlistLink.getAvailableEventsToLinkTo.invalidate({ wishlistId });
      onLinked?.();
      handleClose();
    },
    onError: (error: { message: string }) => {
      notifications.error(error.message);
    },
  });

  const handleClose = () => {
    setSearchQuery('');
    setSelectedEventWishlistId(null);
    onClose();
  };

  const handleLink = () => {
    if (!selectedEventWishlistId) return;
    // Link the current wishlist to the selected event wishlist (symmetric)
    linkMutation.mutate({
      wishlistAId: wishlistId,
      wishlistBId: selectedEventWishlistId,
    });
  };

  // Filter events by search query
  const filteredGroups = data?.groups
    ?.map((group) => ({
      ...group,
      events: group.events.filter(
        (e) =>
          e.eventName.toLowerCase().includes(searchQuery.toLowerCase()) ||
          group.name.toLowerCase().includes(searchQuery.toLowerCase())
      ),
    }))
    .filter((g) => g.events.length > 0);

  const hasNoEvents = !filteredGroups || filteredGroups.length === 0;
  const totalEvents = filteredGroups?.reduce((sum, g) => sum + g.events.length, 0) || 0;

  return (
    <Modal opened={opened} onClose={handleClose} title="Link to an Event" size="md">
      <div className="space-y-4">
        <p className="text-sm text-base-content/70">
          Link <span className="font-semibold">{wishlistName}</span> to an upcoming event.
          Your items will appear on the event wishlist, and when someone dibs an item,
          it&apos;s marked as dibbed on both lists.
        </p>

        {data?.alreadyLinked && (
          <div className="alert alert-warning">
            <AlertCircle className="h-4 w-4" />
            <span>This list is already linked to another wishlist.</span>
          </div>
        )}

        {/* Search */}
        {totalEvents > 3 && (
          <Input
            placeholder="Search events..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="h-4 w-4 text-base-content/40" />}
          />
        )}

        {/* Events list grouped by group */}
        <div className="max-h-80 overflow-y-auto rounded-lg border border-base-300 scrollbar-none">
          {isLoading ? (
            <div className="p-8 text-center">
              <div className="loading loading-spinner loading-md" />
            </div>
          ) : hasNoEvents ? (
            <div className="p-8">
              <Empty
                icon={PartyPopper}
                title="No events available"
                description={
                  searchQuery
                    ? 'No events match your search'
                    : "You don't have any upcoming events to link to. Join a group with events first."
                }
              />
            </div>
          ) : (
            <div className="divide-y divide-base-300">
              {filteredGroups?.map((group) => (
                <div key={group.id}>
                  {/* Group header */}
                  <div className="px-3 py-2 bg-base-200/50 flex items-center gap-2">
                    <Users className="h-3.5 w-3.5 text-base-content/50" />
                    <span className="text-xs font-semibold text-base-content/70 uppercase tracking-wide">
                      {group.name}
                    </span>
                    {!group.birthdaysEnabled && (
                      <Tooltip label="Birthday tracking is disabled for this group. A group admin must enable it in group settings." position="bottom">
                        <span className="badge badge-xs badge-warning gap-1">
                          <AlertCircle className="h-2.5 w-2.5" />
                          Birthdays off
                        </span>
                      </Tooltip>
                    )}
                  </div>
                  {/* Events in group */}
                  {group.events.map((event) => {
                    const isDisabled = !group.birthdaysEnabled;
                    const isSelected = selectedEventWishlistId === event.wishlistId;
                    const eventDate = new Date(event.eventDate);
                    const formattedDate = eventDate.toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      timeZone: 'UTC',
                    });

                    const buttonContent = (
                      <button
                        key={event.wishlistId}
                        onClick={() => !isDisabled && setSelectedEventWishlistId(event.wishlistId)}
                        disabled={isDisabled}
                        className={cn(
                          'w-full flex items-center justify-between p-3 text-left transition-colors',
                          isDisabled
                            ? 'opacity-50 cursor-not-allowed bg-base-100'
                            : 'hover:bg-base-200/50',
                          isSelected && !isDisabled && 'bg-primary/10 hover:bg-primary/15'
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={cn(
                              'w-10 h-10 rounded-lg flex items-center justify-center text-lg',
                              isSelected && !isDisabled ? 'bg-primary/20' : 'bg-base-200'
                            )}
                          >
                            {event.eventIcon || <PartyPopper className="h-5 w-5 text-base-content/50" />}
                          </div>
                          <div>
                            <div className={cn(
                              'font-medium text-sm',
                              isDisabled && 'text-base-content/50'
                            )}>
                              {event.eventName}
                            </div>
                            <div className="text-xs text-base-content/50">
                              {formattedDate}
                            </div>
                          </div>
                        </div>
                        {isSelected && !isDisabled && (
                          <ChevronRight className="h-4 w-4 text-primary" />
                        )}
                      </button>
                    );

                    if (isDisabled) {
                      return (
                        <Tooltip
                          key={event.wishlistId}
                          label="Birthday tracking must be enabled for this group before you can link your birthday list to events."
                          position="bottom"
                        >
                          {buttonContent}
                        </Tooltip>
                      );
                    }

                    return buttonContent;
                  })}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="ghost" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleLink}
            disabled={!selectedEventWishlistId || linkMutation.isPending}
            className="gap-2"
          >
            {linkMutation.isPending ? (
              <span className="loading loading-spinner loading-xs" />
            ) : (
              <Link2 className="h-4 w-4" />
            )}
            Link to Event
          </Button>
        </div>
      </div>
    </Modal>
  );
}
