import { LayoutDashboard, Heart, Users, Bell, Settings, Gift } from 'lucide-react';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'finding-your-way',
  title: 'Finding Your Way Around',
  description: 'A quick tour of the main areas in Dibgifts and what you can do in each.',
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
        Here’s a quick tour so you know where everything lives.
      </p>

      <h2>Main menu</h2>
      <p>
        The top bar appears on every page. Each section:
      </p>

      <div className="not-prose space-y-4 my-6">
        <div className="flex items-start gap-4 p-4 bg-base-200 rounded-lg">
          <div className="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center flex-shrink-0">
            <LayoutDashboard className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h3 className="font-bold text-base-content">Dashboard</h3>
            <p className="text-sm text-base-content/70">
              Your home base: recent activity, upcoming events, helpful shortcuts.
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
              Lists the groups you belong to. Each group has members, events, and shared wishlists.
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
              All of your wishlists plus those shared to you.
            </p>
          </div>
        </div>
      </div>

      <h2>Top‑right icons</h2>
      <p>
        These quick tools sit on the right side:
      </p>

      <div className="not-prose space-y-3 my-6">
        <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-success/20 flex items-center justify-center">
            <Gift className="h-4 w-4 text-success" />
          </div>
          <div>
            <p className="font-medium text-base-content">My Dibs</p>
            <p className="text-sm text-base-content/60">Shows items you’ve claimed (“dibbed”). Number = how many.</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-warning/20 flex items-center justify-center">
            <Bell className="h-4 w-4 text-warning" />
          </div>
          <div>
            <p className="font-medium text-base-content">Notifications</p>
            <p className="text-sm text-base-content/60">Alerts for joins, dibs, invites, and reminders.</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-neutral/20 flex items-center justify-center">
            <Settings className="h-4 w-4 text-neutral" />
          </div>
          <div>
            <p className="font-medium text-base-content">Your Profile</p>
            <p className="text-sm text-base-content/60">Click your picture for account settings.</p>
          </div>
        </div>
      </div>

      <h2>On your phone</h2>
      <p>
        On small screens a menu (three lines) replaces the top bar. Tap it for navigation.
      </p>
      <p>
        You can add Dibgifts to your home screen via your browser’s “Add to Home Screen”.
      </p>

      <h2>Need help?</h2>
      <p>
        A help button appears on every page—use it to search articles or reach support.
      </p>

      <div className="alert alert-success mt-6">
        <span>
          <strong>Tip:</strong> Lost? Click the Dibgifts logo to return to the dashboard.
        </span>
      </div>
    </>
  );
}
