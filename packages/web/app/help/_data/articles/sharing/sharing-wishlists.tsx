import { Share2, Link, Users, Lock, Globe } from 'lucide-react';
import { Badge } from '@/shared/ui/badge';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'sharing-wishlists',
  title: 'Sharing Your Wishlists',
  description: 'Learn different ways to share your wishlist with family and friends.',
  category: 'sharing',
  tags: ['share', 'link', 'privacy', 'public', 'private', 'groups'],
  lastUpdated: '2025-01-15',
  readingTime: 4,
  relatedArticles: ['creating-wishlist', 'privacy-settings', 'inviting-members'],
};

export default function SharingWishlistsArticle() {
  return (
    <>
      <p className="lead">
        Once you've created a wishlist, you'll want to share it so others
        know what gifts you'd like. Here are all the ways to do that!
      </p>

      <h2>Sharing methods</h2>
      <p>There are three main ways to share your wishlist:</p>

      <div className="not-prose space-y-4 my-6">
        <div className="card bg-base-200">
          <div className="card-body p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-primary/20 flex items-center justify-center">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h3 className="font-bold text-base-content">With a Group</h3>
                <Badge variant="success" size="sm">Recommended</Badge>
              </div>
            </div>
            <p className="text-sm text-base-content/70">
              Share with a specific group of family or friends.
              Everyone in the group can see and dib items.
              This is the best way for gift exchanges!
            </p>
          </div>
        </div>

        <div className="card bg-base-200">
          <div className="card-body p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-warning/20 flex items-center justify-center">
                <Link className="h-5 w-5 text-warning" />
              </div>
              <div>
                <h3 className="font-bold text-base-content">With a Link</h3>
                <Badge variant="info" size="sm">Easy sharing</Badge>
              </div>
            </div>
            <p className="text-sm text-base-content/70">
              Generate a special link anyone can use to view your wishlist.
              Great for sharing on social media or with people not in your group.
            </p>
          </div>
        </div>

        <div className="card bg-base-200">
          <div className="card-body p-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-error/20 flex items-center justify-center">
                <Lock className="h-5 w-5 text-error" />
              </div>
              <div>
                <h3 className="font-bold text-base-content">Keep it Private</h3>
              </div>
            </div>
            <p className="text-sm text-base-content/70">
              Only you can see a private wishlist.
              Use this for wishlists you're still working on or personal tracking.
            </p>
          </div>
        </div>
      </div>

      <h2>Sharing with a group</h2>
      <p>
        This is the best way to share for gift exchanges. Here's how:
      </p>
      <ol>
        <li>Open your wishlist</li>
        <li>Click the "Share" button</li>
        <li>Select "Share with Group"</li>
        <li>Choose which group(s) can see it</li>
        <li>Click "Save"</li>
      </ol>
      <p>
        Now everyone in that group can view your wishlist and dib items!
      </p>

      <h2>Creating a shareable link</h2>
      <p>
        Want to share with someone not in your group? Create a link:
      </p>
      <ol>
        <li>Open your wishlist</li>
        <li>Click the "Share" button</li>
        <li>Select "Get Link"</li>
        <li>Copy the link</li>
        <li>Send it to anyone you want</li>
      </ol>

      <div className="alert alert-info my-6">
        <span>
          <strong>Note:</strong> Link viewers must use the exact share link (token) to view. To dib items, they need to be signed in — and some lists may require being in one of your shared groups.
        </span>
      </div>

      <h2>Privacy options</h2>
      <p>
        You control who sees what. Your wishlists can be:
      </p>

      <div className="not-prose my-6">
        <table className="table w-full">
          <thead>
            <tr>
              <th>Setting</th>
              <th>Who can see</th>
              <th>Who can dib</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <div className="flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  Private
                </div>
              </td>
              <td>Only you</td>
              <td>No one</td>
            </tr>
            <tr>
              <td>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4" />
                  Group (Event lists)
                </div>
              </td>
              <td>Group members (event wishlists are always visible to the event's group)</td>
              <td>Group members</td>
            </tr>
            <tr>
              <td>
                <div className="flex items-center gap-2">
                  <Link className="h-4 w-4" />
                  Link
                </div>
              </td>
              <td>Anyone with the exact share link</td>
              <td>Signed-in users; some lists may additionally require group membership</td>
            </tr>
          </tbody>
        </table>
      </div>

      <h2>What others can see</h2>
      <p>
        When you share a wishlist, others see:
      </p>
      <ul>
        <li>Your wishlist name and items</li>
        <li>Item prices, links, and notes</li>
        <li>Which items are already dibbed (but not by whom, unless they're in the same group)</li>
      </ul>
      <p>
        They <strong>cannot</strong> edit your wishlist or see your other private wishlists.
      </p>

      <div className="alert alert-success mt-6">
        <span>
          <strong>Remember:</strong> The wishlist owner never sees who dibbed their items. Owners also don’t see dib counts on event pages — gifts stay a surprise!
        </span>
      </div>
    </>
  );
}
