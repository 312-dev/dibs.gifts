import { User, Camera, Mail, Bell, Shield } from 'lucide-react';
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
        Your profile is how other people see you on dib.gifts.
        Here's how to keep it up to date!
      </p>

      <h2>Finding your profile settings</h2>
      <ol>
        <li>Click on your profile picture in the top-right corner</li>
        <li>Select "Account" from the menu</li>
        <li>You'll see all your profile options</li>
      </ol>

      <h2>Changing your name</h2>
      <p>
        Your display name is how others see you in groups and wishlists.
        To change it:
      </p>
      <ol>
        <li>Go to Account settings</li>
        <li>Find the "Display Name" field</li>
        <li>Type your new name</li>
        <li>Click "Save Changes"</li>
      </ol>

      <div className="not-prose my-6 p-4 bg-base-200 rounded-lg">
        <div className="flex items-center gap-3">
          <User className="h-5 w-5 text-primary" />
          <p className="text-sm text-base-content/70">
            Use your real name or nickname so family and friends can find you!
          </p>
        </div>
      </div>

      <h2>Updating your profile photo</h2>
      <p>
        Adding a photo helps others recognize you. Here's how:
      </p>
      <ol>
        <li>Go to Account settings</li>
        <li>Click on your current photo (or the placeholder)</li>
        <li>Choose a new photo from your device</li>
        <li>Crop and adjust if needed</li>
        <li>Click "Save"</li>
      </ol>

      <div className="not-prose my-6 p-4 bg-base-200 rounded-lg">
        <div className="flex items-center gap-3">
          <Camera className="h-5 w-5 text-success" />
          <div>
            <p className="font-medium text-base-content">Good photo tips:</p>
            <ul className="text-sm text-base-content/70 mt-1">
              <li>• Use a clear photo of your face</li>
              <li>• Square images work best</li>
              <li>• File size under 5MB</li>
            </ul>
          </div>
        </div>
      </div>

      <h2>Changing your email</h2>
      <p>
        Your email is used for signing in and notifications. To change it:
      </p>
      <ol>
        <li>Go to Account settings</li>
        <li>Find "Email Address"</li>
        <li>Click "Change Email"</li>
        <li>Enter your new email address</li>
        <li>We'll send a verification link to confirm it's yours</li>
      </ol>

      <div className="alert alert-warning my-6">
        <span>
          <strong>Important:</strong> You'll need access to your new email
          to complete the change. Check your inbox (and spam folder)!
        </span>
      </div>

      <h2>Notification preferences</h2>
      <p>
        Control how dib.gifts contacts you:
      </p>

      <div className="not-prose space-y-3 my-6">
        <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-info" />
            <span className="text-sm">Email notifications</span>
          </div>
          <span className="text-xs text-base-content/60">Dibs, comments, invites</span>
        </div>

        <div className="flex items-center justify-between p-3 bg-base-200 rounded-lg">
          <div className="flex items-center gap-3">
            <Bell className="h-5 w-5 text-warning" />
            <span className="text-sm">Event reminders</span>
          </div>
          <span className="text-xs text-base-content/60">Upcoming events</span>
        </div>
      </div>

      <h2>Privacy and security</h2>
      <p>
        Your account security matters. You can:
      </p>
      <ul>
        <li>Change your password (if using email/password login)</li>
        <li>See your active sessions</li>
        <li>Delete your account if needed</li>
      </ul>

      <div className="not-prose my-6 p-4 bg-base-200 rounded-lg">
        <div className="flex items-center gap-3">
          <Shield className="h-5 w-5 text-success" />
          <p className="text-sm text-base-content/70">
            We never share your email with anyone outside dib.gifts.
          </p>
        </div>
      </div>
    </>
  );
}
