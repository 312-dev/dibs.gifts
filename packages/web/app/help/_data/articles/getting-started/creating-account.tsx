import { Mail, Lock, ArrowRight } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'creating-account',
  title: 'Creating Your Account',
  description: 'Learn how to sign up for Dibgifts using email or password.',
  category: 'getting-started',
  tags: ['account', 'signup', 'registration', 'email', 'password'],
  lastUpdated: '2025-01-15',
  readingTime: 2,
  relatedArticles: ['welcome-to-dib-gifts', 'first-wishlist'],
};

export default function CreatingAccountArticle() {
  return (
    <>
      <p className="lead">
        Signing up takes under a minute. All you need is an email address.
      </p>

      <h2>Two ways to sign in</h2>
      <p>
        Choose whichever feels easiest:
      </p>

      <div className="not-prose grid gap-2 sm:grid-cols-2 my-4">
        <div className="p-3 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
              <Mail className="h-3.5 w-3.5 text-primary" />
            </div>
            <h3 className="text-base-content">Email Link</h3>
            <span className="badge badge-success badge-xs">Recommended</span>
          </div>
          <p className="text-base-content/65">
            We email you a one‑time link. Click it and you’re in—no password to remember.
          </p>
        </div>

        <div className="p-3 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-lg bg-neutral/15 flex items-center justify-center">
              <Lock className="h-3.5 w-3.5 text-neutral" />
            </div>
            <h3 className="text-base-content">Password Login</h3>
          </div>
          <p className="text-base-content/65">
            Create a password and use it each time. Good if you prefer a familiar sign‑in.
          </p>
        </div>
      </div>

      <h2>How to sign up</h2>
      <ol>
        <li>
          <strong>Open the sign in page</strong> – Click “Sign In” in the top corner.
        </li>
        <li>
          <strong>Enter your email</strong> – Type the address you’ll use.
        </li>
        <li>
          <strong>Pick a method</strong> – Click “Send Link” or choose “Use Password”.
        </li>
        <li>
          <strong>Check your email</strong> – If you chose the email link option, click the link we sent.
        </li>
        <li>
          <strong>You’re in</strong> – Finish your profile or make a wishlist.
        </li>
      </ol>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">Here's what the sign in button looks like:</p>
        <Button size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
          Sign In
        </Button>
      </div>

      <h2>After you sign up</h2>
      <p>
        After your first sign‑in you can immediately:
      </p>
      <ul>
        <li>Set your name and profile picture</li>
        <li>Add your birthday (enables birthday wishlists)</li>
        <li>Create your first wishlist</li>
        <li>Accept any pending group invites</li>
      </ul>

      <div className="alert alert-warning mt-4">
        <span>
          <strong>Didn’t get the email link?</strong> Check spam/junk. It’s sent from noreply@dibgifts.com.
        </span>
      </div>
    </>
  );
}
