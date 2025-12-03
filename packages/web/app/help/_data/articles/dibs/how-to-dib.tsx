import { Gift, Check, ShoppingCart, X, Trash2 } from 'lucide-react';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'how-to-dib',
  title: 'How to Dib an Item',
  description: 'Step-by-step guide to claiming items on someone\'s wishlist.',
  category: 'dibs',
  tags: ['dibs', 'claiming', 'how-to', 'tutorial'],
  lastUpdated: '2025-01-15',
  readingTime: 2,
  relatedArticles: ['what-are-dibs', 'group-dibs'],
};

export default function HowToDibArticle() {
  return (
    <>
      <p className="lead">
        Ready to claim something from a friend's wishlist? Here's exactly how to do it.
      </p>

      <h2>Step 1: Find the item</h2>
      <p>
        Go to someone's wishlist in your group. Look through the items until
        you find something you want to buy for them.
      </p>

      <h2>Step 2: Click the Dib button</h2>
      <p>
        Each item has a button to dib it. Click it to claim the item.
      </p>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">The button looks like this:</p>
        <button className="rounded bg-primary px-4 py-2 flex flex-col items-center justify-center gap-1">
          <Gift className="h-6 w-6 text-primary-content" />
          <span className="text-sm font-semibold text-primary-content">dib gift</span>
        </button>
      </div>

      <h2>Step 3: That's it!</h2>
      <p>
        Once you click the button, you've dibbed the item. The wishlist will
        now show that you claimed it.
      </p>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">After dibbing, the button changes to:</p>
        <button className="rounded bg-success/20 border-2 border-success px-4 py-2 flex flex-col items-center justify-center gap-1">
          <Check className="h-6 w-6 text-success" />
          <span className="text-sm font-medium text-success">dibbed!</span>
        </button>
        <p className="text-xs text-base-content/60 mt-2">Everyone else will see this item is claimed.</p>
      </div>

      <h2>After you dib</h2>
      <p>
        Now you can:
      </p>

      <div className="not-prose space-y-2 my-4">
        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <ShoppingCart className="h-4 w-4 text-primary" />
          <div>
            <h3 className="text-base-content">Buy the item</h3>
            <p className="text-base-content/65">Use the link on the wishlist to purchase it</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <Check className="h-4 w-4 text-success" />
          <div>
            <h3 className="text-base-content">Mark as purchased</h3>
            <p className="text-base-content/65">Let others know you bought it</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <Trash2 className="h-4 w-4 text-error" />
          <div>
            <h3 className="text-base-content">Remove your dib</h3>
            <p className="text-base-content/65">Changed your mind? Click to un-dib</p>
          </div>
        </div>
      </div>

      <h2>How to remove a dib</h2>
      <p>
        If you change your mind, you can easily remove your dib:
      </p>
      <ol>
        <li>Find the item you dibbed</li>
        <li>Click the dib button again or look for "Remove dib"</li>
        <li>The item will be available for someone else to claim</li>
      </ol>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">Hover over your dibbed button to see the undo option:</p>
        <button className="rounded bg-error/20 border-2 border-error px-4 py-2 flex flex-col items-center justify-center gap-1">
          <X className="h-6 w-6 text-error" />
          <span className="text-sm font-medium text-error">undo</span>
        </button>
      </div>

      <div className="alert alert-warning mt-4">
        <span>
          <strong>Be considerate:</strong> Try not to dib items you're not sure about. Someone else might have wanted to buy it.
        </span>
      </div>
    </>
  );
}
