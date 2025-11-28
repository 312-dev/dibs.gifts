import { Gift, Users, Heart, Calendar } from 'lucide-react';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'welcome-to-dib-gifts',
  title: 'Welcome to dib.gifts',
  description: 'Learn what dib.gifts is and how it helps you share wishlists with family and friends.',
  category: 'getting-started',
  tags: ['welcome', 'introduction', 'overview', 'basics'],
  lastUpdated: '2025-01-15',
  readingTime: 3,
  relatedArticles: ['creating-account', 'first-wishlist', 'joining-group'],
};

export default function WelcomeArticle() {
  return (
    <>
      <p className="lead">
        dib.gifts makes it easy for families and friends to share wishlists.
        No more guessing what to buy, no more duplicate gifts!
      </p>

      <h2>What is dib.gifts?</h2>
      <p>
        dib.gifts is a free app that helps groups of people share their wishlists.
        Think of it like a shared gift list for your whole family.
      </p>
      <p>
        When someone in your group wants something, they add it to their wishlist.
        Then, anyone else in the group can "dib" it - that means they're going to buy it.
      </p>

      <h2>What can you do here?</h2>

      <div className="not-prose grid gap-2 sm:grid-cols-2 my-4">
        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-info/15 flex items-center justify-center">
            <Heart className="h-4 w-4 text-info" />
          </div>
          <div>
            <h3 className="text-base-content">Make Wishlists</h3>
            <p className="text-base-content/60">Add things you'd love to get</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-secondary/15 flex items-center justify-center">
            <Users className="h-4 w-4 text-secondary" />
          </div>
          <div>
            <h3 className="text-base-content">Join Groups</h3>
            <p className="text-base-content/60">Connect with family & friends</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-success/15 flex items-center justify-center">
            <Gift className="h-4 w-4 text-success" />
          </div>
          <div>
            <h3 className="text-base-content">Dib Gifts</h3>
            <p className="text-base-content/60">Claim items you'll buy</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-8 h-8 rounded-lg bg-accent/15 flex items-center justify-center">
            <Calendar className="h-4 w-4 text-accent" />
          </div>
          <div>
            <h3 className="text-base-content">Plan Events</h3>
            <p className="text-base-content/60">Birthdays, holidays, & more</p>
          </div>
        </div>
      </div>

      <h2>How does it work?</h2>
      <ol>
        <li>
          <strong>Create an account</strong> - Sign up with your email. It takes less than a minute.
        </li>
        <li>
          <strong>Join or create a group</strong> - A group is your family or friend circle.
        </li>
        <li>
          <strong>Make your wishlist</strong> - Add things you'd like to receive as gifts.
        </li>
        <li>
          <strong>Share it</strong> - Your group members can see your list and dib items.
        </li>
        <li>
          <strong>Dib others' items</strong> - See something you want to buy? Dib it so no one else does!
        </li>
      </ol>

      <h2>It's free!</h2>
      <p>
        dib.gifts is completely free. No ads, no premium tiers.
        We built this because we wanted an easy way to share wishlists with our own families.
      </p>

      <div className="alert alert-info mt-4">
        <span>
          <strong>Ready to start?</strong> Create your account and make your first wishlist in just a few minutes.
        </span>
      </div>
    </>
  );
}
