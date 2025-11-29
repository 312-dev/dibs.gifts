import { Users, DollarSign, Target } from 'lucide-react';
import { type ArticleMetadata } from '../../types';
import { GroupDibDemo } from '../../../_components/demos';

export const metadata: ArticleMetadata = {
  slug: 'group-dibs',
  title: 'Group Dibs: Splitting Big Gifts',
  description: 'Learn how multiple people can chip in together to buy expensive items.',
  category: 'dibs',
  tags: ['group dibs', 'pooling', 'expensive', 'splitting', 'contribution'],
  lastUpdated: '2025-01-15',
  readingTime: 4,
  relatedArticles: ['what-are-dibs', 'how-to-dib'],
};

export default function GroupDibsArticle() {
  return (
    <>
      <p className="lead">
        Some gifts are too expensive for one person to buy alone.
        With group dibs, your whole group can chip in together!
      </p>

      <div className="not-prose">
        <GroupDibDemo />
      </div>

      <h2>When to use group dibs</h2>
      <p>
        Group dibs are perfect for:
      </p>
      <ul>
        <li>Expensive electronics (like a tablet or game console)</li>
        <li>Big-ticket items (furniture, appliances)</li>
        <li>Experience gifts (concert tickets, vacations)</li>
        <li>Anything the group wants to buy together</li>
      </ul>

      <h2>How it works</h2>
      <p>
        Here's what happens with a group dib:
      </p>

      <div className="not-prose space-y-2 my-4">
        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-primary-content text-xs font-semibold shrink-0">
            1
          </div>
          <div>
            <h3 className="text-base-content">Someone starts the group dib</h3>
            <p className="text-base-content/65">They set a goal amount and invite others to join.</p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-primary-content text-xs font-semibold shrink-0">
            2
          </div>
          <div>
            <h3 className="text-base-content">Others join in</h3>
            <p className="text-base-content/65">Group members can join and say how much they'll contribute.</p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center text-primary-content text-xs font-semibold shrink-0">
            3
          </div>
          <div>
            <h3 className="text-base-content">Goal is reached</h3>
            <p className="text-base-content/65">When enough people join, the organizer buys the gift.</p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-6 h-6 rounded-full bg-success flex items-center justify-center text-success-content text-xs font-semibold shrink-0">
            4
          </div>
          <div>
            <h3 className="text-base-content">Everyone pays their share</h3>
            <p className="text-base-content/65">Contributors send money to the organizer (outside dib.gifts).</p>
          </div>
        </div>
      </div>

      <h2>Starting a group dib</h2>
      <p>
        To start a group dib:
      </p>
      <ol>
        <li>Find an item on someone's wishlist</li>
        <li>Click "Group Dib" instead of regular "Dib"</li>
        <li>Set a goal amount (usually the item's price)</li>
        <li>Choose if contributions are equal or flexible</li>
        <li>Invite your group to join</li>
      </ol>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">Under the dib button, you'll see the group option:</p>
        <button className="h-7 rounded bg-secondary/80 px-3 flex items-center justify-center gap-1 transition-all hover:bg-secondary">
          <Users className="h-3.5 w-3.5 text-secondary-content" />
          <span className="text-xs font-medium text-secondary-content">group</span>
        </button>
      </div>

      <h2>Joining a group dib</h2>
      <p>
        When someone starts a group dib, you'll see a join button on the item:
      </p>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">Click to join an existing group dib:</p>
        <div className="flex flex-col gap-1">
          <button className="rounded bg-secondary px-4 py-2 flex flex-col items-center justify-center gap-0.5">
            <Users className="h-6 w-6 text-secondary-content" />
            <span className="text-sm font-semibold text-secondary-content">join group</span>
          </button>
          <div className="flex items-center justify-center text-xs text-base-content/60">
            3/5 joined
          </div>
        </div>
      </div>

      <h2>How contributions work</h2>
      <p>
        Group dibs use a dynamic split system that keeps things fair:
      </p>

      <div className="not-prose space-y-2 my-4">
        <div className="p-3 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="h-3.5 w-3.5 text-success" />
            <h3 className="text-base-content">Start with equal shares</h3>
          </div>
          <p className="text-base-content/65">
            When you join, the cost splits evenly. A $100 item with 2 people = $50 each.
          </p>
        </div>

        <div className="p-3 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <Target className="h-3.5 w-3.5 text-primary" />
            <h3 className="text-base-content">Adjust your share anytime</h3>
          </div>
          <p className="text-base-content/65">
            Want to pay more? Drag the slider up. Others' shares decrease automatically to keep the total at 100%.
          </p>
        </div>

        <div className="p-3 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <Users className="h-3.5 w-3.5 text-secondary" />
            <h3 className="text-base-content">Your minimum adjusts too</h3>
          </div>
          <p className="text-base-content/65">
            If someone increases their share, your minimum goes down. You can only decrease to whatever amount still keeps the item fully covered.
          </p>
        </div>
      </div>

      <div className="alert alert-info my-4">
        <span>
          <strong>Example:</strong> On a $100 item, if your partner increases to $70, your share drops to $30. You can't go below $30 because that's what's needed to cover the rest.
        </span>
      </div>

      <div className="alert alert-info mt-4">
        <span>
          <strong>Note:</strong> dib.gifts doesn't handle money transfers. Send money to the organizer using Venmo, PayPal, or cash.
        </span>
      </div>
    </>
  );
}
