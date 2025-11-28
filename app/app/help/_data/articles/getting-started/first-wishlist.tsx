import { Plus, Heart, Cake, Calendar } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { type ArticleMetadata } from '../../types';
import { WishlistCreateDemo } from '../../../_components/demos';

export const metadata: ArticleMetadata = {
  slug: 'first-wishlist',
  title: 'Making Your First Wishlist',
  description: 'Step-by-step guide to creating your first wishlist and adding items.',
  category: 'getting-started',
  tags: ['wishlist', 'create', 'items', 'first', 'tutorial'],
  lastUpdated: '2025-01-15',
  readingTime: 3,
  relatedArticles: ['creating-account', 'adding-items', 'joining-group'],
};

export default function FirstWishlistArticle() {
  return (
    <>
      <p className="lead">
        A wishlist is where you keep all the things you'd like to receive as gifts.
        Let's create your first one!
      </p>

      <div className="not-prose">
        <WishlistCreateDemo />
      </div>

      <h2>Step 1: Click "Create Wishlist"</h2>
      <p>
        From your dashboard or the Wishlists page, look for the "Create Wishlist" button.
      </p>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">The button looks like this:</p>
        <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}>
          Create Wishlist
        </Button>
      </div>

      <h2>Step 2: Pick a type</h2>
      <p>
        You'll choose what kind of wishlist you want. There are three types:
      </p>

      <div className="not-prose grid gap-2 my-4">
        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-pink-500/15 flex items-center justify-center">
            <Cake className="h-4 w-4 text-pink-500" />
          </div>
          <div>
            <h3 className="text-base-content">Birthday</h3>
            <p className="text-base-content/65">
              Perfect for your birthday! Shows a countdown to your special day.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-accent/15 flex items-center justify-center">
            <Calendar className="h-4 w-4 text-accent" />
          </div>
          <div>
            <h3 className="text-base-content">Event</h3>
            <p className="text-base-content/65">
              For holidays, weddings, baby showers, or any special event.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-info/15 flex items-center justify-center">
            <Heart className="h-4 w-4 text-info" />
          </div>
          <div>
            <h3 className="text-base-content">Custom</h3>
            <p className="text-base-content/65">
              For anything else! Name it whatever you want.
            </p>
          </div>
        </div>
      </div>

      <h2>Step 3: Give it a name</h2>
      <p>
        Type a name for your wishlist. Keep it simple so others know what it's for.
      </p>
      <p>
        Good examples:
      </p>
      <ul>
        <li>"Sarah's Birthday 2025"</li>
        <li>"Christmas Wishlist"</li>
        <li>"Books I Want to Read"</li>
      </ul>

      <h2>Step 4: Add your first item</h2>
      <p>
        Now the fun part! Add something you'd like to receive.
      </p>
      <p>
        For each item, you can add:
      </p>
      <ul>
        <li><strong>Name</strong> - What is it?</li>
        <li><strong>Link</strong> - Where can someone buy it? (optional)</li>
        <li><strong>Price</strong> - How much does it cost? (optional)</li>
        <li><strong>Notes</strong> - Any special details like size or color (optional)</li>
      </ul>

      <div className="not-prose my-4">
        <p className="text-xs text-base-content/50 mb-2">Items show priority badges like these:</p>
        <div className="flex gap-2">
          <Badge variant="destructive" size="sm">High</Badge>
          <Badge variant="warning" size="sm">Medium</Badge>
          <Badge variant="default" size="sm">Low</Badge>
        </div>
      </div>

      <h2>Step 5: Share it</h2>
      <p>
        Once your wishlist has items, you can share it with your group.
        Go to your wishlist settings to choose who can see it.
      </p>

      <div className="alert alert-success mt-4">
        <span>
          <strong>Pro tip:</strong> Paste a link from any online store, and we'll try to fill in the name and price automatically!
        </span>
      </div>
    </>
  );
}
