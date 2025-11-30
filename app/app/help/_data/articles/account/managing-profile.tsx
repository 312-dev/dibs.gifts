import { User, Key, Gift, MapPin, Bell, DollarSign, Palette, Home, Shield } from 'lucide-react';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'managing-profile',
  title: 'Managing Your Profile',
  description: 'Learn how to update your name, photo, email, and notification settings.',
  category: 'account',
  tags: ['profile', 'settings', 'name', 'photo', 'email', 'notifications'],
  lastUpdated: '2025-01-15',
  readingTime: 3,
  relatedArticles: ['privacy-settings', 'notification-settings'],
};

export default function ManagingProfileArticle() {
  return (
    <>
      <p className="lead">
        Your profile is how other people see you on Dibgifts.
        Here's how to keep it up to date!
      </p>

      <h2>Finding your account settings</h2>
      <ol>
        <li>Click on your profile picture in the top-right corner</li>
        <li>Select "Account" from the menu</li>
        <li>You'll see all your account sections in a sidebar</li>
      </ol>

      <h2>Account sections</h2>
      <p>
        Your account page is organized into several sections. Click any section in the sidebar to jump directly to it:
      </p>

      <div className="not-prose space-y-2 my-4">
        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <User className="h-5 w-5 text-primary" />
          <div>
            <span className="font-medium text-base-content">Identity</span>
            <p className="text-xs text-base-content/60">Display name, birthday, and profile photo</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <Key className="h-5 w-5 text-primary" />
          <div>
            <span className="font-medium text-base-content">Email & Security</span>
            <p className="text-xs text-base-content/60">Email address and password settings</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <Gift className="h-5 w-5 text-primary" />
          <div>
            <span className="font-medium text-base-content">Gift Preferences</span>
            <p className="text-xs text-base-content/60">Tell others what you like or don't like</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <MapPin className="h-5 w-5 text-primary" />
          <div>
            <span className="font-medium text-base-content">Shipping Address</span>
            <p className="text-xs text-base-content/60">Address for items marked "ship directly to me"</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <Bell className="h-5 w-5 text-primary" />
          <div>
            <span className="font-medium text-base-content">Notifications</span>
            <p className="text-xs text-base-content/60">Control email notifications and reminders</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <DollarSign className="h-5 w-5 text-primary" />
          <div>
            <span className="font-medium text-base-content">Group Dibs</span>
            <p className="text-xs text-base-content/60">Settings for group gift purchases</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <Palette className="h-5 w-5 text-primary" />
          <div>
            <span className="font-medium text-base-content">Appearance</span>
            <p className="text-xs text-base-content/60">Theme (light/dark) and zoom settings</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <Home className="h-5 w-5 text-primary" />
          <div>
            <span className="font-medium text-base-content">Landing Page</span>
            <p className="text-xs text-base-content/60">Choose what you see when you sign in</p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-base-200/60 rounded-lg">
          <Shield className="h-5 w-5 text-primary" />
          <div>
            <span className="font-medium text-base-content">Privacy & Data</span>
            <p className="text-xs text-base-content/60">Export data or delete your account</p>
          </div>
        </div>
      </div>

      <h2>Changing your display name</h2>
      <p>
        Your display name is how others see you in groups and wishlists.
        Changes save automatically as you type.
      </p>

      <div className="alert alert-info my-4">
        <span>
          <strong>Tip:</strong> Use your real name or nickname so family and friends can recognize you!
        </span>
      </div>

      <h2>Updating your profile photo</h2>
      <p>
        Click on your avatar in the Identity section to upload a new photo.
        You can also choose from auto-generated avatar styles if you prefer not to use a photo.
      </p>

      <h2>Changing your email</h2>
      <p>
        In the Email & Security section, click "Change" next to your email address.
        You'll receive a verification link at your new address to confirm the change.
      </p>

      <div className="alert alert-warning my-4">
        <span>
          <strong>Important:</strong> Check your spam folder if you don't see the verification email!
        </span>
      </div>

      <h2>Setting a password</h2>
      <p>
        You can sign in with either a magic link (sent to your email) or a password.
        In the Email & Security section, you can set, change, or remove your password.
      </p>

      <h2>Who can see your shipping address?</h2>
      <p>
        Your shipping address is private by default. It’s shown on a wishlist only when:
      </p>
      <ul>
        <li>You are viewing your own wishlist</li>
        <li>There are items marked “ship directly to me” and the viewer is in one of your shared groups</li>
        <li>There are items marked “ship directly to me” and the viewer is a collaborator on that wishlist</li>
      </ul>
      <p>
        People with just a share link (not in your groups) cannot see your address.
      </p>
    </>
  );
}
