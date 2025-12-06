import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Dib, DibType } from '../../../entities/dib/Dib.entity';
import { Item, ItemType } from '../../../entities/item/Item.entity';
import { User, ShippingAddress as UserShippingAddress } from '../../../entities/user/User.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { Event } from '../../../entities/event/Event.entity';
import { NotificationType, NotificationPriority } from '../../../entities/notification/Notification.entity';
import { WishlistStatus, WishlistVisibility } from '../../../entities/wishlist/Wishlist.entity';
import { WishlistFollower } from '../../../entities/wishlist/WishlistFollower.entity';
import { TRPCError } from '@trpc/server';
import { NotificationService } from '../../services/notification.service';
import { getEffectiveDisplayName } from '../../utils/identity';
import { decryptAddress, PaymentMethods } from '../../utils/encryption';
import { buildUserReference } from '../../services/user-display.service';
import { getDecryptedPaymentMethods } from '../../utils/privacy';

// Minimum contribution amount in dollars
const MIN_CONTRIBUTION = 1.0;

/**
 * Calculate the equal share for participants not on a fixed contribution.
 * Returns 0 if there are no equal-split participants.
 */
function calculateDynamicEqualShare(price: number, dibs: Dib[]): number {
  if (price <= 0) return 0;

  // Sum all locked (fixed) contributions
  const lockedTotal = dibs
    .filter((d) => d.isContributionLocked)
    .reduce((sum, d) => sum + (d.contributionAmount ? Number(d.contributionAmount) : 0), 0);

  // Count participants with dynamic (unlocked) contributions
  const dynamicCount = dibs.filter((d) => !d.isContributionLocked).length;

  if (dynamicCount === 0) return 0;

  const pool = Math.max(0, price - lockedTotal);
  return pool / dynamicCount;
}


/**
 * Recalculate contribution amounts for all equal-split participants.
 * This should be called when someone joins or changes from equal to fixed.
 */
async function recalculateEqualSplitContributions(
  em: import('@mikro-orm/core').EntityManager,
  groupDibId: string,
  price: number
): Promise<void> {
  if (price <= 0) return;

  const allDibs = await em.find(Dib, { groupDibId });
  const equalShare = calculateDynamicEqualShare(price, allDibs);

  // Update all equal-split participants
  for (const dib of allDibs) {
    if (!dib.isContributionLocked) {
      dib.contributionAmount = equalShare;
    }
  }
  // Caller should flush
}

/**
 * Scale contributions proportionally when someone leaves.
 * Instead of recalculating equal shares, this scales up everyone's contribution
 * proportionally so the full item price is still covered.
 *
 * Example: $100 item, 3 people (Alice: $50, Bob: $25, Carol: $25)
 * If Carol leaves: Scale factor = 100 / (50 + 25) = 1.333
 * Alice: $50 * 1.333 = $66.67, Bob: $25 * 1.333 = $33.33
 */
async function scaleContributionsProportionally(
  em: import('@mikro-orm/core').EntityManager,
  groupDibId: string,
  price: number,
  leaverContribution: number
): Promise<void> {
  if (price <= 0) return;

  const remainingDibs = await em.find(Dib, { groupDibId });
  if (remainingDibs.length === 0) return;

  // Calculate current total after leaver is removed
  const currentTotal = remainingDibs.reduce(
    (sum, d) => sum + (d.contributionAmount ? Number(d.contributionAmount) : 0),
    0
  );

  // If there's nothing left to scale from, fall back to equal split
  if (currentTotal <= 0) {
    const equalShare = price / remainingDibs.length;
    for (const dib of remainingDibs) {
      dib.contributionAmount = equalShare;
    }
    return;
  }

  // Scale factor to reach full price
  const scaleFactor = price / currentTotal;

  // Scale each remaining participant's contribution proportionally
  for (const dib of remainingDibs) {
    const currentAmount = dib.contributionAmount ? Number(dib.contributionAmount) : 0;
    dib.contributionAmount = currentAmount * scaleFactor;
    // Keep their locked status - if they had chosen a specific amount, it's now scaled
  }
  // Caller should flush
}

