import { Mail, Lock, ArrowRight } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'creating-account',
  title: 'Creating Your Account',
  description: 'Learn how to sign up for dib.gifts using email or password.',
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
        Creating an account is quick and easy. You can sign up with just your email address.
      </p>

      <h2>Two ways to sign in</h2>
      <p>
        You can choose how you want to sign in to dib.gifts:
      </p>

      <div className="not-prose grid gap-2 sm:grid-cols-2 my-4">
        <div className="p-3 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center">
              <Mail className="h-3.5 w-3.5 text-primary" />
            </div>
            <h3 className="text-base-content">Magic Link</h3>
            <span className="badge badge-success badge-xs">Recommended</span>
          </div>
          <p className="text-base-content/65">
            We send you an email with a special link. Click it to sign in—no password needed!
          </p>
        </div>

        <div className="p-3 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <div className="w-7 h-7 rounded-lg bg-neutral/15 flex items-center justify-center">
              <Lock className="h-3.5 w-3.5 text-neutral" />
            </div>
            <h3 className="text-base-content">Password</h3>
          </div>
          <p className="text-base-content/65">
            Create a password and use it to sign in. Good if you prefer traditional logins.
          </p>
        </div>
      </div>

      <h2>How to sign up</h2>
      <ol>
        <li>
          <strong>Go to the sign in page</strong> - Click "Sign In" in the top corner.
        </li>
        <li>
          <strong>Enter your email</strong> - Type in the email address you want to use.
        </li>
        <li>
          <strong>Choose your method</strong> - Click "Send Magic Link" or set a password.
        </li>
        <li>
          <strong>Check your email</strong> - If you chose magic link, click the link in your email.
        </li>
        <li>
          <strong>You're in!</strong> - Start setting up your profile.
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
        Once you're signed in, you'll see a welcome screen. From there you can:
      </p>
      <ul>
        <li>Add your name and profile picture</li>
        <li>Set your birthday (for birthday wishlists)</li>
        <li>Create your first wishlist</li>
        <li>Join a group if someone invited you</li>
      </ul>

      <div className="alert alert-warning mt-4">
        <span>
          <strong>Can't find the magic link email?</strong> Check your spam folder. The email comes from noreply@dibgifts.com.
        </span>
      </div>
    </>
  );
}
