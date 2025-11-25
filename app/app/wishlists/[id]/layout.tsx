import type { Metadata } from 'next';
import { getORM } from '@/lib/db/orm';
import { Wishlist, WishlistType } from '@/entities/wishlist/Wishlist.entity';
import { User } from '@/entities/user/User.entity';
import { Event } from '@/entities/event/Event.entity';
import { Group } from '@/entities/group/Group.entity';
import { GroupMembership } from '@/entities/group/GroupMembership.entity';
import { auth } from '@/lib/auth/auth-options';
import { getPossessive } from '@/lib/utils/wishlist-name';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  // Base metadata for non-public wishlists
  const baseMetadata: Metadata = {
    robots: {
      index: false, // Wishlists are private by default
      follow: false,
    },
  };

  try {
    const [session, orm] = await Promise.all([auth(), getORM()]);
    const em = orm.em.fork();

    // Use fields instead of populate to avoid Turbopack entity hydration issues
    const wishlist = await em.findOne(Wishlist, { id }, { fields: ['name', 'type', 'owner', 'event'] });

    if (!wishlist) {
      return {
        ...baseMetadata,
        title: 'Wishlist',
        description: 'View and manage this wishlist on dib.gifts.',
      };
    }

    // Fetch related entities separately using their IDs
    const ownerId = typeof wishlist.owner === 'string' ? wishlist.owner : wishlist.owner?.id;
    const eventId = typeof wishlist.event === 'string' ? wishlist.event : wishlist.event?.id;

    const [owner, event] = await Promise.all([
      ownerId ? em.findOne(User, { id: ownerId }, { fields: ['displayName', 'email'] }) : null,
      eventId ? em.findOne(Event, { id: eventId }, { fields: ['name', 'icon', 'group'] }) : null,
    ]);

    // Fetch group if event exists
    const groupId = event ? (typeof event.group === 'string' ? event.group : event.group?.id) : null;
    const group = groupId ? await em.findOne(Group, { id: groupId }, { fields: ['id'] }) : null;

    // Build title and description based on wishlist type
    let title: string;
    let description: string;

    if (owner) {
      const isOwnWishlist = owner.email === session?.user?.email;
      let ownerName = owner.displayName || 'Someone';

      // Try to get group-specific display name if this is an event wishlist
      if (group && ownerId) {
        const membership = await em.findOne(GroupMembership, {
          user: { id: ownerId },
          group: { id: group.id },
        });
        if (membership?.perGroupDisplayName) {
          ownerName = membership.perGroupDisplayName;
        }
      }

      if (event) {
        const emoji = event.icon || '🎁';
        title = `${emoji} ${getPossessive(ownerName)} List`;
        description = `View ${getPossessive(ownerName)} wishlist for ${event.name}. See gift ideas and coordinate with others to avoid duplicate gifts.`;
      } else if (wishlist.type === WishlistType.BIRTHDAY) {
        title = isOwnWishlist ? '🎂 My Birthday' : `🎂 ${getPossessive(ownerName)} Birthday`;
        description = isOwnWishlist
          ? 'Manage your birthday wishlist. Add gift ideas for friends and family.'
          : `View ${getPossessive(ownerName)} birthday wishlist. See gift ideas and dib items to coordinate gift-giving.`;
      } else {
        title = wishlist.name;
        description = `View ${getPossessive(ownerName)} wishlist "${wishlist.name}". Browse gift ideas and coordinate with others.`;
      }
    } else {
      // No owner - use wishlist name directly
      title = wishlist.name;
      description = `View wishlist "${wishlist.name}". Browse gift ideas and coordinate with others.`;
    }

    return {
      ...baseMetadata,
      title: title,
      description,
      openGraph: {
        title: title,
        description,
        type: 'website',
      },
    };
  } catch (error) {
    console.error('generateMetadata error:', error);
    // Fall through to default
  }

  return {
    ...baseMetadata,
    title: 'Wishlist',
    description: 'View and manage this wishlist on dib.gifts.',
  };
}

export default function WishlistDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
