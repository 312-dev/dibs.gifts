import { Plus, Link as LinkIcon, Image, DollarSign, StickyNote, Bookmark } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'adding-items',
  title: 'Adding Items to Your Wishlist',
  description: 'Learn different ways to add items, including auto-fill from URLs.',
  category: 'wishlists',
  tags: ['items', 'add', 'url', 'bookmarklet', 'wishlist'],
  lastUpdated: '2025-01-15',
  readingTime: 3,
  relatedArticles: ['creating-wishlist', 'first-wishlist'],
};

export default function AddingItemsArticle() {
  return (
    <>
      <p className="lead">
        There are several ways to add items to your wishlist.
        Pick whichever works best for you!
      </p>

      <h2>Way 1: Add manually</h2>
      <p>
        The simplest way - just type in what you want.
      </p>
      <ol>
        <li>Open your wishlist</li>
        <li>Click "Add Item"</li>
        <li>Type the name of what you want</li>
        <li>Add details like price and notes (optional)</li>
        <li>Click Save</li>
      </ol>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <Button size="sm" leftIcon={<Plus className="h-3.5 w-3.5" />}>
          Add Item
        </Button>
      </div>

      <h2>Way 2: Paste a link</h2>
      <p>
        Found something online? Paste the link and we'll fill in the details for you!
      </p>
      <ol>
        <li>Copy the link to a product page</li>
        <li>Click "Add Item" on your wishlist</li>
        <li>Paste the link in the URL field</li>
        <li>We'll try to find the name, price, and picture</li>
        <li>Review and save</li>
      </ol>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg border border-base-300/50">
        <div className="flex items-center gap-2 mb-2">
          <LinkIcon className="h-4 w-4 text-primary" />
          <span className="text-sm font-medium text-base-content">Paste a product URL</span>
        </div>
        <div className="flex gap-2">
          <div className="flex-1 px-2.5 py-1.5 bg-base-100 rounded border border-base-300/50 text-xs text-base-content/50">
            https://amazon.com/product/...
          </div>
          <Button size="sm">Fetch</Button>
        </div>
        <p className="text-xs text-base-content/40 mt-1.5">
          Works with most online stores!
        </p>
      </div>

      <h2>Way 3: Use the Bookmarklet</h2>
      <p>
        The bookmarklet is a special button you add to your browser.
        When you're on any website, click it to quickly add that item to your wishlist.
      </p>
      <ol>
        <li>Go to dib.gifts and set up your bookmarklet</li>
        <li>Drag it to your browser's bookmark bar</li>
        <li>When shopping online, click the bookmarklet</li>
        <li>A popup lets you add the item right there</li>
      </ol>

      <div className="not-prose my-4 p-3 bg-info/10 border border-info/20 rounded-lg">
        <div className="flex items-center gap-2">
          <Bookmark className="h-4 w-4 text-info" />
          <div>
            <p className="font-semibold text-sm text-base-content">Pro tip!</p>
            <p className="text-xs text-base-content/65">
              The bookmarklet is the fastest way to add items when shopping online. Set it up once and use it forever.
            </p>
          </div>
        </div>
      </div>

      <h2>What you can add for each item</h2>
      <p>
        Each item can have these details (only the name is required):
      </p>

      <div className="not-prose space-y-1.5 my-4">
        <div className="flex items-center gap-2.5 p-2 bg-base-200/40 rounded-lg">
          <div className="w-7 h-7 rounded bg-base-200 flex items-center justify-center">
            <span className="text-sm">📝</span>
          </div>
          <div>
            <h3 className="text-base-content">Name</h3>
            <p className="text-base-content/60">What is it? (required)</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-2 bg-base-200/40 rounded-lg">
          <div className="w-7 h-7 rounded bg-base-200 flex items-center justify-center">
            <LinkIcon className="h-3.5 w-3.5 text-base-content/60" />
          </div>
          <div>
            <h3 className="text-base-content">Link</h3>
            <p className="text-base-content/60">Where to buy it</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-2 bg-base-200/40 rounded-lg">
          <div className="w-7 h-7 rounded bg-base-200 flex items-center justify-center">
            <DollarSign className="h-3.5 w-3.5 text-base-content/60" />
          </div>
          <div>
            <h3 className="text-base-content">Price</h3>
            <p className="text-base-content/60">How much it costs</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-2 bg-base-200/40 rounded-lg">
          <div className="w-7 h-7 rounded bg-base-200 flex items-center justify-center">
            <Image className="h-3.5 w-3.5 text-base-content/60" />
          </div>
          <div>
            <h3 className="text-base-content">Image</h3>
            <p className="text-base-content/60">A picture of the item</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 p-2 bg-base-200/40 rounded-lg">
          <div className="w-7 h-7 rounded bg-base-200 flex items-center justify-center">
            <StickyNote className="h-3.5 w-3.5 text-base-content/60" />
          </div>
          <div>
            <h3 className="text-base-content">Notes</h3>
            <p className="text-base-content/60">Size, color, or other details</p>
          </div>
        </div>
      </div>

      <h2>Setting priority</h2>
      <p>
        You can mark how much you want each item:
      </p>

      <div className="not-prose flex flex-wrap gap-2 my-4">
        <Badge variant="destructive" size="sm">High - Really want this!</Badge>
        <Badge variant="warning" size="sm">Medium - Would be nice</Badge>
        <Badge variant="default" size="sm">Low - Just an idea</Badge>
      </div>

      <div className="alert alert-success mt-4">
        <span>
          <strong>Tip:</strong> Set priorities so gift-givers know what you want most.
        </span>
      </div>
    </>
  );
}
