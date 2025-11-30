import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Dib, DibType } from '../../../entities/dib/Dib.entity';
import { Item } from '../../../entities/item/Item.entity';
import { User } from '../../../entities/user/User.entity';
import { Wishlist, WishlistType, WishlistStatus } from '../../../entities/wishlist/Wishlist.entity';
import { Group } from '../../../entities/group/Group.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { Event } from '../../../entities/event/Event.entity';
import { TRPCError } from '@trpc/server';
import { getEffectiveUserDisplay } from '../../utils/identity';
import { addEffectiveDisplayFields } from '../../services/user-display.service';

/**
 * Calculate the spending amount for a dib, accounting for group dibs
 * For group dibs: uses contributionAmount
 * For individual dibs: uses item price * quantity
 */
function getDibSpendingAmount(dib: Dib, item: { price?: number | null; quantity?: number }): number {
  // For group dibs, use the contribution amount
  if (dib.type === DibType.GROUP_INITIATOR || dib.type === DibType.GROUP_PARTICIPANT) {
    if (dib.contributionAmount != null) {
      return Number(dib.contributionAmount);
    }
    // Fallback: if no contribution amount set, calculate based on item price
    const price = item.price != null ? Number(item.price) : 0;
    return price > 0 ? price : 0;
  }

  // For individual dibs, use item price * dib quantity
  const price = item.price != null ? Number(item.price) : 0;
  if (price > 0) {
    return price * (dib.quantity || 1);
  }
  return 0;
}

