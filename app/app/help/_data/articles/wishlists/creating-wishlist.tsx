import { Plus, Heart, Cake, Calendar, Settings } from 'lucide-react';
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
        Wishlists are the heart of dib.gifts. Here's everything you need to know
        about creating them.
      </p>

      <h2>Types of wishlists</h2>
      <p>
        There are three types of wishlists you can create:
      </p>

      <div className="not-prose space-y-2 my-4">
        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-pink-500/15 flex items-center justify-center shrink-0">
            <Cake className="h-4 w-4 text-pink-500" />
          </div>
          <div>
            <h3 className="text-base-content">Birthday</h3>
            <p className="text-base-content/65">
              For your birthday! Shows a countdown, comes back every year, and uses your profile birthday.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-accent/15 flex items-center justify-center shrink-0">
            <Calendar className="h-4 w-4 text-accent" />
          </div>
          <div>
            <h3 className="text-base-content">Event</h3>
            <p className="text-base-content/65">
              For specific occasions like Christmas, weddings, anniversaries, baby showers, or graduations.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-info/15 flex items-center justify-center shrink-0">
            <Heart className="h-4 w-4 text-info" />
          </div>
          <div>
            <h3 className="text-base-content">Custom</h3>
            <p className="text-base-content/65">
              For anything else—general wish lists, "things I want someday", books, movies, or hobbies.
            </p>
          </div>
        </div>
      </div>

      <h2>How to create a wishlist</h2>
      <ol>
        <li>
          <strong>Go to Wishlists</strong> - Click "Wishlists" in the menu.
        </li>
        <li>
          <strong>Click Create</strong> - Look for the "Create Wishlist" button.
        </li>
        <li>
          <strong>Pick a type</strong> - Choose Birthday, Event, or Custom.
        </li>
        <li>
          <strong>Name it</strong> - Give your wishlist a clear name.
        </li>
        <li>
          <strong>Set the date</strong> - For events, pick when it happens.
        </li>
        <li>
          <strong>Done!</strong> - Now you can start adding items.
        </li>
      </ol>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">Click this button to get started:</p>
        <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}>
          Create Wishlist
        </Button>
      </div>

      <h2>Wishlist settings</h2>
      <p>
        Each wishlist has settings you can change. Click the gear icon on your wishlist to:
      </p>
      <ul>
        <li><strong>Change the name</strong> - Update what it's called</li>
        <li><strong>Set visibility</strong> - Choose who can see it</li>
        <li><strong>Update the event date</strong> - Change when it's for</li>
        <li><strong>Allow ideas from others</strong> - Let group members suggest items</li>
        <li><strong>Delete the wishlist</strong> - Remove it entirely</li>
      </ul>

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
