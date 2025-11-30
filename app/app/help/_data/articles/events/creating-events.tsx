import { Calendar, Users, Gift, Bell } from 'lucide-react';
import { Badge } from '@/shared/ui/badge';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'creating-events',
  title: 'Creating Events for Your Group',
  description: 'Learn how to create events like holidays or birthdays for your group.',
  category: 'events',
  tags: ['events', 'create', 'holiday', 'birthday', 'group'],
  lastUpdated: '2025-01-15',
  readingTime: 3,
  relatedArticles: ['creating-group', 'inviting-members'],
};

export default function CreatingEventsArticle() {
  return (
    <>
      <p className="lead">
        Events help your group organize gift-giving for birthdays, holidays,
        and other special occasions. Everyone knows when the big day is coming!
      </p>

      <h2>What is an event?</h2>
      <p>
        An event is a special date that your group celebrates together.
        When you create an event, everyone in the group can:
      </p>
      <ul>
        <li>See when the event is happening</li>
        <li>View wishlists linked to that event</li>
        <li>Get reminders before the big day</li>
      </ul>

      <h2>Types of events</h2>
      <p>You can create events for:</p>

      <div className="not-prose grid gap-3 my-6">
        <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
          <div className="w-10 h-10 rounded-lg bg-pink-500/20 flex items-center justify-center">
            <span className="text-lg">🎂</span>
          </div>
          <div>
            <p className="font-bold text-base-content">Birthdays</p>
            <p className="text-sm text-base-content/60">
              Celebrate each group member's special day
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
          <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
            <span className="text-lg">🎄</span>
          </div>
          <div>
            <p className="font-bold text-base-content">Holidays</p>
            <p className="text-sm text-base-content/60">
              Christmas, Hanukkah, Thanksgiving, or any holiday you celebrate
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
          <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
            <span className="text-lg">💒</span>
          </div>
          <div>
            <p className="font-bold text-base-content">Special Occasions</p>
            <p className="text-sm text-base-content/60">
              Weddings, baby showers, graduations, and more
            </p>
          </div>
        </div>
      </div>

      <h2>How to create an event</h2>
      <ol>
        <li>Go to your group's page</li>
        <li>Click on the "Events" tab</li>
        <li>Click "Create Event"</li>
        <li>Fill in the details:
          <ul>
            <li><strong>Name</strong> - What is this event called?</li>
            <li><strong>Date</strong> - When is it?</li>
            <li><strong>Description</strong> - Any extra info (optional)</li>
          </ul>
        </li>
        <li>Click "Create"</li>
      </ol>

      <h2>Linking wishlists to events</h2>
      <p>
        When you create a wishlist, you can connect it to an event.
        This makes it easy for everyone to find what they need.
      </p>
      <p>
        For example, if you have a "Christmas Wishlist" and a "Christmas" event,
        linking them shows your wishlist on the event page.
      </p>

      <h2>Visibility and editing for event wishlists</h2>
      <p>
        Event-linked wishlists are always visible to members of the event’s group.
        Some special fields on shared event wishlists — like shipping address and gift preferences — can be updated only by the event creator or a group admin.
      </p>

      <h2>Event reminders</h2>
      <p>
        Don't worry about forgetting! Dibgifts sends reminders before events:
      </p>

      <div className="not-prose my-6 p-4 bg-base-200 rounded-lg">
        <div className="flex items-center gap-3">
          <Bell className="h-5 w-5 text-warning" />
          <div>
            <p className="font-medium text-base-content">You'll get notified:</p>
            <ul className="text-sm text-base-content/70 mt-1 space-y-1">
              <li>• One week before the event</li>
              <li>• One day before the event</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="alert alert-info mt-6">
        <span>
          <strong>Tip:</strong> Create recurring events for birthdays so they
          automatically repeat every year!
        </span>
      </div>
    </>
  );
}
