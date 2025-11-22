import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Dib, DibType } from '../../../entities/dib/Dib.entity';
import { Item } from '../../../entities/item/Item.entity';
import { User } from '../../../entities/user/User.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { Event } from '../../../entities/event/Event.entity';
import { TRPCError } from '@trpc/server';
import { NotificationService } from '../../services/notification.service';

export const dibRouter = router({
  /**
   * Get count of active dibs (unpurchased dibs - items not crossed off yet)
   */
  getActiveDibsCount: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    // Count all unpurchased dibs for the user (items not crossed off)
    const count = await ctx.em.count(Dib, { user, purchased: false });

    return { count };
  }),

  /**
   * Get all dibs for the current user with item, wishlist, and event info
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
        ],
        orderBy: { createdAt: 'DESC' },
      }
    );

    // Get all events for these dibs to fetch group info
    const eventIds = dibs
      .map((dib) => (dib.item?.wishlist as { event?: { id: string } } | undefined)?.event?.id)
      .filter((id): id is string => !!id);

    const events = eventIds.length > 0
      ? await ctx.em.find(Event, { id: { $in: eventIds } }, { populate: ['group'] })
      : [];
    const eventMap = new Map(events.map((e) => [e.id, e]));

    // Filter out dibs with missing data and map to response format
    return dibs
      .filter((dib) => {
        // Skip dibs where item or wishlist data is missing
        const item = dib.item;
        if (!item) return false;
        const wishlist = item.wishlist as { id?: string; owner?: { id?: string } } | undefined;
        if (!wishlist?.id || !wishlist?.owner?.id) return false;
        return true;
      })
      .map((dib) => {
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
          item: {
            id: item.id,
            name: item.name,
            price: item.price != null ? Number(item.price) : null,
            thumbnailUrl: item.thumbnailUrl,
          },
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
    .input(z.object({ itemId: z.string(), quantity: z.number().min(1).optional() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(
        Item,
        { id: input.itemId },
        { populate: ['wishlist', 'wishlist.owner', 'wishlist.event', 'wishlist.event.group', 'dibs'] }
      );
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Check for group dib exclusivity - if a group dib exists, only members of that group can claim
      const existingDibs = await ctx.em.find(Dib, { item }, { populate: ['group'] });
      const groupDib = existingDibs.find((d) => d.type === DibType.GROUP_INITIATOR);

      if (groupDib && groupDib.group) {
        // Item is locked to a specific group - verify user is a member
        const membership = await ctx.em.findOne(GroupMembership, { user, group: groupDib.group });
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
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Item already fully claimed' });
      }

      if (requestedQuantity > availableQuantity) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: `Only ${availableQuantity} available to claim` });
      }

      const dib = new Dib(item, user, DibType.INDIVIDUAL, requestedQuantity);
      await ctx.em.persistAndFlush(dib);

      // Send notifications to other group members (excluding the dibber and wishlist owner)
      const group = item.wishlist.event?.group;
      if (group) {
        const memberships = await ctx.em.find(GroupMembership, { group });
        const recipientIds = memberships
          .map((m) => m.user.id)
          .filter((id) => id !== user.id && id !== item.wishlist.owner.id);

        if (recipientIds.length > 0) {
          await NotificationService.notifyItemClaimed(
            ctx.em,
            recipientIds,
            user.displayName,
            item.name,
            item.wishlist.owner.displayName,
            group.id,
            item.id
          );
        }
      }

      return dib;
    }),

  startGroupDib: protectedProcedure
    .input(z.object({ itemId: z.string(), targetParticipants: z.number().min(2).optional() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.em.findOne(
        Item,
        { id: input.itemId },
        { populate: ['wishlist', 'wishlist.owner', 'wishlist.event', 'wishlist.event.group', 'dibs'] }
      );
      if (!item) throw new TRPCError({ code: 'NOT_FOUND' });

      const user = await ctx.em.findOne(User, { email: ctx.user.email });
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
      const existingDibs = await ctx.em.find(Dib, { item });
      if (existingDibs.length > 0) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Item already has a dib' });
      }

      // Create group dib as initiator
      const groupDibId = `group_${Date.now()}_${user.id}`;
      const dib = new Dib(item, user, DibType.GROUP_INITIATOR, 1);
      dib.groupDibId = groupDibId;
      dib.targetParticipants = input.targetParticipants || 2;
      dib.group = item.wishlist.event?.group;

      await ctx.em.persistAndFlush(dib);

      // Send notifications to other group members
      const group = item.wishlist.event?.group;
      if (group) {
        const memberships = await ctx.em.find(GroupMembership, { group });
        const recipientIds = memberships
          .map((m) => m.user.id)
          .filter((id) => id !== user.id && id !== item.wishlist.owner.id);

        if (recipientIds.length > 0) {
          await NotificationService.notifyItemClaimed(
            ctx.em,
            recipientIds,
            user.displayName,
            item.name,
            item.wishlist.owner.displayName,
            group.id,
            item.id
          );
        }
      }

      return dib;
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
      if (group) {
        const membership = await ctx.em.findOne(GroupMembership, { user, group });
        if (!membership) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'You must be in the same group to join this group dib',
          });
        }
      }

      // Create participant dib linked to the group dib
      const dib = new Dib(item, user, DibType.GROUP_PARTICIPANT, 1);
      dib.groupDibId = initiatorDib.groupDibId;
      dib.group = group;

      await ctx.em.persistAndFlush(dib);

      // Notify the initiator that someone joined
      await NotificationService.notifyGroupDibJoined(
        ctx.em,
        [initiatorDib.user.id],
        user.displayName,
        item.name,
        item.wishlist.id
      );

      return dib;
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
        { populate: ['wishlist', 'wishlist.owner', 'dibs', 'dibs.user'] }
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

      // Send notifications to all dibbers
      const dibberUserIds = dibs.map((dib) => dib.user.id);
      await NotificationService.notifyDibRevealed(
        ctx.em,
        dibberUserIds,
        currentUser.displayName,
        item.name,
        item.wishlist.id
      );

      return { dibbers };
    }),
});