export const dibRouter = router({
  /**
   * Get eligible group dibs that the current user can join
   * Returns group dibs from items they have access to but haven't joined yet
   */
  getEligibleGroupDibs: protectedProcedure
    .input(z.object({ limit: z.number().min(1).max(50).optional().default(10) }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Get all user's group memberships
      const userMemberships = await ctx.em.find(GroupMembership, { user }, { populate: ['group'] });
      const userGroupIds = new Set(userMemberships.map((m) => (m.group as { id: string }).id));

      if (userGroupIds.size === 0) {
        // User not in any groups, no group dibs available
        return { groupDibs: [] };
      }

      // Find all GROUP_INITIATOR dibs in user's groups
      const initiatorDibs = await ctx.em.find(
        Dib,
        {
          type: DibType.GROUP_INITIATOR,
          group: { id: { $in: Array.from(userGroupIds) } },
        },
        {
          populate: [
            'item',
            'item.wishlist',
            'item.wishlist.owner',
            'item.wishlist.event',
            'item.wishlist.event.group',
            'user',
            'group',
          ],
          orderBy: { createdAt: 'DESC' },
          limit: input.limit * 2, // Fetch extra to account for filtering
        }
      );

      // Get all wishlist owner IDs for visibility checks
      const wishlistOwnerIds = new Set<string>();
      initiatorDibs.forEach((dib) => {
        const wishlist = dib.item?.wishlist as { owner?: { id?: string } } | undefined;
        if (wishlist?.owner?.id) {
          wishlistOwnerIds.add(wishlist.owner.id);
        }
      });

      // Get all group memberships for wishlist owners
      const ownerMemberships = wishlistOwnerIds.size > 0
        ? await ctx.em.find(GroupMembership, { user: { id: { $in: Array.from(wishlistOwnerIds) } } }, { populate: ['group', 'user'] })
        : [];

      // Build a map of owner ID -> Set of group IDs they belong to
      const ownerGroupsMap = new Map<string, Set<string>>();
      ownerMemberships.forEach((m) => {
        const ownerId = (m.user as { id: string }).id;
        const groupId = (m.group as { id: string }).id;
        if (!ownerGroupsMap.has(ownerId)) {
          ownerGroupsMap.set(ownerId, new Set());
        }
        ownerGroupsMap.get(ownerId)!.add(groupId);
      });

      // Helper to check if user shares a group with a given owner
      const sharesGroupWithOwner = (ownerId: string): boolean => {
        const ownerGroups = ownerGroupsMap.get(ownerId);
        if (!ownerGroups) return false;
        for (const groupId of userGroupIds) {
          if (ownerGroups.has(groupId)) return true;
        }
        return false;
      };

      // Get all groupDibIds to check if user has already joined or is the initiator
      const groupDibIds = initiatorDibs.map((d) => d.groupDibId).filter(Boolean) as string[];
      const userParticipations = groupDibIds.length > 0
        ? await ctx.em.find(Dib, { user, groupDibId: { $in: groupDibIds } })
        : [];
      const participatingGroupDibIds = new Set(userParticipations.map((d) => d.groupDibId));

      // Build event map for group membership checks
      const eventMap = new Map<string, Event>();
      for (const dib of initiatorDibs) {
        const event = (dib.item?.wishlist as { event?: Event } | undefined)?.event;
        if (event?.id) {
          eventMap.set(event.id, event);
        }
      }

      // Filter and transform eligible group dibs
      const eligibleGroupDibs: Array<{
        groupDibId: string;
        itemId: string;
        itemName: string;
        itemPrice: number | null;
        itemThumbnailUrl: string | null;
        itemUrl: string | null;
        wishlistId: string;
        wishlistName: string;
        wishlistOwnerId: string;
        wishlistOwnerDisplayName: string;
        wishlistOwnerAvatar: string | null;
        groupId: string;
        groupName: string;
        groupAvatar: string | null;
        initiatorUserId: string;
        initiatorDisplayName: string;
        initiatorAvatar: string | null;
        participantCount: number;
        estimatedShare: number | null;
        deadline: Date | null;
        createdAt: Date;
      }> = [];

      for (const dib of initiatorDibs) {
        const item = dib.item;
        if (!item || !dib.groupDibId) continue;

        type WishlistType = {
          id: string;
          name: string;
          owner: { id: string; displayName: string; customAvatarUrl?: string; generatedAvatarUrl?: string };
          status?: string;
          visibility?: string;
          sharedWithGroupIds?: string[];
          event?: { id: string };
        };
        const wishlist = item.wishlist as WishlistType;
        if (!wishlist?.id || !wishlist?.owner?.id) continue;

        // Exclude group dibs on the user's own wishlists (owners shouldn't see CTAs to join their own items)
        if (wishlist.owner.id === user.id) continue;

        // Check if user already joined this group dib (as participant OR initiator)
        if (participatingGroupDibIds.has(dib.groupDibId)) continue;

        // Check price eligibility: price > $30 OR price is null/0 (unpriced)
        const price = item.price ? Number(item.price) : 0;
        const priceEligible = price > 30 || price === 0;
        if (!priceEligible) continue;

        // Check deadline hasn't passed
        if (dib.deadline && dib.deadline < new Date()) continue;

        // Check wishlist status
        if (wishlist.status === WishlistStatus.ARCHIVED) continue;

        // Check wishlist visibility
        const visibility = wishlist.visibility as WishlistVisibility | undefined;
        let hasAccess = false;

        switch (visibility) {
          case WishlistVisibility.PRIVATE:
            hasAccess = false;
            break;

          case WishlistVisibility.PUBLIC:
            // PRIVACY: Skip public wishlists - group dibs aren't allowed and would expose identities
            hasAccess = false;
            break;

          case WishlistVisibility.SPECIFIC_GROUPS:
            hasAccess = wishlist.sharedWithGroupIds?.some((groupId) => userGroupIds.has(groupId)) ?? false;
            break;

          case WishlistVisibility.ALL_MY_GROUPS:
          case WishlistVisibility.MUTUAL_GROUP_MEMBERS:
          case WishlistVisibility.GROUPS_AND_LINK: // deprecated
          default:
            hasAccess = sharesGroupWithOwner(wishlist.owner.id);
            break;
        }

        if (!hasAccess) continue;

        // Check event-based group membership
        if (wishlist.event?.id) {
          const event = eventMap.get(wishlist.event.id);
          const eventGroupId = (event?.group as { id: string } | undefined)?.id;
          if (eventGroupId && !userGroupIds.has(eventGroupId)) continue;
        }

        // Get all participants for this group dib
        const allGroupDibs = await ctx.em.find(Dib, { groupDibId: dib.groupDibId });
        const participantCount = allGroupDibs.length;

        // Calculate estimated share if user were to join
        let estimatedShare: number | null = null;
        if (price > 0) {
          // Simulate adding the user as an equal-split participant
          const mockDib = { isContributionLocked: false, contributionAmount: 0 } as Dib;
          estimatedShare = calculateDynamicEqualShare(price, [...allGroupDibs, mockDib]);
        }

        const group = dib.group as { id: string; name: string; avatarUrl?: string };

        eligibleGroupDibs.push({
          groupDibId: dib.groupDibId,
          itemId: item.id,
          itemName: item.name,
          itemPrice: price > 0 ? price : null,
          itemThumbnailUrl: item.thumbnailUrl ?? null,
          itemUrl: item.url ?? null,
          wishlistId: wishlist.id,
          wishlistName: wishlist.name,
          wishlistOwnerId: wishlist.owner.id,
          wishlistOwnerDisplayName: wishlist.owner.displayName,
          wishlistOwnerAvatar: wishlist.owner.customAvatarUrl || wishlist.owner.generatedAvatarUrl || null,
          groupId: group.id,
          groupName: group.name,
          groupAvatar: group.avatarUrl || null,
          initiatorUserId: dib.user.id,
          initiatorDisplayName: dib.user.displayName,
          initiatorAvatar: dib.user.customAvatarUrl || dib.user.generatedAvatarUrl || null,
          participantCount,
          estimatedShare,
          deadline: dib.deadline || null,
          createdAt: dib.createdAt,
        });

        // Stop if we've reached the requested limit
        if (eligibleGroupDibs.length >= input.limit) break;
      }

      return { groupDibs: eligibleGroupDibs };
    }),

  /**
   * Get count of active dibs (unpurchased dibs - items not crossed off yet)
   * Only counts dibs from wishlists the user still has access to
   */
  getActiveDibsCount: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    // Fetch all unpurchased dibs with wishlist/event/group info to filter by access
    // Include event.group in populate chain to avoid separate query
    const dibs = await ctx.em.find(
      Dib,
      { user, purchased: false },
      {
        populate: [
          'item.wishlist',
          'item.wishlist.owner',
          'item.wishlist.event',
          'item.wishlist.event.group',
        ],
      }
    );

    // Build event map from already-populated data (no separate query needed)
    const eventMap = new Map<string, Event>();
    for (const dib of dibs) {
      const event = (dib.item?.wishlist as { event?: Event } | undefined)?.event;
      if (event?.id) {
        eventMap.set(event.id, event);
      }
    }

    // Collect all wishlist owner IDs for visibility checks
    const allWishlistOwnerIds = new Set<string>();
    dibs.forEach((dib) => {
      const wishlist = dib.item?.wishlist as { owner?: { id?: string } } | undefined;
      if (wishlist?.owner?.id) {
        allWishlistOwnerIds.add(wishlist.owner.id);
      }
    });

    // Get all user's group memberships
    const allUserMemberships = await ctx.em.find(GroupMembership, { user }, { populate: ['group'] });
    const userGroupIds = new Set(allUserMemberships.map((m) => (m.group as { id: string }).id));

    // Get all group memberships for wishlist owners
    const ownerMemberships = allWishlistOwnerIds.size > 0
      ? await ctx.em.find(GroupMembership, { user: { id: { $in: Array.from(allWishlistOwnerIds) } } }, { populate: ['group', 'user'] })
      : [];

    // Build a map of owner ID -> Set of group IDs they belong to
    const ownerGroupsMap = new Map<string, Set<string>>();
    ownerMemberships.forEach((m) => {
      const ownerId = (m.user as { id: string }).id;
      const groupId = (m.group as { id: string }).id;
      if (!ownerGroupsMap.has(ownerId)) {
        ownerGroupsMap.set(ownerId, new Set());
      }
      ownerGroupsMap.get(ownerId)!.add(groupId);
    });

    // Helper to check if user shares a group with a given owner
    const sharesGroupWithOwner = (ownerId: string): boolean => {
      const ownerGroups = ownerGroupsMap.get(ownerId);
      if (!ownerGroups) return false;
      for (const groupId of userGroupIds) {
        if (ownerGroups.has(groupId)) return true;
      }
      return false;
    };

    // Count only dibs the user still has access to
    const count = dibs.filter((dib) => {
      type WishlistType = {
        id?: string;
        owner?: { id?: string };
        status?: string;
        visibility?: string;
        sharedWithGroupIds?: string[];
        event?: { id: string };
      };
      const wishlist: WishlistType | undefined = dib.item?.wishlist as WishlistType | undefined;

      if (!wishlist?.id || !wishlist?.owner?.id) return false;
      if (wishlist.status === WishlistStatus.ARCHIVED) return false;

      const ownerId = wishlist.owner.id;
      const visibility = wishlist.visibility as WishlistVisibility | undefined;

      // Check visibility-based access
      switch (visibility) {
        case WishlistVisibility.PRIVATE:
          return false;

        case WishlistVisibility.PUBLIC:
          break;

        case WishlistVisibility.SPECIFIC_GROUPS:
          if (!wishlist.sharedWithGroupIds?.some((groupId) => userGroupIds.has(groupId))) {
            return false;
          }
          break;

        case WishlistVisibility.ALL_MY_GROUPS:
        case WishlistVisibility.MUTUAL_GROUP_MEMBERS:
        case WishlistVisibility.GROUPS_AND_LINK: // deprecated
        default:
          if (!sharesGroupWithOwner(ownerId)) {
            return false;
          }
          break;
      }

      // Check group membership for event-based wishlists
      if (wishlist.event?.id) {
        const event = eventMap.get(wishlist.event.id);
        const groupId = (event?.group as { id: string } | undefined)?.id;
        if (groupId && !userGroupIds.has(groupId)) {
          return false;
        }
      }

      return true;
    }).length;

    return { count };
  }),

  /**
   * Get group dib payment totals for the current user
   * Returns:
   * - owing: Amount the user owes to group dib initiators (unsettled participant contributions)
   * - owed: Amount owed to the user from group dib participants (unsettled participant contributions where user is initiator)
   */
  getGroupDibPaymentTotals: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    // Get all user's dibs that are group dibs
    const userDibs = await ctx.em.find(
      Dib,
      { user, type: { $in: [DibType.GROUP_INITIATOR, DibType.GROUP_PARTICIPANT] } },
      { populate: ['item'] }
    );

    // Calculate "owing" - unsettled participant contributions (where user is participant, not yet settled)
    let owing = 0;
    const participantDibs = userDibs.filter((d) => d.type === DibType.GROUP_PARTICIPANT && !d.participantSettled);
    for (const dib of participantDibs) {
      if (dib.contributionAmount != null) {
        owing += Number(dib.contributionAmount);
      }
    }

    // Calculate "owed" - unsettled contributions from other participants in group dibs where user is initiator
    let owed = 0;
    const initiatorDibs = userDibs.filter((d) => d.type === DibType.GROUP_INITIATOR);
    for (const initiatorDib of initiatorDibs) {
      if (!initiatorDib.groupDibId) continue;

      // Find all participants in this group dib (excluding the initiator)
      const participantsInGroup = await ctx.em.find(
        Dib,
        {
          groupDibId: initiatorDib.groupDibId,
          type: DibType.GROUP_PARTICIPANT,
          participantSettled: false,
        }
      );

      for (const participant of participantsInGroup) {
        if (participant.contributionAmount != null) {
          owed += Number(participant.contributionAmount);
        }
      }
    }

    return { owing, owed };
  }),

  /**
   * Get all dibs for the current user with item, wishlist, and event info
   */
  getMyDibs: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    // Include event.group in populate chain to avoid separate query
    const dibs = await ctx.em.find(
      Dib,
      { user },
      {
        populate: [
          'item',
          'item.wishlist',
          'item.wishlist.owner',
          'item.wishlist.event',
          'item.wishlist.event.group',
          'item.addedByUser',
        ],
        orderBy: { createdAt: 'DESC' },
      }
    );

    // Build event map from already-populated data (no separate query needed)
    const eventMap = new Map<string, Event>();
    for (const dib of dibs) {
      const event = (dib.item?.wishlist as { event?: Event } | undefined)?.event;
      if (event?.id) {
        eventMap.set(event.id, event);
      }
    }

    // Collect all wishlist owner IDs for visibility checks
    const allWishlistOwnerIds = new Set<string>();
    dibs.forEach((dib) => {
      const wishlist = dib.item?.wishlist as { owner?: { id?: string } } | undefined;
      if (wishlist?.owner?.id) {
        allWishlistOwnerIds.add(wishlist.owner.id);
      }
    });

    // Get all user's group memberships (for checking ALL_MY_GROUPS, SPECIFIC_GROUPS, etc.)
    const allUserMemberships = await ctx.em.find(GroupMembership, { user }, { populate: ['group'] });
    const userGroupIds = new Set(allUserMemberships.map((m) => (m.group as { id: string }).id));

    // Get all group memberships for wishlist owners (for checking if user shares a group with owner)
    const ownerMemberships = allWishlistOwnerIds.size > 0
      ? await ctx.em.find(GroupMembership, { user: { id: { $in: Array.from(allWishlistOwnerIds) } } }, { populate: ['group', 'user'] })
      : [];

    // Build a map of owner ID -> Set of group IDs they belong to
    const ownerGroupsMap = new Map<string, Set<string>>();
    ownerMemberships.forEach((m) => {
      const ownerId = (m.user as { id: string }).id;
      const groupId = (m.group as { id: string }).id;
      if (!ownerGroupsMap.has(ownerId)) {
        ownerGroupsMap.set(ownerId, new Set());
      }
      ownerGroupsMap.get(ownerId)!.add(groupId);
    });

    // Helper to check if user shares a group with a given owner
    const sharesGroupWithOwner = (ownerId: string): boolean => {
      const ownerGroups = ownerGroupsMap.get(ownerId);
      if (!ownerGroups) return false;
      for (const groupId of userGroupIds) {
        if (ownerGroups.has(groupId)) return true;
      }
      return false;
    };

    // Filter out dibs with missing data, archived wishlists, or wishlists the user no longer has access to
    return dibs
      .filter((dib) => {
        type WishlistType = {
          id?: string;
          owner?: { id?: string };
          status?: string;
          visibility?: string;
          sharedWithGroupIds?: string[];
          event?: { id: string };
        };
        const wishlist: WishlistType | undefined = dib.item?.wishlist as WishlistType | undefined;

        if (!wishlist?.id || !wishlist?.owner?.id) return false;
        if (wishlist.status === WishlistStatus.ARCHIVED) return false;

        const ownerId = wishlist.owner.id;
        const visibility = wishlist.visibility as WishlistVisibility | undefined;

        // Check visibility-based access
        switch (visibility) {
          case WishlistVisibility.PRIVATE:
            return false;

          case WishlistVisibility.PUBLIC:
            break;

          case WishlistVisibility.SPECIFIC_GROUPS:
            if (!wishlist.sharedWithGroupIds?.some((groupId) => userGroupIds.has(groupId))) {
              return false;
            }
            break;

          case WishlistVisibility.ALL_MY_GROUPS:
          case WishlistVisibility.MUTUAL_GROUP_MEMBERS:
          case WishlistVisibility.GROUPS_AND_LINK: // deprecated
          default:
            if (!sharesGroupWithOwner(ownerId)) {
              return false;
            }
            break;
        }

        // Additional check: if the wishlist is event-based with a group, user must still be a member
        if (wishlist.event?.id) {
          const event = eventMap.get(wishlist.event.id);
          const groupId = (event?.group as { id: string } | undefined)?.id;
          if (groupId && !userGroupIds.has(groupId)) {
            return false;
          }
        }

        return true;
      })
      .map((dib) => {
        const item = dib.item as Item & {
          wishlist: {
            id: string;
            name: string;
            owner: { id: string; displayName: string; customAvatarUrl?: string; generatedAvatarUrl?: string; shippingAddress?: UserShippingAddress };
            event?: { id: string; name: string };
          };
          addedByUser?: { id: string; displayName: string };
        };

        const eventId = item.wishlist?.event?.id;
        const event = eventId ? eventMap.get(eventId) : undefined;

        // Decrypt shipping address if item should ship directly to owner (only for regular items)
        let shippingAddress: { street: string; city: string; state: string; zipCode: string; country: string } | null = null;
        if (item.type === ItemType.ITEM && item.shipDirectlyToOwner && item.wishlist.owner.shippingAddress?.encrypted) {
          try {
            const decrypted = decryptAddress(item.wishlist.owner.shippingAddress);
            shippingAddress = {
              street: decrypted.street,
              city: decrypted.city,
              state: decrypted.state,
              zipCode: decrypted.zipCode,
              country: decrypted.country,
            };
          } catch {
            // If decryption fails, just don't include the address
          }
        }

        const isGiftIdea = item.type === ItemType.GIFT_IDEA;

        return {
          id: dib.id,
          createdAt: dib.createdAt,
          purchased: dib.purchased,
          purchasedAt: dib.purchasedAt,
          quantity: dib.quantity,
          type: isGiftIdea ? ('giftIdea' as const) : ('item' as const),
          // Group dib fields
          dibType: dib.type,
          contributionAmount: dib.contributionAmount != null ? Number(dib.contributionAmount) : null,
          participantPurchased: dib.participantPurchased,
          participantSettled: dib.participantSettled,
          groupDibId: dib.groupDibId,
          item: {
            id: item.id,
            name: item.name,
            price: item.price != null ? Number(item.price) : null,
            thumbnailUrl: item.thumbnailUrl,
            url: item.url,
            shipDirectlyToOwner: item.shipDirectlyToOwner,
            itemType: item.type,
            // Item preferences for purchase confirmation
            notes: item.notes,
            size: item.size,
            color: item.color,
            colorHex: item.colorHex,
            // Gift idea fields (included in item now)
            addedByUserId: item.addedByUser?.id,
            addedByUserDisplayName: item.addedByUser?.displayName,
          },
          // Keep giftIdea field for backwards compatibility with frontend
          giftIdea: isGiftIdea
            ? {
                id: item.id,
                name: item.name,
                price: item.price != null ? Number(item.price) : null,
                thumbnailUrl: item.thumbnailUrl,
                url: item.url,
                addedByUserId: item.addedByUser?.id,
                addedByUserDisplayName: item.addedByUser?.displayName,
              }
            : null,
          wishlist: {
            id: item.wishlist.id,
            name: item.wishlist.name,
            owner: buildUserReference(item.wishlist.owner),
          },
          shippingAddress,
          event: event
            ? {
                id: event.id,
                name: event.name,
                icon: event.icon,
                groupId: (event.group as { id: string } | undefined)?.id,
              }
            : null,
        };
      });
  }),

  /**
   * Check if an item is eligible for group dibs and if the user can join an existing one
   */
  checkGroupDibEligibility: protectedProcedure
    .input(z.object({ itemId: z.string() }))
    .query(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(
        Item,
        { id: input.itemId },
        { populate: ['wishlist', 'wishlist.event', 'wishlist.event.group', 'dibs', 'dibs.user', 'dibs.group'] }
      );
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check price eligibility: price > $30 OR price is null/0 (unpriced)
      const price = item.price ? Number(item.price) : 0;
      const priceEligible = price > 30 || price === 0;

      // Check if there's an existing group dib
      const existingDibs = await ctx.em.find(Dib, { item }, { populate: ['user', 'group'] });
      const groupDib = existingDibs.find((d) => d.type === DibType.GROUP_INITIATOR);

      // Check if user has already claimed this item
      const userHasDib = existingDibs.some((d) => d.user.id === user.id);

      // Check if user can join the existing group dib
      let canJoin = false;
      let isInGroup = false;
      if (groupDib && groupDib.group) {
        const membership = await ctx.em.findOne(GroupMembership, { user, group: groupDib.group });
        isInGroup = !!membership;
        canJoin = isInGroup && !userHasDib;
      }

      // Get participant count for the group dib
      const groupDibs = groupDib
        ? existingDibs.filter((d) => d.groupDibId === groupDib.groupDibId)
        : [];
      const participantCount = groupDibs.length;

      // Calculate estimated share if user were to join
      let estimatedShare: number | null = null;
      if (groupDib && price > 0) {
        // Simulate adding the user as an equal-split participant
        const mockDib = { isContributionLocked: false, contributionAmount: 0 } as Dib;
        estimatedShare = calculateDynamicEqualShare(price, [...groupDibs, mockDib]);
      }

      return {
        eligible: priceEligible,
        hasExistingGroupDib: !!groupDib,
        canStartGroupDib: priceEligible && existingDibs.length === 0,
        canJoin,
        userHasDib,
        isLockedToOtherGroup: !!groupDib && !isInGroup,
        participantCount,
        estimatedShare,
      };
    }),

  /**
   * Mark a dib as purchased or unpurchased
   * For group dib participants, this also sets participantPurchased (their "I paid" status)
   */
  markPurchased: protectedProcedure
    .input(z.object({ dibId: z.string(), purchased: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const dib = await ctx.em.findOne(Dib, { id: input.dibId, user });
      if (!dib) throw new TRPCError({ code: 'NOT_FOUND', message: 'Dib not found' });

      dib.purchased = input.purchased;
      dib.purchasedAt = input.purchased ? new Date() : undefined;

      // For group dib participants, also update their participantPurchased status
      // This keeps the "I paid" checkbox in sync with their settled status
      if (dib.type === DibType.GROUP_PARTICIPANT) {
        dib.participantPurchased = input.purchased;
        dib.participantPurchasedAt = input.purchased ? new Date() : undefined;
      }

      await ctx.em.flush();

      return { success: true, purchased: dib.purchased };
    }),

  callDibs: protectedProcedure
    .input(z.object({ itemId: z.string(), quantity: z.number().min(1).max(100).optional() }))
    .mutation(async ({ ctx, input }) => {
      // SECURITY: Use transaction to prevent race conditions
      // Multiple users claiming simultaneously could over-claim without this
      return await ctx.em.transactional(async (em) => {
        // Lock the item row with FOR UPDATE to prevent concurrent claims
        // Note: Can't use lockMode with outer joins, so lock first then populate
        const item = await em.findOne(
          Item,
          { id: input.itemId },
          {
            populate: ['wishlist', 'wishlist.owner', 'dibs'],
            lockMode: 2, // LockMode.PESSIMISTIC_WRITE (FOR UPDATE)
          }
        );
        if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

        // Populate nullable relations separately (can't be locked)
        await em.populate(item, ['wishlist.event', 'wishlist.event.group']);

        const user = await em.findOne(User, { email: ctx.user.email });
        if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

        // Check for group dib exclusivity - if a group dib exists, only members of that group can claim
        const existingDibs = await em.find(Dib, { item }, { populate: ['group'] });
        const groupDib = existingDibs.find((d) => d.type === DibType.GROUP_INITIATOR);

        // Check if item is already purchased (any dib marked as purchased)
        const isPurchased = existingDibs.some((d) => d.purchased);
        if (isPurchased) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'This item has already been purchased',
          });
        }

        if (groupDib && groupDib.group) {
          // Item is locked to a specific group - verify user is a member
          const membership = await em.findOne(GroupMembership, { user, group: groupDib.group });
          if (!membership) {
            throw new TRPCError({
              code: 'FORBIDDEN',
              message: 'This item is locked to another group\'s group dib',
            });
          }
        }

        // Calculate already claimed quantity
        const claimedQuantity = existingDibs.reduce((sum, dib) => sum + dib.quantity, 0);
        const availableQuantity = item.quantity - claimedQuantity;

        // Determine quantity to dib
        const requestedQuantity = input.quantity ?? 1;

        if (availableQuantity <= 0) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Item already fully dibbed' });
        }

        if (requestedQuantity > availableQuantity) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Not enough quantity available' });
        }

        const dib = new Dib(user, DibType.INDIVIDUAL, requestedQuantity, item);
        em.persist(dib);
        await em.flush();

        // Send notifications to other group members (excluding the dibber and wishlist owner)
        // PRIVACY: Skip named notifications for PUBLIC wishlists - use anonymous notifications instead
        const group = item.wishlist.event?.group;
        const isPublicWishlist = item.wishlist.visibility === WishlistVisibility.PUBLIC;
        if (group && !isPublicWishlist) {
          const memberships = await em.find(GroupMembership, { group }, { populate: ['user'] });
          const recipientIds = memberships
            .map((m) => m.user.id)
            .filter((id) => id !== user.id && id !== item.wishlist.owner.id);

          if (recipientIds.length > 0) {
            // Get effective display names for the user and wishlist owner in this group
            const userMembership = memberships.find((m) => m.user.id === user.id);
            const ownerMembership = memberships.find((m) => m.user.id === item.wishlist.owner.id);
            const effectiveUserName = getEffectiveDisplayName(user, userMembership);
            const effectiveOwnerName = getEffectiveDisplayName(item.wishlist.owner, ownerMembership);

            await NotificationService.notifyItemClaimed(
              em,
              recipientIds,
              effectiveUserName,
              item.name,
              effectiveOwnerName,
              group.id,
              item.id,
              user.id,
              item.wishlist.id,
              false // Not a group dib initiator (regular individual dib)
            );
          }
        }

        // Auto-follow public wishlists when dibbing (regardless of group membership)
        // Only if user hasn't previously unfollowed (checked via existence of any record)
        if (isPublicWishlist && item.wishlist.owner.id !== user.id) {
          // Check if any follow record exists (active or unfollowed)
          const existingFollow = await em.findOne(WishlistFollower, {
            wishlist: item.wishlist,
            user,
          });
          // Only auto-follow if no record exists (never followed/unfollowed before)
          if (!existingFollow) {
            const follower = new WishlistFollower(item.wishlist, user);
            em.persist(follower);
            await em.flush();
          }

          // Send anonymous dib notification to wishlist owner
          await NotificationService.notifyPublicWishlistItemDibbed(
            em,
            item.wishlist.owner.id,
            item.name,
            item.wishlist.id,
            item.wishlist.name,
            item.id
          );
        }

        return dib;
      }); // End of transaction
    }),

  startGroupDib: protectedProcedure
    .input(z.object({
      itemId: z.string(),
      fixedContribution: z.number().min(MIN_CONTRIBUTION).optional(),
      deadline: z.string().datetime().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      // SECURITY: Use transaction to prevent race conditions
      return await ctx.em.transactional(async (em) => {
        // Note: Can't use lockMode with outer joins, so lock first then populate
        const item = await em.findOne(
          Item,
          { id: input.itemId },
          {
            populate: ['wishlist', 'wishlist.owner', 'dibs'],
            lockMode: 2, // LockMode.PESSIMISTIC_WRITE
          }
        );
        if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

        // Populate nullable relations separately (can't be locked)
        await em.populate(item, ['wishlist.event', 'wishlist.event.group']);

        // PRIVACY: Block group dibs on PUBLIC wishlists - they would expose participant identities
        if (item.wishlist.visibility === WishlistVisibility.PUBLIC) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Group dibs are not available on public wishlists',
          });
        }

        const user = await em.findOne(User, { email: ctx.user.email });
        if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

        // Check group dib eligibility: price > $30 OR price is null/0 (unpriced)
        const price = item.price ? Number(item.price) : 0;
        const isEligible = price > 30 || price === 0;
        if (!isEligible) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Group dibs are only available for items over $30 or unpriced items',
          });
        }

        // Check if item is already claimed
        const existingDibs = await em.find(Dib, { item });
        if (existingDibs.length > 0) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: 'Item already has a dib' });
        }

        // Validate fixed contribution if provided
        if (input.fixedContribution !== undefined && price > 0) {
          if (input.fixedContribution > price) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: `Fixed contribution cannot exceed item price ($${price.toFixed(2)})`,
            });
          }
        }

        // Create group dib as initiator
        const groupDibId = `group_${Date.now()}_${user.id}`;
        const dib = new Dib(user, DibType.GROUP_INITIATOR, 1, item);
        dib.groupDibId = groupDibId;
        dib.group = item.wishlist.event?.group;

        // Set deadline: use provided deadline, or default to 1 day before event date
        if (input.deadline) {
          dib.deadline = new Date(input.deadline);
        } else if (item.wishlist.event?.startDate) {
          const eventDate = new Date(item.wishlist.event.startDate);
          const defaultDeadline = new Date(eventDate);
          defaultDeadline.setDate(defaultDeadline.getDate() - 1);
          dib.deadline = defaultDeadline;
        }

        // Set contribution based on whether user chose fixed or equal split
        if (input.fixedContribution !== undefined) {
          dib.contributionAmount = input.fixedContribution;
          dib.isContributionLocked = true;
        } else {
          // Equal split - when alone, they're responsible for full price
          dib.contributionAmount = price > 0 ? price : undefined;
          dib.isContributionLocked = false;
        }

        em.persist(dib);
        await em.flush();

        // Send notifications to other group members
        const group = item.wishlist.event?.group;
        if (group) {
          const memberships = await em.find(GroupMembership, { group }, { populate: ['user'] });
          const recipientIds = memberships
            .map((m) => m.user.id)
            .filter((id) => id !== user.id && id !== item.wishlist.owner.id);

          if (recipientIds.length > 0) {
            // Get effective display names for the user and wishlist owner in this group
            const userMembership = memberships.find((m) => m.user.id === user.id);
            const ownerMembership = memberships.find((m) => m.user.id === item.wishlist.owner.id);
            const effectiveUserName = getEffectiveDisplayName(user, userMembership);
            const effectiveOwnerName = getEffectiveDisplayName(item.wishlist.owner, ownerMembership);

            await NotificationService.notifyItemClaimed(
              em,
              recipientIds,
              effectiveUserName,
              item.name,
              effectiveOwnerName,
              group.id,
              item.id,
              user.id,
              item.wishlist.id,
              true // Group dib initiator (looking for help)
            );
          }
        }

        return {
          id: dib.id,
          groupDibId: dib.groupDibId,
          contributionAmount: dib.contributionAmount,
          isContributionLocked: dib.isContributionLocked,
          deadline: dib.deadline,
        };
      }); // End of transaction
    }),

  joinGroupDib: protectedProcedure
    .input(z.object({
      itemId: z.string(),
      fixedContribution: z.number().min(MIN_CONTRIBUTION).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(
        Item,
        { id: input.itemId },
        { populate: ['wishlist', 'wishlist.owner', 'wishlist.event', 'wishlist.event.group', 'dibs', 'dibs.user'] }
      );
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      // PRIVACY: Block group dibs on PUBLIC wishlists - they would expose participant identities
      if (item.wishlist.visibility === WishlistVisibility.PUBLIC) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Group dibs are not available on public wishlists',
        });
      }

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const price = item.price ? Number(item.price) : 0;

      // Find existing group dib initiator
      const existingDibs = await ctx.em.find(Dib, { item }, { populate: ['user', 'group'] });
      const initiatorDib = existingDibs.find((d) => d.type === DibType.GROUP_INITIATOR);

      if (!initiatorDib) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'No active group dib exists for this item',
        });
      }

      const groupDibs = existingDibs.filter((d) => d.groupDibId === initiatorDib.groupDibId);

      // Check if user already joined this group dib
      const alreadyJoined = groupDibs.some((d) => d.user.id === user.id);
      if (alreadyJoined) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'You have already joined this group dib',
        });
      }

      // Verify user is in the same group as the initiator
      const group = initiatorDib.group;
      let userMembership: GroupMembership | null = null;
      if (group) {
        userMembership = await ctx.em.findOne(GroupMembership, { user, group });
        if (!userMembership) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'You must be in the same group to join this group dib',
          });
        }
      }

      // Validate fixed contribution if provided
      if (input.fixedContribution !== undefined && price > 0) {
        // Calculate what the equal share would be after joining
        const mockDib = { isContributionLocked: false, contributionAmount: 0 } as Dib;
        const expectedEqualShare = calculateDynamicEqualShare(price, [...groupDibs, mockDib]);

        if (input.fixedContribution < expectedEqualShare) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Fixed contribution must be at least $${expectedEqualShare.toFixed(2)} (current equal share)`,
          });
        }

        // Check max allowed
        const lockedTotal = groupDibs
          .filter((d) => d.isContributionLocked)
          .reduce((sum, d) => sum + (d.contributionAmount ? Number(d.contributionAmount) : 0), 0);
        const maxAllowed = price - lockedTotal;

        if (input.fixedContribution > maxAllowed) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Fixed contribution cannot exceed $${maxAllowed.toFixed(2)} (remaining capacity)`,
          });
        }
      }

      // Create participant dib linked to the group dib
      const dib = new Dib(user, DibType.GROUP_PARTICIPANT, 1, item);
      dib.groupDibId = initiatorDib.groupDibId;
      dib.group = group;

      // Set contribution based on whether user chose fixed or equal split
      if (input.fixedContribution !== undefined) {
        dib.contributionAmount = input.fixedContribution;
        dib.isContributionLocked = true;
      } else {
        dib.isContributionLocked = false;
        // Will be set by recalculation
      }

      ctx.em.persist(dib);

      // Recalculate all equal-split contributions (including the new joiner if on equal split)
      if (price > 0) {
        await ctx.em.flush(); // Need to flush first so the new dib is included
        await recalculateEqualSplitContributions(ctx.em, initiatorDib.groupDibId!, price);
      }

      await ctx.em.flush();

      // Notify the initiator that someone joined (use effective display name)
      const effectiveUserName = getEffectiveDisplayName(user, userMembership);
      await NotificationService.notifyGroupDibJoined(
        ctx.em,
        [initiatorDib.user.id],
        effectiveUserName,
        item.name,
        item.wishlist.id,
        item.id,
        undefined, // no gift idea id
        user.id
      );

      // TODO: Send email if initiator has email preferences enabled

      return {
        id: dib.id,
        contributionAmount: dib.contributionAmount,
        isContributionLocked: dib.isContributionLocked,
        groupDibId: dib.groupDibId,
      };
    }),

  undoDibs: protectedProcedure
    .input(z.object({ itemId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const dib = await ctx.em.findOne(Dib, {
        item: { id: input.itemId },
        user,
      }, { populate: ['item'] });

      if (!dib) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check if this is a private offlist idea
      // Private offlist ideas (GIFT_IDEA with visibleToGroup=false) should be deleted
      // when the creator undos their dib, since no one else can see or dib them
      const item = dib.item;
      if (item) {
        const isPrivateOfflistIdea = item.type === ItemType.GIFT_IDEA && !item.visibleToGroup;

        if (isPrivateOfflistIdea) {
          // Remove the ITEM_CLAIMED notifications before deleting
          await NotificationService.removeItemClaimedNotifications(ctx.em, item.id, user.id);
          // Delete the item entirely (dib will be cascade deleted)
          await ctx.em.removeAndFlush(item);
          return { success: true, deleted: true };
        }
      }

      // Remove the ITEM_CLAIMED notifications for this dib
      await NotificationService.removeItemClaimedNotifications(ctx.em, input.itemId, user.id);

      await ctx.em.removeAndFlush(dib);
      return { success: true };
    }),

  /**
   * Reveal the identity of dibbers on an item.
   * Only the wishlist owner can call this.
   * Sends notifications to all dibbers that their identity was viewed.
   */
  revealDibbers: protectedProcedure
    .input(z.object({ itemId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const currentUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!currentUser) throw new TRPCError({ code: 'NOT_FOUND' });

      const item = await ctx.em.findOne(
        Item,
        { id: input.itemId },
        { populate: ['wishlist', 'wishlist.owner', 'wishlist.event', 'wishlist.event.group', 'dibs', 'dibs.user'] }
      );
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      // PRIVACY: Cannot reveal dibbers on PUBLIC wishlists - they are always anonymous
      if (item.wishlist.visibility === WishlistVisibility.PUBLIC) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Cannot reveal dibbers on public wishlists',
        });
      }

      // Only the wishlist owner can reveal dibbers
      if (item.wishlist.owner.id !== currentUser.id) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the wishlist owner can reveal dibbers' });
      }

      const dibs = await ctx.em.find(Dib, { item }, { populate: ['user'] });
      if (dibs.length === 0) {
        return { dibbers: [] };
      }

      // Get dibber information
      const dibbers = dibs.map((dib) => ({
        ...buildUserReference(dib.user),
        quantity: dib.quantity,
        type: dib.type,
      }));

      // Send notifications to all dibbers (use effective display name)
      const dibberUserIds = dibs.map((dib) => dib.user.id);
      const group = item.wishlist.event?.group;
      let ownerMembership: GroupMembership | null = null;
      if (group) {
        ownerMembership = await ctx.em.findOne(GroupMembership, { user: currentUser, group });
      }
      const effectiveOwnerName = getEffectiveDisplayName(currentUser, ownerMembership);

      await NotificationService.notifyDibRevealed(
        ctx.em,
        dibberUserIds,
        effectiveOwnerName,
        item.name,
        item.wishlist.id,
        item.id
      );

      return { dibbers };
    }),

  /**
   * Leave a group dib (for participants, not initiator)
   * Notifies the initiator when someone leaves
   */
  leaveGroupDib: protectedProcedure
    .input(z.object({ itemId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const item = await ctx.em.findOne(Item, { id: input.itemId }, { populate: ['wishlist'] });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      // Find the user's dib on this item
      const userDib = await ctx.em.findOne(Dib, { item, user }, { populate: ['group'] });
      if (!userDib) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'You have not dibbed this item' });
      }

      const price = item.price ? Number(item.price) : 0;
      const groupDibId = userDib.groupDibId;

      // If user is the initiator, handle differently
      if (userDib.type === DibType.GROUP_INITIATOR) {
        // Find all participants in this group dib
        const allDibs = await ctx.em.find(
          Dib,
          { groupDibId: userDib.groupDibId },
          { populate: ['user'], orderBy: { createdAt: 'ASC' } }
        );

        const participants = allDibs.filter((d) => d.type === DibType.GROUP_PARTICIPANT);

        if (participants.length > 0) {
          // Promote the oldest participant to initiator
          const newInitiator = participants[0];
          newInitiator.type = DibType.GROUP_INITIATOR;
          newInitiator.deadline = userDib.deadline;
          // Keep the new initiator's own contribution settings (isContributionLocked, contributionAmount)

          // Notify the new initiator
          await NotificationService.notifyGroupDibPromoted(
            ctx.em,
            [newInitiator.user.id],
            item.name,
            item.wishlist.id,
            item.id
          );

          // Get leaver's contribution before removing them
          const leaverContribution = userDib.contributionAmount ? Number(userDib.contributionAmount) : 0;

          // Remove the old initiator's dib
          ctx.em.remove(userDib);
          await ctx.em.flush();

          // Scale contributions proportionally for remaining participants
          if (price > 0 && groupDibId) {
            await scaleContributionsProportionally(ctx.em, groupDibId, price, leaverContribution);
            await ctx.em.flush();
          }

          return { success: true, promoted: newInitiator.user.id };
        } else {
          // No participants, just dissolve the group dib
          // Remove the ITEM_CLAIMED notifications since the dib is being completely removed
          await NotificationService.removeItemClaimedNotifications(ctx.em, input.itemId, user.id);
          await ctx.em.removeAndFlush(userDib);
          return { success: true, dissolved: true };
        }
      }

      // For participants: find the initiator and notify them
      const initiatorDib = await ctx.em.findOne(
        Dib,
        { groupDibId: userDib.groupDibId, type: DibType.GROUP_INITIATOR },
        { populate: ['user'] }
      );

      if (initiatorDib) {
        // Get effective display name for the user in this group
        const group = userDib.group;
        let userMembership: GroupMembership | null = null;
        if (group) {
          userMembership = await ctx.em.findOne(GroupMembership, { user, group });
        }
        const effectiveUserName = getEffectiveDisplayName(user, userMembership);

        await NotificationService.notifyGroupDibLeft(
          ctx.em,
          [initiatorDib.user.id],
          effectiveUserName,
          item.name,
          item.wishlist.id,
          item.id,
          undefined, // no gift idea id
          user.id
        );
        // TODO: Send email if initiator has email preferences enabled
      }

      // Get leaver's contribution before removing them
      const leaverContribution = userDib.contributionAmount ? Number(userDib.contributionAmount) : 0;

      ctx.em.remove(userDib);
      await ctx.em.flush();

      // Scale contributions proportionally for remaining participants
      if (price > 0 && groupDibId) {
        await scaleContributionsProportionally(ctx.em, groupDibId, price, leaverContribution);
        await ctx.em.flush();
      }

      return { success: true };
    }),

  /**
   * Set contribution for a group dib participant.
   */
  setContribution: protectedProcedure
    .input(z.object({
      itemId: z.string(),
      amount: z.number().min(MIN_CONTRIBUTION),
    }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const item = await ctx.em.findOne(Item, { id: input.itemId }, { populate: ['wishlist'] });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const price = item.price ? Number(item.price) : 0;
      if (price === 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Cannot set contribution for unpriced items' });
      }

      // Find user's dib
      const userDib = await ctx.em.findOne(Dib, { item, user }, { populate: ['group'] });
      if (!userDib || !userDib.groupDibId) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'You are not part of a group dib for this item' });
      }

      // Find the initiator dib
      const initiatorDib = await ctx.em.findOne(
        Dib,
        { groupDibId: userDib.groupDibId, type: DibType.GROUP_INITIATOR },
        { populate: ['user'] }
      );
      if (!initiatorDib) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Group dib initiator not found' });
      }

      const allDibs = await ctx.em.find(Dib, { groupDibId: userDib.groupDibId });
      const previousAmount = userDib.contributionAmount ? Number(userDib.contributionAmount) : 0;

      // Calculate other participants who will share the remaining amount
      const otherDibs = allDibs.filter((d) => d.id !== userDib.id);
      const otherCount = otherDibs.length;

      // Calculate the dynamic equal share for unlocked participants (used for defaults)
      const equalShare = calculateDynamicEqualShare(price, allDibs);

      // Calculate the user's minimum contribution
      // This is what's needed to keep the item fully covered
      // = price - (what others are currently contributing)
      const othersCurrentTotal = allDibs
        .filter((d) => d.id !== userDib.id)
        .reduce((sum, d) => sum + (d.contributionAmount ? Number(d.contributionAmount) : 0), 0);
      const minContribution = Math.max(0, price - othersCurrentTotal);

      // Validate: user can't contribute LESS than their minimum fair share
      if (input.amount < minContribution) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Contribution cannot be less than your fair share ($${Math.round(minContribution)})`,
        });
      }

      // Validate: user can't take more than total price
      if (input.amount > price) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Contribution cannot exceed total price of $${price.toFixed(2)}`,
        });
      }

      // Calculate how much this user is increasing their contribution
      const currentUserContribution = userDib.contributionAmount ? Number(userDib.contributionAmount) : equalShare;
      const increaseAmount = input.amount - currentUserContribution;

      // Set user's contribution and lock it (they chose a specific amount)
      userDib.contributionAmount = input.amount;
      userDib.isContributionLocked = true;

      // Distribute the increase equally among all other participants (reduce each by same amount)
      if (otherCount > 0 && increaseAmount !== 0) {
        const reductionPerOther = increaseAmount / otherCount;
        for (const dib of otherDibs) {
          const currentAmount = dib.contributionAmount ? Number(dib.contributionAmount) : equalShare;
          // Reduce their contribution (but not below 0)
          dib.contributionAmount = Math.max(0, currentAmount - reductionPerOther);
          dib.isContributionLocked = false; // Others stay unlocked
        }
      }

      await ctx.em.flush();

      // Notify initiator of the change (use effective display name)
      if (initiatorDib.user.id !== user.id) {
        const group = userDib.group;
        let userMembership: GroupMembership | null = null;
        if (group) {
          userMembership = await ctx.em.findOne(GroupMembership, { user, group });
        }
        const effectiveUserName = getEffectiveDisplayName(user, userMembership);

        const newAmount = userDib.contributionAmount ? Number(userDib.contributionAmount) : 0;
        await NotificationService.notifyContributionChanged(
          ctx.em,
          [initiatorDib.user.id],
          effectiveUserName,
          item.name,
          previousAmount,
          newAmount,
          item.wishlist.id,
          item.id
        );
      }

      return {
        success: true,
        contributionAmount: userDib.contributionAmount ? Number(userDib.contributionAmount) : 0,
      };
    }),

  /**
   * Update group dib settings (initiator only)
   * Now only allows updating the deadline - headcount and flexible contributions are removed.
   */
  updateGroupDibSettings: protectedProcedure
    .input(z.object({
      itemId: z.string(),
      deadline: z.string().datetime().nullable().optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const item = await ctx.em.findOne(Item, { id: input.itemId });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      // Find the initiator dib (must be owned by current user)
      const initiatorDib = await ctx.em.findOne(Dib, {
        item,
        user,
        type: DibType.GROUP_INITIATOR,
      });
      if (!initiatorDib) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the group dib initiator can update settings' });
      }

      // Update deadline
      if (input.deadline !== undefined) {
        initiatorDib.deadline = input.deadline ? new Date(input.deadline) : undefined;
      }

      await ctx.em.flush();

      return {
        success: true,
        deadline: initiatorDib.deadline,
      };
    }),

  /**
   * Get detailed information about a group dib
   * Returns dynamic split calculations instead of fixed headcount-based shares.
   */
  getGroupDibDetails: protectedProcedure
    .input(z.object({ itemId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const item = await ctx.em.findOne(Item, { id: input.itemId }, { populate: ['wishlist', 'wishlist.owner'] });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      // PRIVACY: Block group dib details for PUBLIC wishlists to protect participant identities
      if (item.wishlist.visibility === WishlistVisibility.PUBLIC) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Group dib details are not available on public wishlists',
        });
      }

      const price = item.price ? Number(item.price) : 0;
      const recipient = buildUserReference(item.wishlist.owner);

      // Find all dibs for this item
      const allDibs = await ctx.em.find(
        Dib,
        { item },
        { populate: ['user', 'group'], orderBy: { createdAt: 'ASC' } }
      );

      const initiatorDib = allDibs.find((d) => d.type === DibType.GROUP_INITIATOR);
      if (!initiatorDib) {
        return null; // No group dib exists
      }

      const groupDibs = allDibs.filter((d) => d.groupDibId === initiatorDib.groupDibId);

      // Calculate dynamic values
      const dynamicEqualShare = calculateDynamicEqualShare(price, groupDibs);

      // Calculate totals
      const lockedTotal = groupDibs
        .filter((d) => d.isContributionLocked)
        .reduce((sum, d) => sum + (d.contributionAmount ? Number(d.contributionAmount) : 0), 0);
      const equalSplitCount = groupDibs.filter((d) => !d.isContributionLocked).length;
      const totalAllocated = lockedTotal + (equalSplitCount * dynamicEqualShare);
      const remainingCapacity = Math.max(0, price - totalAllocated);

      // Build participant list with effective contribution amounts
      const participants = groupDibs.map((d) => {
        const effectiveContribution = d.isContributionLocked
          ? (d.contributionAmount ? Number(d.contributionAmount) : 0)
          : dynamicEqualShare;

        const userRef = buildUserReference(d.user);

        return {
          id: d.id,
          visibleToUser: true,
          userId: userRef.id,
          displayName: userRef.displayName,
          avatarUrl: userRef.avatarUrl,
          type: d.type,
          contributionAmount: effectiveContribution,
          isContributionLocked: d.isContributionLocked,
          participantPurchased: d.participantPurchased,
          participantSettled: d.participantSettled,
          paymentMethods: getDecryptedPaymentMethods(d.user),
          isCurrentUser: d.user.id === user.id,
        };
      });

      // Find current user's contribution info
      const currentUserDib = groupDibs.find((d) => d.user.id === user.id);
      const yourContribution = currentUserDib
        ? (currentUserDib.isContributionLocked
            ? (currentUserDib.contributionAmount ? Number(currentUserDib.contributionAmount) : 0)
            : dynamicEqualShare)
        : 0;
      const othersTotal = totalAllocated - yourContribution;

      // Calculate the minimum contribution for the current user
      // This is what's needed to keep the item fully covered
      // = price - (what others are currently contributing)
      // But we also floor it at 0 (someone could theoretically cover 100%)
      const othersCurrentTotal = groupDibs
        .filter((d) => d.user.id !== user.id)
        .reduce((sum, d) => sum + (d.contributionAmount ? Number(d.contributionAmount) : 0), 0);
      const yourMinContribution = Math.max(0, price - othersCurrentTotal);

      return {
        groupDibId: initiatorDib.groupDibId,
        itemId: item.id,
        itemName: item.name,
        itemPrice: price,
        recipient: {
          id: recipient.id,
          displayName: recipient.displayName,
          avatarUrl: recipient.avatarUrl,
        },
        currentParticipants: groupDibs.length,
        // Dynamic split values (replacing fixed headcount model)
        dynamicEqualShare,
        lockedTotal,
        totalAllocated,
        remainingCapacity,
        // For pie chart visualization
        yourContribution,
        yourMinContribution,
        othersTotal,
        isYourContributionLocked: currentUserDib?.isContributionLocked ?? false,
        // Settings
        deadline: initiatorDib.deadline,
        participants,
        isInitiator: initiatorDib.user.id === user.id,
        isParticipant: groupDibs.some((d) => d.user.id === user.id),
      };
    }),

  /**
   * Mark a participant as settled (paid) - initiator only
   */
  markParticipantSettled: protectedProcedure
    .input(z.object({
      itemId: z.string(),
      participantUserId: z.string(),
      settled: z.boolean(),
    }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const item = await ctx.em.findOne(Item, { id: input.itemId });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      // Verify current user is the initiator
      const initiatorDib = await ctx.em.findOne(Dib, {
        item,
        user,
        type: DibType.GROUP_INITIATOR,
      });
      if (!initiatorDib) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the group dib initiator can mark participants as settled' });
      }

      // Find the participant's dib
      const participantDib = await ctx.em.findOne(Dib, {
        item,
        user: { id: input.participantUserId },
        groupDibId: initiatorDib.groupDibId,
      });
      if (!participantDib) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Participant not found in this group dib' });
      }

      participantDib.participantSettled = input.settled;
      participantDib.participantSettledAt = input.settled ? new Date() : undefined;
      await ctx.em.flush();

      return { success: true, settled: participantDib.participantSettled };
    }),

  /**
   * Mark own contribution as paid (participant marks themselves as having paid)
   */
  markParticipantPaid: protectedProcedure
    .input(z.object({
      itemId: z.string(),
      paid: z.boolean(),
    }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const item = await ctx.em.findOne(Item, { id: input.itemId }, { populate: ['wishlist'] });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const dib = await ctx.em.findOne(Dib, {
        item: { id: input.itemId },
        user,
      }, { populate: ['group'] });
      if (!dib || !dib.groupDibId) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'You are not part of a group dib for this item' });
      }

      dib.participantPurchased = input.paid;
      dib.participantPurchasedAt = input.paid ? new Date() : undefined;

      // Also sync the main purchased status so strikethrough shows in DibsChecklist
      dib.purchased = input.paid;
      dib.purchasedAt = input.paid ? new Date() : undefined;

      // If marking as paid, notify the group dib initiator
      if (input.paid) {
        // Find the initiator
        const initiatorDib = await ctx.em.findOne(
          Dib,
          { groupDibId: dib.groupDibId, type: DibType.GROUP_INITIATOR },
          { populate: ['user'] }
        );

        if (initiatorDib && initiatorDib.user.id !== user.id) {
          // Get effective display name for the participant in this group
          const group = dib.group;
          let userMembership: GroupMembership | null = null;
          if (group) {
            userMembership = await ctx.em.findOne(GroupMembership, { user, group });
          }
          const effectiveUserName = getEffectiveDisplayName(user, userMembership);
          const contributionAmount = dib.contributionAmount ? Number(dib.contributionAmount) : 0;

          await NotificationService.notifyParticipantPaid(
            ctx.em,
            [initiatorDib.user.id],
            effectiveUserName,
            item.name,
            contributionAmount,
            item.wishlist.id,
            item.id,
            user.id
          );
        }
      }

      await ctx.em.flush();

      return { success: true, paid: dib.participantPurchased };
    }),

  /**
   * Mark a group dib as purchased (initiator only)
   * Absorbs any unallocated amount to the initiator's contribution
   * Notifies all participants
   */
  markGroupDibPurchased: protectedProcedure
    .input(z.object({
      itemId: z.string(),
      purchased: z.boolean(),
    }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const item = await ctx.em.findOne(Item, { id: input.itemId }, { populate: ['wishlist'] });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      // Verify current user is the initiator
      const initiatorDib = await ctx.em.findOne(Dib, {
        item,
        user,
        type: DibType.GROUP_INITIATOR,
      }, { populate: ['group'] });
      if (!initiatorDib) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the group dib initiator can mark as purchased' });
      }

      const price = item.price ? Number(item.price) : 0;

      // Get all participants
      const allDibs = await ctx.em.find(
        Dib,
        { groupDibId: initiatorDib.groupDibId },
        { populate: ['user'] }
      );

      if (input.purchased) {
        // Calculate unallocated and absorb to initiator
        const totalAllocatedByOthers = allDibs
          .filter((d) => d.id !== initiatorDib.id)
          .reduce((sum, d) => sum + (d.contributionAmount ? Number(d.contributionAmount) : 0), 0);

        const initiatorFinalAmount = price - totalAllocatedByOthers;
        initiatorDib.contributionAmount = initiatorFinalAmount;
      }

      // Mark only the initiator's dib as purchased
      // Participants should mark themselves as settled/paid separately
      initiatorDib.purchased = input.purchased;
      initiatorDib.purchasedAt = input.purchased ? new Date() : undefined;

      await ctx.em.flush();

      // Notify all participants except the initiator (use effective display name)
      const participantUserIds = allDibs
        .filter((d) => d.user.id !== user.id)
        .map((d) => d.user.id);

      if (participantUserIds.length > 0 && input.purchased) {
        const group = initiatorDib.group;
        let userMembership: GroupMembership | null = null;
        if (group) {
          userMembership = await ctx.em.findOne(GroupMembership, { user, group });
        }
        const effectiveUserName = getEffectiveDisplayName(user, userMembership);

        await NotificationService.notifyGroupDibPurchased(
          ctx.em,
          participantUserIds,
          effectiveUserName,
          item.name,
          item.wishlist.id
        );
        // TODO: Send email to participants with email preferences enabled
      }

      return {
        success: true,
        purchased: input.purchased,
        initiatorFinalContribution: initiatorDib.contributionAmount,
      };
    }),

  /**
   * Disband a group dib (initiator only)
   * Removes all dibs and notifies participants
   */
  disbandGroupDib: protectedProcedure
    .input(z.object({ itemId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const item = await ctx.em.findOne(Item, { id: input.itemId }, { populate: ['wishlist'] });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      // Verify current user is the initiator
      const initiatorDib = await ctx.em.findOne(Dib, {
        item,
        user,
        type: DibType.GROUP_INITIATOR,
      }, { populate: ['group'] });
      if (!initiatorDib) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only the group dib initiator can disband' });
      }

      // Get all participants to notify them
      const allDibs = await ctx.em.find(
        Dib,
        { groupDibId: initiatorDib.groupDibId },
        { populate: ['user'] }
      );

      // Get participant user IDs (excluding initiator)
      const participantUserIds = allDibs
        .filter((d) => d.user.id !== user.id)
        .map((d) => d.user.id);

      // Remove ITEM_CLAIMED notifications for the initiator (the one who started the group dib)
      // The group dib was started by the initiator, so we remove their claim notification
      await NotificationService.removeItemClaimedNotifications(ctx.em, input.itemId, user.id);

      // Remove all dibs in the group
      for (const dib of allDibs) {
        ctx.em.remove(dib);
      }
      await ctx.em.flush();

      // Notify participants that the group dib was disbanded
      if (participantUserIds.length > 0) {
        const group = initiatorDib.group;
        let userMembership: GroupMembership | null = null;
        if (group) {
          userMembership = await ctx.em.findOne(GroupMembership, { user, group });
        }
        const effectiveUserName = getEffectiveDisplayName(user, userMembership);

        // Use notifyGroupDibLeft to inform participants (repurposed message)
        for (const participantId of participantUserIds) {
          await NotificationService.create({
            em: ctx.em,
            userId: participantId,
            type: NotificationType.GROUP_DIB_LEFT,
            title: 'Group Dib Disbanded',
            message: `${effectiveUserName} disbanded the group dib for "${item.name}"`,
            priority: NotificationPriority.MEDIUM,
            metadata: {
              wishlistId: item.wishlist.id,
              itemName: item.name,
              actorId: user.id,
              actorName: effectiveUserName,
            },
          });
        }
      }

      return { success: true };
    }),
});
