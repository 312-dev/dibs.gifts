import { Mail, UserPlus, Link as LinkIcon, Check, Clock } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { Badge } from '@/shared/ui/badge';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'inviting-members',
  title: 'Inviting People to Your Group',
  description: 'Learn how to send email invites and manage pending invitations.',
  category: 'groups',
  tags: ['group', 'invite', 'members', 'email', 'add people'],
  lastUpdated: '2025-01-15',
  readingTime: 3,
  relatedArticles: ['creating-group', 'joining-group'],
};

export default function InvitingMembersArticle() {
  return (
    <>
      <p className="lead">
        A group isn't much fun with just you! Here's how to invite
        family and friends to join.
      </p>

      <h2>How invites work</h2>
      <p>
        You send an invite using someone's email address. They'll get an email
        with a link to join your group. If they're new to dib.gifts, they can
        create an account when they accept.
      </p>

      <h2>Sending an invite</h2>
      <ol>
        <li>
          <strong>Go to your group</strong> - Open the group you want to add people to.
        </li>
        <li>
          <strong>Open settings</strong> - Look for the settings or invite option.
        </li>
        <li>
          <strong>Enter their email</strong> - Type in the email address of the person you want to invite.
        </li>
        <li>
          <strong>Send!</strong> - Click to send the invitation.
        </li>
      </ol>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">Use this button to invite people:</p>
        <Button size="sm" leftIcon={<UserPlus className="h-3.5 w-3.5" />}>
          Invite Member
        </Button>
      </div>

      <h2>What the invite looks like</h2>
      <p>
        The person you invite will get an email like this:
      </p>

      <div className="not-prose my-4 p-3 bg-base-100 border border-base-300/50 rounded-lg">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center shrink-0">
            <Mail className="h-4 w-4 text-primary" />
          </div>
          <div>
            <p className="font-semibold text-sm text-base-content">You're invited to join a group!</p>
            <p className="text-xs text-base-content/65 mt-1">
              Sarah invited you to join "The Smith Family" on dib.gifts.
            </p>
            <Button size="sm" className="mt-2">
              Accept Invitation
            </Button>
          </div>
        </div>
      </div>

      <h2>Tracking invites</h2>
      <p>
        You can see who you've invited and whether they've joined yet:
      </p>

      <div className="not-prose space-y-2 my-4">
        <div className="flex items-center justify-between p-2.5 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 text-base-content/50" />
            <span className="text-sm text-base-content">john@example.com</span>
          </div>
          <Badge variant="success" size="sm">Joined</Badge>
        </div>

        <div className="flex items-center justify-between p-2.5 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2">
            <Mail className="h-3.5 w-3.5 text-base-content/50" />
            <span className="text-sm text-base-content">jane@example.com</span>
          </div>
          <Badge variant="warning" size="sm">Pending</Badge>
        </div>
      </div>

      <h2>If they don't see the email</h2>
      <p>
        Sometimes invite emails end up in spam. Tell your invitee to:
      </p>
      <ul>
        <li>Check their spam or junk folder</li>
        <li>Search for emails from dib.gifts or noreply@dibgifts.com</li>
        <li>Make sure they typed their email correctly when you invited them</li>
      </ul>
      <p>
        If needed, you can cancel the invite and send a new one.
      </p>

      <h2>Who can send invites?</h2>
      <p>
        By default, only group admins can invite new members. But admins can change
        this in the group settings to allow all members to invite others.
      </p>

      <div className="alert alert-info mt-4">
        <span>
          <strong>Tip:</strong> Invite everyone before a big event so they have time to set up their wishlists!
        </span>
      </div>
    </>
  );
}
