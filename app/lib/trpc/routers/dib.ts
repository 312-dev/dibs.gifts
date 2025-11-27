import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Dib, DibType } from '../../../entities/dib/Dib.entity';
import { Item } from '../../../entities/item/Item.entity';
import { GiftIdea } from '../../../entities/gift-idea/GiftIdea.entity';
import { User } from '../../../entities/user/User.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { Event } from '../../../entities/event/Event.entity';
import { NotificationType, NotificationPriority } from '../../../entities/notification/Notification.entity';
import { WishlistStatus, WishlistVisibility } from '../../../entities/wishlist/Wishlist.entity';
import { TRPCError } from '@trpc/server';
import { NotificationService } from '../../services/notification.service';
import { getEffectiveDisplayName } from '../../utils/identity';

export const dibRouter = router({
  /**
   * Get count of active dibs (unpurchased dibs - items not crossed off yet)
   * Only counts dibs from wishlists the user still has access to
   */
  getActiveDibsCount: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    // Fetch all unpurchased dibs with wishlist/event info to filter by access
    const dibs = await ctx.em.find(
      Dib,
      { user, purchased: false },
      {
        populate: [
          'item.wishlist',
          'item.wishlist.owner',
          'item.wishlist.event',
          'giftIdea.wishlist',
          'giftIdea.wishlist.owner',
          'giftIdea.wishlist.event',
        ],
      }
    );

    // Get all events to fetch group info
    const eventIds = dibs
      .map((dib) => {
        if (dib.item) {
          return (dib.item.wishlist as { event?: { id: string } } | undefined)?.event?.id;
        }
        if (dib.giftIdea) {
          return (dib.giftIdea.wishlist as { event?: { id: string } } | undefined)?.event?.id;
        }
        return undefined;
      })
      .filter((id): id is string => !!id);

    const events = eventIds.length > 0
      ? await ctx.em.find(Event, { id: { $in: eventIds } }, { populate: ['group'] })
      : [];
    const eventMap = new Map(events.map((e) => [e.id, e]));

    // Collect all wishlist owner IDs for visibility checks
    const allWishlistOwnerIds = new Set<string>();
    dibs.forEach((dib) => {
      const wishlist = dib.item
        ? (dib.item.wishlist as { owner?: { id?: string } } | undefined)
        : (dib.giftIdea?.wishlist as { owner?: { id?: string } } | undefined);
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
      const wishlist: WishlistType | undefined = dib.item
        ? (dib.item.wishlist as WishlistType | undefined)
        : (dib.giftIdea?.wishlist as WishlistType | undefined);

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
        case WishlistVisibility.GROUPS_AND_LINK:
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
   * Get all dibs for the current user with item/giftIdea, wishlist, and event info
   */
  getMyDibs: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const dibs = await ctx.em.find(
      Dib,
      { user },
      {
        populate: [
          'item',
          'item.wishlist',
          'item.wishlist.owner',
          'item.wishlist.event',
          'giftIdea',
          'giftIdea.wishlist',
          'giftIdea.wishlist.owner',
          'giftIdea.wishlist.event',
          'giftIdea.addedByUser',
        ],
        orderBy: { createdAt: 'DESC' },
      }
    );

    // Get all events for these dibs to fetch group info
    const eventIds = dibs
      .map((dib) => {
        if (dib.item) {
          return (dib.item.wishlist as { event?: { id: string } } | undefined)?.event?.id;
        }
        if (dib.giftIdea) {
          return (dib.giftIdea.wishlist as { event?: { id: string } } | undefined)?.event?.id;
        }
        return undefined;
      })
      .filter((id): id is string => !!id);

    const events = eventIds.length > 0
      ? await ctx.em.find(Event, { id: { $in: eventIds } }, { populate: ['group'] })
      : [];
    const eventMap = new Map(events.map((e) => [e.id, e]));

    // Collect all wishlist owner IDs for visibility checks
    const allWishlistOwnerIds = new Set<string>();
    dibs.forEach((dib) => {
      const wishlist = dib.item
        ? (dib.item.wishlist as { owner?: { id?: string } } | undefined)
        : (dib.giftIdea?.wishlist as { owner?: { id?: string } } | undefined);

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
        // Must have either item or giftIdea with valid wishlist data
        // Also exclude dibs from archived wishlists and wishlists user no longer has access to
        type WishlistType = {
          id?: string;
          owner?: { id?: string };
          status?: string;
          visibility?: string;
          sharedWithGroupIds?: string[];
          event?: { id: string };
        };
        const wishlist: WishlistType | undefined = dib.item
          ? (dib.item.wishlist as WishlistType | undefined)
          : (dib.giftIdea?.wishlist as WishlistType | undefined);

        if (!wishlist?.id || !wishlist?.owner?.id) return false;
        if (wishlist.status === WishlistStatus.ARCHIVED) return false;

        const ownerId = wishlist.owner.id;
        const visibility = wishlist.visibility as WishlistVisibility | undefined;

        // Check visibility-based access
        switch (visibility) {
          case WishlistVisibility.PRIVATE:
            // Private wishlists - user cannot see dibs (they can't dib their own items anyway)
            return false;

          case WishlistVisibility.PUBLIC:
            // Public wishlists - always visible
            break;

          case WishlistVisibility.SPECIFIC_GROUPS:
            // User must be a member of one of the specified groups
            if (!wishlist.sharedWithGroupIds?.some((groupId) => userGroupIds.has(groupId))) {
              return false;
            }
            break;

          case WishlistVisibility.ALL_MY_GROUPS:
          case WishlistVisibility.GROUPS_AND_LINK:
          default:
            // User must share at least one group with the owner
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
        // Handle item-based dibs
        if (dib.item) {
          const item = dib.item as Item & {
            wishlist: {
              id: string;
              name: string;
              owner: { id: string; displayName: string; customAvatarUrl?: string; generatedAvatarUrl?: string };
              event?: { id: string; name: string };
            };
          };

          const eventId = item.wishlist?.event?.id;
          const event = eventId ? eventMap.get(eventId) : undefined;

          return {
            id: dib.id,
            createdAt: dib.createdAt,
            purchased: dib.purchased,
            purchasedAt: dib.purchasedAt,
            quantity: dib.quantity,
            type: 'item' as const,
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
            },
            giftIdea: null,
            wishlist: {
              id: item.wishlist.id,
              name: item.wishlist.name,
              owner: {
                id: item.wishlist.owner.id,
                displayName: item.wishlist.owner.displayName,
                avatarUrl: item.wishlist.owner.customAvatarUrl || item.wishlist.owner.generatedAvatarUrl,
              },
            },
            event: event
              ? {
                  id: event.id,
                  name: event.name,
                  groupId: (event.group as { id: string } | undefined)?.id,
                }
              : null,
          };
        }

        // Handle gift idea-based dibs
        const giftIdea = dib.giftIdea as GiftIdea & {
          wishlist: {
            id: string;
            name: string;
            owner: { id: string; displayName: string; customAvatarUrl?: string; generatedAvatarUrl?: string };
            event?: { id: string; name: string };
          };
          addedByUser: { id: string; displayName: string };
        };

        const eventId = giftIdea.wishlist?.event?.id;
        const event = eventId ? eventMap.get(eventId) : undefined;

        return {
          id: dib.id,
          createdAt: dib.createdAt,
          purchased: dib.purchased,
          purchasedAt: dib.purchasedAt,
          quantity: dib.quantity,
          type: 'giftIdea' as const,
          // Group dib fields
          dibType: dib.type,
          contributionAmount: dib.contributionAmount != null ? Number(dib.contributionAmount) : null,
          participantPurchased: dib.participantPurchased,
          participantSettled: dib.participantSettled,
          groupDibId: dib.groupDibId,
          item: null,
          giftIdea: {
            id: giftIdea.id,
            name: giftIdea.name,
            price: giftIdea.price != null ? Number(giftIdea.price) : null,
            thumbnailUrl: giftIdea.thumbnailUrl,
            url: giftIdea.url,
            addedByUserId: giftIdea.addedByUser.id,
            addedByUserDisplayName: giftIdea.addedByUser.displayName,
          },
          wishlist: {
            id: giftIdea.wishlist.id,
            name: giftIdea.wishlist.name,
            owner: {
              id: giftIdea.wishlist.owner.id,
              displayName: giftIdea.wishlist.owner.displayName,
              avatarUrl: giftIdea.wishlist.owner.customAvatarUrl || giftIdea.wishlist.owner.generatedAvatarUrl,
            },
          },
          event: event
            ? {
                id: event.id,
                name: event.name,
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
      const participantCount = groupDib
        ? existingDibs.filter((d) => d.groupDibId === groupDib.groupDibId).length
        : 0;

      return {
        eligible: priceEligible,
        hasExistingGroupDib: !!groupDib,
        canStartGroupDib: priceEligible && existingDibs.length === 0,
        canJoin,
        userHasDib,
        isLockedToOtherGroup: !!groupDib && !isInGroup,
        participantCount,
        targetParticipants: groupDib?.targetParticipants,
      };
    }),

  /**
   * Mark a dib as purchased or unpurchased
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

        const dib = new Dib(user, DibType.INDIVIDUAL, requestedQuantity, item, undefined);
        em.persist(dib);
        await em.flush();

        // Send notifications to other group members (excluding the dibber and wishlist owner)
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
              item.wishlist.id
            );
          }
        }

        return dib;
      }); // End of transaction
    }),

  startGroupDib: protectedProcedure
    .input(z.object({
      itemId: z.string(),
      targetParticipants: z.number().min(2).max(20),
      allowFlexibleContributions: z.boolean().optional(),
      deadline: z.string().datetime().optional(),
      preset: z.enum(['even', 'cover_more']).optional(),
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

        // Calculate contribution amount based on preset
        const baseShare = price > 0 ? price / input.targetParticipants : undefined;
        let initiatorContribution = baseShare;
        if (input.preset === 'cover_more' && baseShare) {
          // Initiator covers 1.5x the base share
          initiatorContribution = baseShare * 1.5;
        }

        // Create group dib as initiator
        const groupDibId = `group_${Date.now()}_${user.id}`;
        const dib = new Dib(user, DibType.GROUP_INITIATOR, 1, item, undefined);
        dib.groupDibId = groupDibId;
        dib.targetParticipants = input.targetParticipants;
        dib.group = item.wishlist.event?.group;
        dib.contributionAmount = initiatorContribution;
        dib.allowFlexibleContributions = input.allowFlexibleContributions ?? false;
        dib.deadline = input.deadline ? new Date(input.deadline) : undefined;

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
              item.wishlist.id
            );
          }
        }

        return {
          id: dib.id,
          groupDibId: dib.groupDibId,
          targetParticipants: dib.targetParticipants,
          contributionAmount: dib.contributionAmount,
          allowFlexibleContributions: dib.allowFlexibleContributions,
          deadline: dib.deadline,
        };
      }); // End of transaction
    }),

  joinGroupDib: protectedProcedure
    .input(z.object({ itemId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(
        Item,
        { id: input.itemId },
        { populate: ['wishlist', 'wishlist.owner', 'wishlist.event', 'wishlist.event.group', 'dibs', 'dibs.user'] }
      );
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Find existing group dib initiator
      const existingDibs = await ctx.em.find(Dib, { item }, { populate: ['user', 'group'] });
      const initiatorDib = existingDibs.find((d) => d.type === DibType.GROUP_INITIATOR);

      if (!initiatorDib) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'No active group dib exists for this item',
        });
      }

      // Check if user already joined this group dib
      const alreadyJoined = existingDibs.some((d) => d.user.id === user.id);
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

      // Calculate base share for the joiner
      const price = item.price ? Number(item.price) : 0;
      const baseShare = price > 0 && initiatorDib.targetParticipants
        ? price / initiatorDib.targetParticipants
        : undefined;

      // Create participant dib linked to the group dib
      const dib = new Dib(user, DibType.GROUP_PARTICIPANT, 1, item, undefined);
      dib.groupDibId = initiatorDib.groupDibId;
      dib.group = group;
      dib.contributionAmount = baseShare;

      await ctx.em.persistAndFlush(dib);

      // Notify the initiator that someone joined (use effective display name)
      const effectiveUserName = getEffectiveDisplayName(user, userMembership);
      await NotificationService.notifyGroupDibJoined(
        ctx.em,
        [initiatorDib.user.id],
        effectiveUserName,
        item.name,
        item.wishlist.id,
        item.id
      );

      // TODO: Send email if initiator has email preferences enabled

      return {
        id: dib.id,
        contributionAmount: dib.contributionAmount,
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
      });

      if (!dib) throw new TRPCError({ code: 'NOT_FOUND' });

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
        id: dib.user.id,
        displayName: dib.user.displayName,
        avatarUrl: dib.user.customAvatarUrl || dib.user.generatedAvatarUrl,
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
   * Call dibs on a gift idea
   */
  callDibsOnGiftIdea: protectedProcedure
    .input(z.object({ giftIdeaId: z.string(), quantity: z.number().min(1).optional() }))
    .mutation(async ({ ctx, input }) => {
      const giftIdea = await ctx.em.findOne(
        GiftIdea,
        { id: input.giftIdeaId },
        { populate: ['wishlist', 'wishlist.owner', 'wishlist.event', 'wishlist.event.group', 'addedByUser', 'dibs'] }
      );
      if (!giftIdea) throw new TRPCError({ code: 'NOT_FOUND' });

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Can't dib on your own idea
      if (giftIdea.addedByUser.id === user.id) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'You cannot call dibs on your own gift idea',
        });
      }

      // Check existing dibs
      const existingDibs = await ctx.em.find(Dib, { giftIdea }, { populate: ['group'] });
      const claimedQuantity = existingDibs.reduce((sum, dib) => sum + dib.quantity, 0);
      const availableQuantity = giftIdea.quantity - claimedQuantity;

      const requestedQuantity = input.quantity ?? 1;

      if (availableQuantity <= 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Gift idea already fully dibbed' });
      }

      if (requestedQuantity > availableQuantity) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: `Only ${availableQuantity} available to dib` });
      }

      const dib = new Dib(user, DibType.INDIVIDUAL, requestedQuantity, undefined, giftIdea);
      await ctx.em.persistAndFlush(dib);

      return dib;
    }),

  /**
   * Undo dibs on a gift idea
   */
  undoDibsOnGiftIdea: protectedProcedure
    .input(z.object({ giftIdeaId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const dib = await ctx.em.findOne(Dib, {
        giftIdea: { id: input.giftIdeaId },
        user,
      });

      if (!dib) throw new TRPCError({ code: 'NOT_FOUND' });

      await ctx.em.removeAndFlush(dib);
      return { success: true };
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
          newInitiator.targetParticipants = userDib.targetParticipants;
          newInitiator.allowFlexibleContributions = userDib.allowFlexibleContributions;
          newInitiator.deadline = userDib.deadline;

          // Notify the new initiator
          await NotificationService.notifyGroupDibPromoted(
            ctx.em,
            [newInitiator.user.id],
            item.name,
            item.wishlist.id,
            item.id
          );

          // Remove the old initiator's dib
          await ctx.em.removeAndFlush(userDib);

          return { success: true, promoted: newInitiator.user.id };
        } else {
          // No participants, just dissolve the group dib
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
          item.id
        );
        // TODO: Send email if initiator has email preferences enabled
      }

      await ctx.em.removeAndFlush(userDib);
      return { success: true };
    }),

  /**
   * Update contribution amount for a group dib participant
   */
  updateContributionAmount: protectedProcedure
    .input(z.object({
      itemId: z.string(),
      amount: z.number().min(0),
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

      // Check if flexible contributions are allowed
      if (!initiatorDib.allowFlexibleContributions) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Flexible contributions are not enabled for this group dib' });
      }

      // Calculate base share and current allocations
      const baseShare = initiatorDib.targetParticipants ? price / initiatorDib.targetParticipants : 0;
      const allDibs = await ctx.em.find(Dib, { groupDibId: userDib.groupDibId });
      const totalAllocated = allDibs.reduce((sum, d) => {
        if (d.id === userDib.id) return sum; // Exclude current user's amount
        return sum + (d.contributionAmount ? Number(d.contributionAmount) : 0);
      }, 0);

      const maxAllowedAmount = price - totalAllocated;
      if (input.amount > maxAllowedAmount) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `Maximum contribution allowed is $${maxAllowedAmount.toFixed(2)}`,
        });
      }

      const previousAmount = userDib.contributionAmount ? Number(userDib.contributionAmount) : baseShare;
      const isReducingBelowBase = input.amount < baseShare;

      userDib.contributionAmount = input.amount;
      await ctx.em.flush();

      // Notify initiator of the change (use effective display name)
      if (initiatorDib.user.id !== user.id) {
        const group = userDib.group;
        let userMembership: GroupMembership | null = null;
        if (group) {
          userMembership = await ctx.em.findOne(GroupMembership, { user, group });
        }
        const effectiveUserName = getEffectiveDisplayName(user, userMembership);

        await NotificationService.notifyContributionChanged(
          ctx.em,
          [initiatorDib.user.id],
          effectiveUserName,
          item.name,
          previousAmount,
          input.amount,
          item.wishlist.id,
          item.id
        );
        // TODO: Send email if initiator has email preferences enabled
      }

      return {
        success: true,
        contributionAmount: userDib.contributionAmount,
        isReducingBelowBase,
      };
    }),

  /**
   * Update group dib settings (initiator only)
   */
  updateGroupDibSettings: protectedProcedure
    .input(z.object({
      itemId: z.string(),
      targetParticipants: z.number().min(2).max(20).optional(),
      allowFlexibleContributions: z.boolean().optional(),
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

      // Get current participants count
      const allDibs = await ctx.em.find(Dib, { groupDibId: initiatorDib.groupDibId });
      const currentParticipantCount = allDibs.length;

      // Validate target participants change
      if (input.targetParticipants !== undefined) {
        if (input.targetParticipants < currentParticipantCount) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `Cannot reduce target below current participant count (${currentParticipantCount})`,
          });
        }
        initiatorDib.targetParticipants = input.targetParticipants;
      }

      // Handle flexible contributions toggle
      if (input.allowFlexibleContributions !== undefined) {
        // Check if any participant has customized their contribution
        if (initiatorDib.allowFlexibleContributions && !input.allowFlexibleContributions) {
          const price = item.price ? Number(item.price) : 0;
          const baseShare = initiatorDib.targetParticipants ? price / initiatorDib.targetParticipants : 0;

          const hasCustomContributions = allDibs.some((d) => {
            if (d.type === DibType.GROUP_INITIATOR) return false;
            const contribution = d.contributionAmount ? Number(d.contributionAmount) : 0;
            return Math.abs(contribution - baseShare) > 0.01; // Allow small floating point differences
          });

          if (hasCustomContributions) {
            throw new TRPCError({
              code: 'BAD_REQUEST',
              message: 'Cannot disable flexible contributions when participants have customized amounts',
            });
          }
        }
        initiatorDib.allowFlexibleContributions = input.allowFlexibleContributions;
      }

      // Update deadline
      if (input.deadline !== undefined) {
        initiatorDib.deadline = input.deadline ? new Date(input.deadline) : undefined;
      }

      await ctx.em.flush();

      return {
        success: true,
        targetParticipants: initiatorDib.targetParticipants,
        allowFlexibleContributions: initiatorDib.allowFlexibleContributions,
        deadline: initiatorDib.deadline,
      };
    }),

  /**
   * Get detailed information about a group dib
   */
  getGroupDibDetails: protectedProcedure
    .input(z.object({ itemId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const item = await ctx.em.findOne(Item, { id: input.itemId });
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const price = item.price ? Number(item.price) : 0;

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
      const baseShare = initiatorDib.targetParticipants && price > 0
        ? price / initiatorDib.targetParticipants
        : 0;

      const totalAllocated = groupDibs.reduce(
        (sum, d) => sum + (d.contributionAmount ? Number(d.contributionAmount) : 0),
        0
      );
      const unallocated = price - totalAllocated;

      const participants = groupDibs.map((d) => ({
        id: d.id,
        visibleToUser: true,
        userId: d.user.id,
        displayName: d.user.displayName,
        avatarUrl: d.user.customAvatarUrl || d.user.generatedAvatarUrl,
        type: d.type,
        contributionAmount: d.contributionAmount ? Number(d.contributionAmount) : baseShare,
        participantPurchased: d.participantPurchased,
        participantSettled: d.participantSettled,
        paymentMethods: d.user.paymentMethods,
        isCurrentUser: d.user.id === user.id,
      }));

      return {
        groupDibId: initiatorDib.groupDibId,
        itemId: item.id,
        itemName: item.name,
        itemPrice: price,
        targetParticipants: initiatorDib.targetParticipants,
        currentParticipants: groupDibs.length,
        baseShare,
        totalAllocated,
        unallocated,
        allowFlexibleContributions: initiatorDib.allowFlexibleContributions,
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

      const dib = await ctx.em.findOne(Dib, {
        item: { id: input.itemId },
        user,
      });
      if (!dib || !dib.groupDibId) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'You are not part of a group dib for this item' });
      }

      dib.participantPurchased = input.paid;
      dib.participantPurchasedAt = input.paid ? new Date() : undefined;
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

      // Mark all dibs as purchased/unpurchased
      for (const dib of allDibs) {
        dib.purchased = input.purchased;
        dib.purchasedAt = input.purchased ? new Date() : undefined;
      }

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
