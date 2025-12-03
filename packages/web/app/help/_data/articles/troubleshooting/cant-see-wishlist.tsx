import { Eye, Users, Link, RefreshCw, AlertCircle } from 'lucide-react';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'cant-see-wishlist',
  title: "Can't See Someone's Wishlist?",
  description: "Troubleshooting when you can't find or view a wishlist.",
  category: 'troubleshooting',
  tags: ['wishlist', 'access', 'permissions', 'view', 'cant see', 'hidden'],
  lastUpdated: '2025-01-15',
  readingTime: 3,
  relatedArticles: ['sharing-wishlists', 'joining-group', 'privacy-settings'],
};

export default function CantSeeWishlistArticle() {
  return (
    <>
      <p className="lead">
        Looking for someone's wishlist but can't find it? Here are the most
        common reasons and how to fix them.
      </p>

      <h2>Common reasons</h2>

      <div className="not-prose space-y-2 my-4">
        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-7 h-7 rounded-full bg-warning/15 flex items-center justify-center shrink-0">
            <Users className="h-3.5 w-3.5 text-warning" />
          </div>
          <div>
            <h3 className="text-base-content">Not in the same group</h3>
            <p className="text-base-content/65">
              Most wishlists are shared with specific groups. <strong>Fix:</strong> Ask to be invited to their group or request a direct link.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-7 h-7 rounded-full bg-error/15 flex items-center justify-center shrink-0">
            <Eye className="h-3.5 w-3.5 text-error" />
          </div>
          <div>
            <h3 className="text-base-content">Wishlist is set to private</h3>
            <p className="text-base-content/65">
              The owner may have set their wishlist to private. <strong>Fix:</strong> Ask them to change the privacy setting.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-7 h-7 rounded-full bg-info/15 flex items-center justify-center shrink-0">
            <Link className="h-3.5 w-3.5 text-info" />
          </div>
          <div>
            <h3 className="text-base-content">Using an old or broken link</h3>
            <p className="text-base-content/65">
              The link may have expired or been changed. <strong>Fix:</strong> Ask for a fresh link from the wishlist owner.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-7 h-7 rounded-full bg-secondary/15 flex items-center justify-center shrink-0">
            <AlertCircle className="h-3.5 w-3.5 text-secondary" />
          </div>
          <div>
            <h3 className="text-base-content">Not signed in</h3>
            <p className="text-base-content/65">
              Some features require you to be signed in. <strong>Fix:</strong> Make sure you're logged in before viewing wishlists.
            </p>
          </div>
        </div>
      </div>

      <h2>Quick fixes to try</h2>
      <ol>
        <li>
          <strong>Refresh the page</strong> - Sometimes things just need a quick refresh
        </li>
        <li>
          <strong>Check your groups</strong> - Make sure you've joined the right group
        </li>
        <li>
          <strong>Sign out and back in</strong> - This can fix session issues
        </li>
        <li>
          <strong>Clear your browser cache</strong> - Old data can cause problems
        </li>
      </ol>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <div className="flex items-center gap-2">
          <RefreshCw className="h-4 w-4 text-primary" />
          <p className="text-xs text-base-content/60">
            Try refreshing the page first—it solves most issues!
          </p>
        </div>
      </div>

      <h2>Still can't see it?</h2>
      <p>
        If you've tried everything above and still can't access a wishlist:
      </p>
      <ol>
        <li>Contact the wishlist owner directly and ask them to check their sharing settings</li>
        <li>Have them share a new link or add you to their group</li>
        <li>If you think there's a bug, <a href="/help/contact" className="link link-primary">contact our support team</a></li>
      </ol>

      <div className="alert alert-info mt-4">
        <span>
          <strong>Good to know:</strong> You can never see your own items being dibbed by others—that's on purpose to keep gifts a surprise!
        </span>
      </div>
    </>
  );
}
