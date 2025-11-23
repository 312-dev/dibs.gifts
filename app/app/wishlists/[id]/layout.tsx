import type { Metadata } from 'next';
import { getORM } from '@/lib/db/orm';
import { Wishlist, WishlistType } from '@/entities/wishlist/Wishlist.entity';
import { GroupMembership } from '@/entities/group/GroupMembership.entity';
import { auth } from '@/lib/auth/auth-options';
import { getEffectiveDisplayName } from '@/lib/utils/identity';

type Props = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;

  try {
    const [session, orm] = await Promise.all([auth(), getORM()]);
    const em = orm.em.fork();
    const wishlist = await em.findOne(
      Wishlist,
      { id },
      { populate: ['owner', 'event', 'event.group'] }
    );

    if (wishlist) {
      const isOwnWishlist = wishlist.owner?.email === session?.user?.email;

      // Get effective display name (respects per-group display name)
      let ownerMembership: GroupMembership | null = null;
      if (wishlist.event?.group) {
        ownerMembership = await em.findOne(GroupMembership, {
          user: wishlist.owner,
          group: wishlist.event.group,
        });
      }
      const ownerName = getEffectiveDisplayName(wishlist.owner, ownerMembership);

      // Match the page rendering logic exactly:
      // - EVENT wishlists: "{emoji} {owner}'s List"
      // - BIRTHDAY wishlists: "My Birthday" or "{owner}'s Birthday"
      // - CUSTOM wishlists: just the wishlist name
      if (wishlist.event) {
        const emoji = wishlist.event.icon || '🎁';
        return {
          title: `${emoji} ${ownerName}'s List | dib.gifts`,
        };
      } else if (wishlist.type === WishlistType.BIRTHDAY) {
        return {
          title: isOwnWishlist ? '🎂 My Birthday | dib.gifts' : `🎂 ${ownerName}'s Birthday | dib.gifts`,
        };
      } else {
        return {
          title: `${wishlist.name} | dib.gifts`,
        };
      }
    }
  } catch (error) {
    console.error('generateMetadata error:', error);
    // Fall through to default
  }

  return {
    title: 'Wishlist | dib.gifts',
  };
}

export default function WishlistDetailLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
