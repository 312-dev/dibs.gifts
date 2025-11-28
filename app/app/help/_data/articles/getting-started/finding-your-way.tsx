import { LayoutDashboard, Heart, Users, Bell, Settings, Gift } from 'lucide-react';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'finding-your-way',
  title: 'Finding Your Way Around',
  description: 'A quick tour of the main areas in dib.gifts and what you can do in each.',
  category: 'getting-started',
  tags: ['navigation', 'tour', 'dashboard', 'interface', 'basics'],
  lastUpdated: '2025-01-15',
  readingTime: 3,
  relatedArticles: ['welcome-to-dib-gifts', 'first-wishlist'],
};

export default function FindingYourWayArticle() {
  return (
    <>
      <p className="lead">
        Let's take a quick tour of dib.gifts so you know where to find everything.
      </p>

      <h2>The main menu</h2>
      <p>
        At the top of every page, you'll see the main menu. Here's what each section does:
      </p>

      <div className="not-prose space-y-4 my-6">
        <div className="flex items-start gap-4 p-4 bg-base-200 rounded-lg">
          <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
            <LayoutDashboard className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="font-bold text-base-content">Dashboard</h3>
            <p className="text-sm text-base-content/70">
              Your home base. See what's happening across all your groups -
              recent activity, upcoming events, and quick links to everything important.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-4 p-4 bg-base-200 rounded-lg">
          <div className="w-12 h-12 rounded-xl bg-secondary/20 flex items-center justify-center flex-shrink-0">
            <Users className="h-6 w-6 text-secondary" />
          </div>
          <div>
            <h3 className="font-bold text-base-content">Groups</h3>
            <p className="text-sm text-base-content/70">
              See all the groups you belong to. Each group has its own members,
              events, and shared wishlists. This is where you go to manage your family or friend circles.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-4 p-4 bg-base-200 rounded-lg">
          <div className="w-12 h-12 rounded-xl bg-info/20 flex items-center justify-center flex-shrink-0">
            <Heart className="h-6 w-6 text-info" />
          </div>
          <div>
            <h3 className="font-bold text-base-content">Wishlists</h3>
            <p className="text-sm text-base-content/70">
              All your wishlists live here. Create new ones, add items, and see
              wishlists that others have shared with you.
            </p>
          </div>
        </div>
      </div>

      <h2>The icons at the top</h2>
      <p>
        In the top right corner, you'll see a few helpful icons:
      </p>

      <div className="not-prose space-y-3 my-6">
        <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-success/20 flex items-center justify-center">
            <Gift className="h-4 w-4 text-success" />
          </div>
          <div>
            <p className="font-medium text-base-content">My Dibs</p>
            <p className="text-sm text-base-content/60">
              Shows items you've claimed to buy. A number shows how many you have.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-warning/20 flex items-center justify-center">
            <Bell className="h-4 w-4 text-warning" />
          </div>
          <div>
            <p className="font-medium text-base-content">Notifications</p>
            <p className="text-sm text-base-content/60">
              See when someone joins your group, dibs an item, or invites you somewhere.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-neutral/20 flex items-center justify-center">
            <Settings className="h-4 w-4 text-neutral" />
          </div>
          <div>
            <p className="font-medium text-base-content">Your Profile</p>
            <p className="text-sm text-base-content/60">
              Click your picture to go to your account settings.
            </p>
          </div>
        </div>
      </div>

      <h2>On your phone</h2>
      <p>
        dib.gifts works great on your phone too! On smaller screens, you'll see a
        menu icon (three lines) that opens the navigation.
      </p>
      <p>
        You can even add dib.gifts to your home screen like an app. Just use
        your browser's "Add to Home Screen" option.
      </p>

      <h2>Need help?</h2>
      <p>
        Every page has a little help button in the corner. Click it to quickly
        search our help articles or contact us.
      </p>

      <div className="alert alert-success mt-6">
        <span>
          <strong>Tip:</strong> If you're ever lost, the dib.gifts logo in the top left always
          takes you back to your dashboard.
        </span>
      </div>
    </>
  );
}
