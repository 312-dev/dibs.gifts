import { Mail, Users, Check } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'joining-group',
  title: 'Joining a Group',
  description: 'Learn how to join a family or friend group when someone invites you.',
  category: 'getting-started',
  tags: ['group', 'join', 'invite', 'family', 'friends'],
  lastUpdated: '2025-01-15',
  readingTime: 2,
  relatedArticles: ['welcome-to-dib-gifts', 'creating-group'],
};

export default function JoiningGroupArticle() {
  return (
    <>
      <p className="lead">
        Groups are how you connect with family or friends. Here’s how to join when someone invites you.
      </p>

      <h2>Getting an invite</h2>
      <p>
        A current member sends an invite using your email. You’ll receive a message that looks like this:
      </p>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg border border-base-300/50">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
            <Mail className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-sm text-base-content">You've been invited to join a group!</p>
            <p className="text-xs text-base-content/65 mt-1">
              John Smith invited you to join "The Smith Family" on Dibgifts.
            </p>
            <Button size="sm" className="mt-2">
              Accept Invite
            </Button>
          </div>
        </div>
      </div>

      <h2>How to accept</h2>
      <ol>
        <li>
          <strong>Check email</strong> – Look for the Dibgifts invite.
        </li>
        <li>
          <strong>Click the button</strong> – Use the “Accept Invite” button or link.
        </li>
        <li>
          <strong>Sign in or create account</strong> – We’ll guide you if you’re new.
        </li>
        <li>
          <strong>You’re in</strong> – You can now see wishlists shared to that group.
        </li>
      </ol>

      <h2>If you’re already signed in</h2>
      <p>
        Pending invites appear:
      </p>
      <ul>
        <li>The notification bell at the top of the page</li>
        <li>The Groups page</li>
      </ul>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">Pending invites show up like this:</p>
        <div className="flex items-center gap-3 p-2.5 bg-base-100 rounded-lg border border-primary/20">
          <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center">
            <Users className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium text-base-content">The Smith Family</p>
            <p className="text-xs text-base-content/60">Invited by John Smith</p>
          </div>
          <Button size="sm" leftIcon={<Check className="h-3.5 w-3.5" />}>
            Accept
          </Button>
        </div>
      </div>

      <h2>After joining</h2>
      <p>
        In the group you can:
      </p>
      <ul>
        <li>See everyone else's wishlists</li>
        <li>Dib items you want to buy</li>
        <li>Share your own wishlists with the group</li>
        <li>Get notified about group activity</li>
      </ul>

      <div className="alert alert-info mt-4">
        <span>
          <strong>Didn’t get it?</strong> Check spam/junk or ask them to resend.
        </span>
      </div>
    </>
  );
}
