import { Heart, Cake, Calendar, Settings } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'creating-wishlist',
  title: 'Creating a Wishlist',
  description: 'Learn how to create different types of wishlists for various occasions.',
  category: 'wishlists',
  tags: ['wishlist', 'create', 'birthday', 'event', 'custom'],
  lastUpdated: '2025-01-15',
  readingTime: 3,
  relatedArticles: ['adding-items', 'first-wishlist'],
};

export default function CreatingWishlistArticle() {
  return (
    <>
      <p className="lead">
        Wishlists are central to Dibgifts. Here’s how to make one quickly.
      </p>

      <h2>Types of wishlists</h2>
      <p>Choose from three types:</p>

      <div className="not-prose space-y-2 my-4">
        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-pink-500/15 flex items-center justify-center shrink-0">
            <Cake className="h-4 w-4 text-pink-500" />
          </div>
          <div>
            <h3 className="text-base-content">Birthday</h3>
            <p className="text-base-content/65">Shows a countdown and reappears each year using your profile birthday.</p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-accent/15 flex items-center justify-center shrink-0">
            <Calendar className="h-4 w-4 text-accent" />
          </div>
          <div>
            <h3 className="text-base-content">Event</h3>
            <p className="text-base-content/65">For holidays or special occasions (Christmas, weddings, showers, graduations).</p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-info/15 flex items-center justify-center shrink-0">
            <Heart className="h-4 w-4 text-info" />
          </div>
          <div>
            <h3 className="text-base-content">Custom</h3>
            <p className="text-base-content/65">Flexible list: books you’d like, hobby gear, “someday” items.</p>
          </div>
        </div>
      </div>

      <h2>Create a wishlist</h2>
      <ol>
        <li>
          <strong>Open Wishlists</strong> – Use the menu.
        </li>
        <li>
          <strong>Click Create</strong> – Use the “+ Create” button.
        </li>
        <li>
          <strong>Pick a type</strong> – Birthday, Event, or Custom.
        </li>
        <li>
          <strong>Name it</strong> – Clear and recognizable.
        </li>
        <li>
          <strong>Set date (Event only)</strong> – Pick the day.
        </li>
        <li>
          <strong>Save</strong> – Start adding items.
        </li>
      </ol>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">Click this button to get started:</p>
        <Button size="sm">
          + Create
        </Button>
      </div>

      <h2>Wishlist settings</h2>
      <p>Open the gear icon to:</p>
      <ul>
        <li><strong>Rename</strong> – Update the title</li>
        <li><strong>Visibility</strong> – Control who can view (personal lists only)</li>
        <li><strong>Event date</strong> – Adjust linked event timing</li>
        <li><strong>Allow ideas</strong> – Let group members suggest items</li>
        <li><strong>Delete</strong> – Remove event list (if allowed) or archive personal lists</li>
      </ul>

      <h2>Archive vs delete</h2>
      <p>
        Personal wishlists can be archived if you don't need them right now (except Birthday lists). Event wishlists are deleted only when there are no active dibs from others and you have permission (owner or group admin).
      </p>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <div className="flex items-center gap-2">
          <Settings className="h-4 w-4 text-base-content/50" />
          <span className="text-xs text-base-content/60">
            Look for this icon to open wishlist settings
          </span>
        </div>
      </div>

      <div className="alert alert-success mt-4">
        <span>
          <strong>Tip:</strong> You can have as many wishlists as you want!
        </span>
      </div>
    </>
  );
}
