import { Users, Image, Settings } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'creating-group',
  title: 'Creating a Group',
  description: 'Learn how to create a new group for your family or friends.',
  category: 'groups',
  tags: ['group', 'create', 'family', 'friends', 'new'],
  lastUpdated: '2025-01-15',
  readingTime: 3,
  relatedArticles: ['inviting-members', 'joining-group'],
};

export default function CreatingGroupArticle() {
  return (
    <>
      <p className="lead">
        Groups are how you connect with family and friends on dib.gifts.
        Everyone in a group can see each other's wishlists.
      </p>

      <h2>What is a group?</h2>
      <p>
        A group is like a circle of people who share wishlists with each other.
        You might have:
      </p>
      <ul>
        <li>A group for your immediate family</li>
        <li>A group for your extended family</li>
        <li>A group for close friends</li>
        <li>A group for coworkers</li>
      </ul>
      <p>
        You can be in multiple groups at the same time!
      </p>

      <h2>How to create a group</h2>
      <ol>
        <li>
          <strong>Go to Groups</strong> - Click "Groups" in the menu.
        </li>
        <li>
          <strong>Click Create</strong> - Look for the "Create Group" button.
        </li>
        <li>
          <strong>Name your group</strong> - Give it a name everyone will recognize
          (like "The Johnson Family" or "Book Club").
        </li>
        <li>
          <strong>Add a picture</strong> - Upload a group photo or pick a fun banner (optional).
        </li>
        <li>
          <strong>Create!</strong> - Click to create your group.
        </li>
      </ol>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">Click one of these buttons to start:</p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" leftIcon={<Users className="h-4 w-4" />}>
            Join
          </Button>
          <Button size="sm">
            + Create
          </Button>
        </div>
      </div>

      <h2>After creating your group</h2>
      <p>
        Once your group exists, you'll want to:
      </p>

      <div className="not-prose space-y-2 my-4">
        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-7 h-7 rounded bg-primary/15 flex items-center justify-center shrink-0">
            <Users className="h-3.5 w-3.5 text-primary" />
          </div>
          <div>
            <h3 className="text-base-content">Invite people</h3>
            <p className="text-base-content/65">Send email invites to family and friends</p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-7 h-7 rounded bg-secondary/15 flex items-center justify-center shrink-0">
            <Image className="h-3.5 w-3.5 text-secondary" />
          </div>
          <div>
            <h3 className="text-base-content">Customize the look</h3>
            <p className="text-base-content/65">Add a banner image to make it feel like yours</p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-7 h-7 rounded bg-neutral/15 flex items-center justify-center shrink-0">
            <Settings className="h-3.5 w-3.5 text-neutral" />
          </div>
          <div>
            <h3 className="text-base-content">Check the settings</h3>
            <p className="text-base-content/65">Decide who can invite new members and other options</p>
          </div>
        </div>
      </div>

      <h2>You're the admin</h2>
      <p>
        When you create a group, you automatically become its admin. This means you can:
      </p>
      <ul>
        <li>Invite new members</li>
        <li>Remove members if needed</li>
        <li>Change the group's name and picture</li>
        <li>Make other people admins too</li>
        <li>Delete the group</li>
      </ul>

      <div className="alert alert-info mt-4">
        <span>
          <strong>Tip:</strong> Have more than one admin in case you're not available. Make trusted family members admins in group settings.
        </span>
      </div>
    </>
  );
}