export const spendRouter = router({
  /**
   * Calculate total spending for current user on a specific wishlist owner
   */
  getSpendingByWishlistOwner: protectedProcedure
    .input(
      z.object({
        wishlistId: z.string(),
      })
    )
    .query(async ({ ctx, input }) => {
      const currentUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!currentUser) throw new TRPCError({ code: 'NOT_FOUND' });

      // Get the wishlist to find the owner
      const wishlist = await ctx.em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event', 'event.group'] }
      );
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND' });

      const wishlistOwner = wishlist.owner;
      const groupId = (wishlist.event as { group?: { id: string } } | undefined)?.group?.id;

      // Find all dibs by current user on items in wishlists owned by this person
      const allWishlistsByOwner = await ctx.em.find(Wishlist, { owner: wishlistOwner });
      const wishlistIds = allWishlistsByOwner.map((wl) => wl.id);

      // Get all items from these wishlists
      const items = await ctx.em.find(
        Item,
        { wishlist: { id: { $in: wishlistIds } } },
        { populate: ['dibs', 'dibs.user', 'wishlist'] }
      );

      // Calculate total spent for items where current user has called dibs
      let totalSpent = 0;
      let itemsClaimed = 0;

      for (const item of items) {
        const dibsArray = Array.from(item.dibs.getItems());
        const userDib = dibsArray.find((dib) => dib.user.id === currentUser.id);

        if (userDib) {
          // Use contribution-aware spending calculation
          totalSpent += getDibSpendingAmount(userDib, item);
          itemsClaimed++;
        }
      }

      // Determine spend limit (priority: group per-member > group default > user personal > null)
      let spendLimit: number | null = null;

      if (groupId) {
        const group = await ctx.em.findOne(Group, { id: groupId });
        if (group?.settings?.spendLimitsEnabled) {
          // Check per-member limit first
          if (group.settings.perMemberLimits?.[wishlistOwner.id]) {
            spendLimit = group.settings.perMemberLimits[wishlistOwner.id];
          } else if (group.settings.defaultSpendLimit) {
            spendLimit = group.settings.defaultSpendLimit;
          }
        }
      }

      // Fall back to user's personal limit if no group limit
      if (spendLimit === null && currentUser.spendLimits?.[wishlistOwner.id]) {
        const userLimit = currentUser.spendLimits[wishlistOwner.id];
        if (userLimit.enabled) {
          spendLimit = userLimit.limit;
        }
      }

      return {
        totalSpent,
        spendLimit,
        itemsClaimed,
        wishlistOwnerId: wishlistOwner.id,
        wishlistOwnerName: wishlistOwner.displayName,
        hasLimit: spendLimit !== null,
      };
    }),

  /**
   * Get spending overview for all people the current user is shopping for
   */
  getMySpendingOverview: protectedProcedure.query(async ({ ctx }) => {
    const currentUser = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!currentUser) throw new TRPCError({ code: 'NOT_FOUND' });

    // Find all dibs by current user
    const allDibs = await ctx.em.find(
      Dib,
      { user: currentUser },
      { populate: ['item', 'item.wishlist', 'item.wishlist.owner'] }
    );

    // Group by wishlist owner
    const spendingByOwner: {
      [ownerId: string]: {
        ownerId: string;
        ownerName: string;
        totalSpent: number;
        itemsClaimed: number;
        spendLimit: number | null;
      };
    } = {};

    for (const dib of allDibs) {
      const item = dib.item as { price?: number; quantity?: number; wishlist: { owner: { id: string; displayName: string } } };
      const wishlist = item.wishlist;
      const owner = wishlist.owner;

      if (!spendingByOwner[owner.id]) {
        spendingByOwner[owner.id] = {
          ownerId: owner.id,
          ownerName: owner.displayName,
          totalSpent: 0,
          itemsClaimed: 0,
          spendLimit: null,
        };
      }

      // Use contribution-aware spending calculation
      spendingByOwner[owner.id].totalSpent += getDibSpendingAmount(dib, item);
      spendingByOwner[owner.id].itemsClaimed++;
    }

    // Add spend limits from user settings
    if (currentUser.spendLimits) {
      for (const [ownerId, limitConfig] of Object.entries(currentUser.spendLimits)) {
        if (spendingByOwner[ownerId] && limitConfig.enabled) {
          spendingByOwner[ownerId].spendLimit = limitConfig.limit;
        }
      }
    }

    return Object.values(spendingByOwner);
  }),

  /**
   * Get current user's spending breakdown by recipient for a specific event
   * Used for the spending ratio visualization bar
   */
  getCurrentUserEventSpending: protectedProcedure
    .input(
      z.object({
        eventId: z.string(),
      })
    )
    .query(async ({ ctx, input }) => {
      const currentUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!currentUser) throw new TRPCError({ code: 'NOT_FOUND' });

      // Get the event with its group
      const event = await ctx.em.findOne(
        Event,
        { id: input.eventId },
        { populate: ['group'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });

      // Get all active wishlists for this event
      const wishlists = await ctx.em.find(
        Wishlist,
        {
          event: { id: input.eventId },
          type: WishlistType.EVENT,
          status: WishlistStatus.ACTIVE,
        },
        { populate: ['owner'] }
      );

      // Get all items from these wishlists with dibs
      const wishlistIds = wishlists.map((wl) => wl.id);

      // If no wishlists, return early with empty data
      if (wishlistIds.length === 0) {
        return {
          totalEventSpending: 0,
          spendingByRecipient: [],
          eventId: input.eventId,
        };
      }

      const items = await ctx.em.find(
        Item,
        { wishlist: { id: { $in: wishlistIds } } },
        { populate: ['dibs', 'dibs.user', 'wishlist', 'wishlist.owner'] }
      );

      // Get group memberships for effective display names
      const memberships = await ctx.em.find(
        GroupMembership,
        { group: event.group },
        { populate: ['user'] }
      );
      const membershipMap = new Map(memberships.map((m) => [m.user.id, m]));

      // Calculate spending by recipient (wishlist owner)
      const spendingByRecipient: {
        [ownerId: string]: {
          userId: string;
          displayName: string;
          avatarUrl: string | null;
          totalSpent: number;
          itemCount: number;
          wishlistId: string;
        };
      } = {};

      let totalEventSpending = 0;

      for (const item of items) {
        // Check if current user has dibbed this item
        const dibsArray = Array.from(item.dibs.getItems());
        const userDib = dibsArray.find((dib) => dib.user.id === currentUser.id);

        if (userDib) {
          const wishlist = item.wishlist as Wishlist & { owner: User };
          const owner = wishlist.owner;

          // Don't include spending on own wishlist
          if (owner.id === currentUser.id) continue;

          if (!spendingByRecipient[owner.id]) {
            const membership = membershipMap.get(owner.id);
            const displayFields = addEffectiveDisplayFields('', owner, membership);

            spendingByRecipient[owner.id] = {
              userId: owner.id,
              displayName: displayFields.EffectiveDisplayName,
              avatarUrl: displayFields.EffectiveAvatarUrl,
              totalSpent: 0,
              itemCount: 0,
              wishlistId: wishlist.id,
            };
          }

          // Use contribution-aware spending calculation
          const itemTotal = getDibSpendingAmount(userDib, item);
          spendingByRecipient[owner.id].totalSpent += itemTotal;
          totalEventSpending += itemTotal;
          spendingByRecipient[owner.id].itemCount++;
        }
      }

      // Convert to array and sort by spending (highest first)
      const spendingData = Object.values(spendingByRecipient).sort(
        (a, b) => b.totalSpent - a.totalSpent
      );

      // Calculate percentages and assign colors
      const colors = [
        '#10b981', // emerald-500
        '#3b82f6', // blue-500
        '#8b5cf6', // violet-500
        '#f59e0b', // amber-500
        '#ec4899', // pink-500
        '#06b6d4', // cyan-500
        '#84cc16', // lime-500
        '#f97316', // orange-500
        '#6366f1', // indigo-500
        '#14b8a6', // teal-500
      ];

      const spendingWithPercentages = spendingData.map((recipient, index) => ({
        ...recipient,
        percentage:
          totalEventSpending > 0
            ? (recipient.totalSpent / totalEventSpending) * 100
            : 0,
        color: colors[index % colors.length],
      }));

      return {
        totalEventSpending,
        spendingByRecipient: spendingWithPercentages,
        eventId: input.eventId,
      };
    }),
});
