import type { Metadata } from 'next';
import { getORM } from '@/lib/db/orm';
import { Wishlist, WishlistType } from '@/entities/wishlist/Wishlist.entity';
import { GroupMembership } from '@/entities/group/GroupMembership.entity';
import { auth } from '@/lib/auth/auth-options';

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

    const wishlist = await em.findOne(
      Wishlist,
      { id },
      { populate: ['owner', 'event', 'event.group'] }
    );

    if (!wishlist) {
      return {
        ...baseMetadata,
        title: 'Wishlist',
        description: 'View and manage this wishlist on dib.gifts.',
      };
    }

    // Build title and description based on wishlist type
    let title: string;
    let description: string;

    if (wishlist.owner) {
      const isOwnWishlist = wishlist.owner.email === session?.user?.email;
      let ownerName = wishlist.owner.displayName || 'Someone';

      // Try to get group-specific display name if this is an event wishlist
      if (wishlist.event?.group) {
        const membership = await em.findOne(GroupMembership, {
          user: wishlist.owner,
          group: wishlist.event.group,
        });
        if (membership?.perGroupDisplayName) {
          ownerName = membership.perGroupDisplayName;
        }
      }

      if (wishlist.event) {
        const emoji = wishlist.event.icon || '🎁';
        title = `${emoji} ${ownerName}'s List`;
        description = `View ${ownerName}'s wishlist for ${wishlist.event.name}. See gift ideas and coordinate with others to avoid duplicate gifts.`;
      } else if (wishlist.type === WishlistType.BIRTHDAY) {
        title = isOwnWishlist ? '🎂 My Birthday' : `🎂 ${ownerName}'s Birthday`;
        description = isOwnWishlist
          ? 'Manage your birthday wishlist. Add gift ideas for friends and family.'
          : `View ${ownerName}'s birthday wishlist. See gift ideas and claim items to coordinate gift-giving.`;
      } else {
        title = wishlist.name;
        description = `View ${ownerName}'s wishlist "${wishlist.name}". Browse gift ideas and coordinate with others.`;
      }
    } else {
      // No owner - use wishlist name directly
      title = wishlist.name;
      description = `View wishlist "${wishlist.name}". Browse gift ideas and coordinate with others.`;
    }

    return {
      ...baseMetadata,
      title: `${title} | dib.gifts`,
      description,
      openGraph: {
        title: `${title} | dib.gifts`,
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
    title: 'Wishlist | dib.gifts',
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
