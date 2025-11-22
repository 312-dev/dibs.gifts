import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Dib, DibType } from '../../../entities/dib/Dib.entity';
import { Item } from '../../../entities/item/Item.entity';
import { User } from '../../../entities/user/User.entity';
import { GroupMembership } from '../../../entities/group/GroupMembership.entity';
import { TRPCError } from '@trpc/server';
import { NotificationService } from '../../services/notification.service';

export const dibRouter = router({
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

      // Calculate already claimed quantity
      const existingDibs = await ctx.em.find(Dib, { item });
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
});
