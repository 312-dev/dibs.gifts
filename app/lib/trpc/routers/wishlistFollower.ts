import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { WishlistFollower } from '../../../entities/wishlist/WishlistFollower.entity';
import { Wishlist, WishlistStatus, WishlistType, WishlistVisibility } from '../../../entities/wishlist/Wishlist.entity';
import { User } from '../../../entities/user/User.entity';
import { Item } from '../../../entities/item/Item.entity';
import { Dib } from '../../../entities/dib/Dib.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { TRPCError } from '@trpc/server';
import { addEffectiveDisplayFields } from '../../services/user-display.service';
import { NotificationService } from '../../services/notification.service';

export const wishlistFollowerRouter = router({
  /**
   * Follow a wishlist
   */
  follow: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const wishlist = await ctx.em.findOne(Wishlist, { id: input.wishlistId }, { populate: ['owner'] });
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });

      // Cannot follow your own wishlist
      if (wishlist.owner.id === user.id) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Cannot follow your own wishlist' });
      }

      // Check if record exists (active or soft-deleted)
      const existing = await ctx.em.findOne(WishlistFollower, { wishlist, user });
      if (existing) {
        if (existing.unfollowedAt === null) {
          // Already actively following
          return { success: true, alreadyFollowing: true };
        }
        // Re-follow: clear the unfollowedAt timestamp
        existing.unfollowedAt = null;
        existing.followedAt = new Date();
        await ctx.em.flush();

        // Send anonymous notification for public wishlists
        if (wishlist.visibility === WishlistVisibility.PUBLIC) {
          await NotificationService.notifyPublicWishlistFollowed(
            ctx.em,
            wishlist.owner.id,
            wishlist.id,
            wishlist.name
          );
        }

        return { success: true, alreadyFollowing: false };
      }

      const follower = new WishlistFollower(wishlist, user);
      await ctx.em.persistAndFlush(follower);

      // Send anonymous notification for public wishlists
      if (wishlist.visibility === WishlistVisibility.PUBLIC) {
        await NotificationService.notifyPublicWishlistFollowed(
          ctx.em,
          wishlist.owner.id,
          wishlist.id,
          wishlist.name
        );
      }

      return { success: true, alreadyFollowing: false };
    }),

  /**
   * Unfollow a wishlist (soft-delete to prevent auto-re-following)
   */
  unfollow: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      const follower = await ctx.em.findOne(WishlistFollower, {
        wishlist: { id: input.wishlistId },
        user,
      });

      if (!follower) {
        return { success: true, wasFollowing: false };
      }

      if (follower.unfollowedAt !== null) {
        // Already unfollowed
        return { success: true, wasFollowing: false };
      }

      // Soft-delete: set unfollowedAt instead of removing
      follower.unfollowedAt = new Date();
      await ctx.em.flush();
      return { success: true, wasFollowing: true };
    }),

  /**
   * Check if user is following a wishlist (active follows only)
   */
  isFollowing: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) return { isFollowing: false };

      const follower = await ctx.em.findOne(WishlistFollower, {
        wishlist: { id: input.wishlistId },
        user,
        unfollowedAt: null, // Only active follows
      });

      return { isFollowing: !!follower };
    }),

  /**
   * Get follower count for a wishlist (active follows only)
   */
  getCount: protectedProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const count = await ctx.em.count(WishlistFollower, {
        wishlist: { id: input.wishlistId },
        unfollowedAt: null, // Only active follows
      });

      return { count };
    }),

  /**
   * List all wishlists the current user is following (active follows only)
   */
  listFollowed: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

    // Get all active followed wishlists (unfollowedAt is null)
    const follows = await ctx.em.find(
      WishlistFollower,
      { user, unfollowedAt: null },
      { populate: ['wishlist', 'wishlist.owner', 'wishlist.event', 'wishlist.event.group'] }
    );

    if (follows.length === 0) {
      return [];
    }

    const wishlists = follows.map((f) => f.wishlist);
    const wishlistIds = wishlists.map((w) => w.id);

    // Get item counts for all wishlists (excluding drafts)
    const allItems = await ctx.em.find(Item, { wishlist: { id: { $in: wishlistIds } }, isDraft: false });
    const itemCountByWishlist = new Map<string, number>();
    for (const item of allItems) {
      const count = itemCountByWishlist.get(item.wishlist.id) || 0;
      itemCountByWishlist.set(item.wishlist.id, count + 1);
    }

    // Get dib counts
    const allItemIds = allItems.map((i) => i.id);
    const claimedCountByWishlist = new Map<string, number>();
    if (allItemIds.length > 0) {
      const allDibs = await ctx.em.find(Dib, { item: { id: { $in: allItemIds } } });
      const itemToWishlistMap = new Map<string, string>();
      for (const item of allItems) {
        itemToWishlistMap.set(item.id, item.wishlist.id);
      }
      const claimedItemsByWishlist = new Map<string, Set<string>>();
      for (const dib of allDibs) {
        if (!dib.item) continue;
        const wishlistId = itemToWishlistMap.get(dib.item.id);
        if (wishlistId) {
          const claimedItems = claimedItemsByWishlist.get(wishlistId) || new Set();
          claimedItems.add(dib.item.id);
          claimedItemsByWishlist.set(wishlistId, claimedItems);
        }
      }
      for (const [wishlistId, claimedItems] of claimedItemsByWishlist) {
        claimedCountByWishlist.set(wishlistId, claimedItems.size);
      }
    }

    // Get memberships for effective display names
    const ownerIds = [...new Set(wishlists.map((w) => w.owner.id))];
    const groupIds = [...new Set(wishlists.map((w) => w.event?.group?.id).filter(Boolean))] as string[];

    let membershipMap = new Map<string, GroupMembership>();
    if (groupIds.length > 0 && ownerIds.length > 0) {
      const memberships = await ctx.em.find(GroupMembership, {
        user: { id: { $in: ownerIds } },
        group: { id: { $in: groupIds } },
      });
      for (const m of memberships) {
        membershipMap.set(`${m.user.id}-${m.group.id}`, m);
      }
    }

    // Helper function to get next birthday date
    const getNextBirthdayDate = (birthDate: Date): Date => {
      const bd = birthDate instanceof Date ? birthDate : new Date(birthDate);
      const birthMonth = bd.getUTCMonth();
      const birthDay = bd.getUTCDate();
      const today = new Date();
      const thisYearBirthday = new Date(today.getFullYear(), birthMonth, birthDay);
      if (thisYearBirthday < today) {
        thisYearBirthday.setFullYear(today.getFullYear() + 1);
      }
      return thisYearBirthday;
    };

    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const nowTime = now.getTime();

    // Build results
    const results = follows.map((follow) => {
      const wishlist = follow.wishlist;
      const event = wishlist.event;
      const group = event?.group;

      // Find appropriate membership for display name
      let ownerMembership: GroupMembership | null = null;
      if (group) {
        ownerMembership = membershipMap.get(`${wishlist.owner.id}-${group.id}`) ?? null;
      }

      // Calculate event date
      let eventDate: Date | null = null;
      let daysUntil: number | null = null;

      if (event?.startDate) {
        eventDate = new Date(event.startDate);
        eventDate.setHours(0, 0, 0, 0);
        daysUntil = Math.floor((eventDate.getTime() - nowTime) / (1000 * 60 * 60 * 24));
      } else if (wishlist.type === WishlistType.BIRTHDAY && wishlist.owner.birthDate) {
        eventDate = getNextBirthdayDate(wishlist.owner.birthDate);
        daysUntil = Math.floor((eventDate.getTime() - nowTime) / (1000 * 60 * 60 * 24));
      }

      const totalItems = itemCountByWishlist.get(wishlist.id) || 0;
      const claimedItems = claimedCountByWishlist.get(wishlist.id) || 0;

      return {
        id: wishlist.id,
        name: wishlist.name,
        type: wishlist.type,
        status: wishlist.status,
        ...addEffectiveDisplayFields('owner', wishlist.owner, ownerMembership),
        ownerId: wishlist.owner.id,
        event: event
          ? {
              id: event.id,
              name: event.name,
              icon: event.icon,
              startDate: event.startDate,
              listMode: event.listMode,
            }
          : null,
        group: group
          ? {
              id: group.id,
              name: group.name,
              avatarUrl: group.avatarUrl,
            }
          : null,
        eventDate,
        daysUntil,
        totalItems,
        claimedItems,
        remainingItems: totalItems - claimedItems,
        followedAt: follow.followedAt,
      };
    });

    // Sort by event date (soonest first)
    results.sort((a, b) => {
      if (a.eventDate && b.eventDate) {
        return a.eventDate.getTime() - b.eventDate.getTime();
      }
      if (a.eventDate) return -1;
      if (b.eventDate) return 1;
      return (a.ownerEffectiveDisplayName || '').localeCompare(b.ownerEffectiveDisplayName || '');
    });

    return results;
  }),
});
