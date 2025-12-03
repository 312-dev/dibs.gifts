import { Heart, Cake, Calendar } from 'lucide-react';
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
        A wishlist is simply a list of things you’d be happy to receive. Let’s make your first one now.
      </p>

      <div className="not-prose">
        <WishlistCreateDemo />
      </div>

      <h2>Step 1: Click “Create”</h2>
      <p>
        On the Wishlists page, tap the Create button at the top.
      </p>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">The button looks like this:</p>
        <Button size="sm">
          + Create
        </Button>
      </div>

      <h2>Step 2: Pick a type</h2>
      <p>
        Choose the kind of wishlist you need. There are three:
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

      <h2>Step 3: Name it</h2>
      <p>
        Use a clear name so others instantly know the purpose.
      </p>
      <p>Examples:</p>
      <ul>
        <li>"Sarah's Birthday 2025"</li>
        <li>"Christmas Wishlist"</li>
        <li>"Books I Want to Read"</li>
      </ul>

      <h2>Step 4: Add an item</h2>
      <p>
        Click “Add Item” and enter something you’d like.
      </p>
      <p>Each item can include:</p>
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
        After adding a few items, open Share in the wishlist settings to choose who can view it.
      </p>

      <div className="alert alert-success mt-4">
        <span>
          <strong>Tip:</strong> Paste a product link and we’ll try to auto‑fill the name, price, and image.
        </span>
      </div>
    </>
  );
}
