import { Users, DollarSign, Target, PartyPopper } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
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
        When someone starts a group dib, you'll see it on the item. Here's what
        a group dib in progress looks like:
      </p>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg border border-base-300/50">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-secondary" />
            <span className="text-sm font-semibold text-base-content">Group Dib</span>
          </div>
          <Badge variant="info" size="sm">3 of 5 joined</Badge>
        </div>

        <div className="mb-3">
          <div className="flex items-center justify-between text-xs mb-1">
            <span className="text-base-content/50">Progress</span>
            <span className="text-base-content/70 font-medium">$150 / $250</span>
          </div>
          <div className="w-full h-2 bg-base-300 rounded-full overflow-hidden">
            <div className="h-full bg-success rounded-full" style={{ width: '60%' }} />
          </div>
        </div>

        <Button size="sm" className="w-full">
          Join this group dib
        </Button>
      </div>

      <h2>Flexible vs. equal contributions</h2>
      <p>
        The person who starts the group dib can choose:
      </p>

      <div className="not-prose grid gap-2 sm:grid-cols-2 my-4">
        <div className="p-3 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <DollarSign className="h-3.5 w-3.5 text-success" />
            <h3 className="text-base-content">Flexible</h3>
          </div>
          <p className="text-base-content/65">
            Everyone chooses how much they want to contribute. Great when people have different budgets.
          </p>
        </div>

        <div className="p-3 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <Target className="h-3.5 w-3.5 text-primary" />
            <h3 className="text-base-content">Equal Split</h3>
          </div>
          <p className="text-base-content/65">
            The cost is split evenly. Everyone pays the same amount. Simpler to manage.
          </p>
        </div>
      </div>

      <div className="alert alert-info mt-4">
        <span>
          <strong>Note:</strong> dib.gifts doesn't handle money transfers. Send money to the organizer using Venmo, PayPal, or cash.
        </span>
      </div>
    </>
  );
}
