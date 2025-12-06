import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { TRPCError } from '@trpc/server';
import { User } from '../../../entities/user/User.entity';
import { Wishlist, WishlistType } from '../../../entities/wishlist/Wishlist.entity';
import { WishlistRecipient } from '../../../entities/wishlist/WishlistRecipient.entity';
import { Event, EventListMode } from '../../../entities/event/Event.entity';
import { GroupMembership, GroupRole } from '../../../entities/group/GroupMembership.entity';
import { NotificationService } from '../../services/notification.service';
import { getAvatarUrl } from '../../utils/avatar';
import type { EntityManager } from '@mikro-orm/core';

/**
 * Helper function to check if a user is a recipient of a wishlist.
 * Recipients CANNOT see dib activity on the wishlist.
 */
export async function isWishlistRecipient(
  em: EntityManager,
  wishlistId: string,
  userId: string
): Promise<boolean> {
  const recipient = await em.findOne(WishlistRecipient, {
    wishlist: { id: wishlistId },
    user: { id: userId },
  });
  return !!recipient;
}

/**
 * Helper function to check if a user can manage recipients for an event's shared list
 */
async function canManageEventRecipients(
  em: EntityManager,
  eventId: string,
  userId: string
): Promise<boolean> {
  const event = await em.findOne(Event, { id: eventId }, { populate: ['group', 'createdBy'] });
  if (!event) return false;

  // Event creator can manage
  if (event.createdBy?.id === userId) return true;

  // Group admins can manage
  const membership = await em.findOne(GroupMembership, {
    user: { id: userId },
    group: { id: event.group.id },
  });

  return membership?.role === GroupRole.ADMIN;
}

export const wishlistRecipientRouter = router({
  /**
   * Add a group member as recipient to a single event list.
   * Recipients CANNOT see dib activity on the wishlist.
   */
  addEventRecipient: protectedProcedure
    .input(
      z.object({
        eventId: z.string(),
        userId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      const event = await ctx.em.findOne(
        Event,
        { id: input.eventId },
        { populate: ['group', 'createdBy'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });

      if (event.listMode !== EventListMode.SINGLE_SHARED_LIST) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This event does not have a shared list',
        });
      }

      // Check if user can manage recipients
      const canManage = await canManageEventRecipients(ctx.em, event.id, user.id);
      if (!canManage) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'Only event creators and admins can manage recipients' });
      }

      // Verify target user is a group member
      const targetMembership = await ctx.em.findOne(GroupMembership, {
        user: { id: input.userId },
        group: { id: event.group.id },
      });
      if (!targetMembership) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'User is not a member of this group' });
      }

      // Get the event's wishlist
      const wishlist = await ctx.em.findOne(Wishlist, {
        event: { id: event.id },
        type: WishlistType.EVENT,
      });
      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Event wishlist not found' });
      }

      // Check if already a recipient
      const existingRecipient = await ctx.em.findOne(WishlistRecipient, {
        wishlist: { id: wishlist.id },
        user: { id: input.userId },
      });
      if (existingRecipient) {
        return { success: true, alreadyRecipient: true };
      }

      // Add as recipient
      const targetUser = await ctx.em.findOne(User, { id: input.userId });
      if (!targetUser) throw new TRPCError({ code: 'NOT_FOUND' });

      const recipient = new WishlistRecipient(wishlist, targetUser, user);
      ctx.em.persist(recipient);
      await ctx.em.flush();

      // Notify the added user
      await NotificationService.notifyWishlistRecipientAdded(
        ctx.em,
        targetUser.id,
        user.displayName || user.email,
        event.name,
        wishlist.id,
        user.id
      );

      return { success: true, alreadyRecipient: false };
    }),

  /**
   * Remove a recipient from a single event list
   */
  removeEventRecipient: protectedProcedure
    .input(
      z.object({
        eventId: z.string(),
        userId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      const event = await ctx.em.findOne(
        Event,
        { id: input.eventId },
        { populate: ['group', 'createdBy'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });

      if (event.listMode !== EventListMode.SINGLE_SHARED_LIST) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This event does not have a shared list',
        });
      }

      // Check if user can manage recipients
      const canManage = await canManageEventRecipients(ctx.em, event.id, user.id);
      if (!canManage) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      // Get the event's wishlist
      const wishlist = await ctx.em.findOne(Wishlist, {
        event: { id: event.id },
        type: WishlistType.EVENT,
      });
      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Event wishlist not found' });
      }

      const recipient = await ctx.em.findOne(WishlistRecipient, {
        wishlist: { id: wishlist.id },
        user: { id: input.userId },
      });

      if (!recipient) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Recipient not found' });
      }

      ctx.em.remove(recipient);
      await ctx.em.flush();

      return { success: true };
    }),

  /**
   * List recipients for a single event list
   */
  listEventRecipients: protectedProcedure
    .input(z.object({ eventId: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'UNAUTHORIZED' });

      const event = await ctx.em.findOne(
        Event,
        { id: input.eventId },
        { populate: ['group', 'createdBy'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });

      // Verify user is a group member
      const membership = await ctx.em.findOne(GroupMembership, {
        user: { id: user.id },
        group: { id: event.group.id },
      });
      if (!membership) {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }

      if (event.listMode !== EventListMode.SINGLE_SHARED_LIST) {
        return [];
      }

      // Get the event's wishlist
      const wishlist = await ctx.em.findOne(Wishlist, {
        event: { id: event.id },
        type: WishlistType.EVENT,
      });
      if (!wishlist) {
        return [];
      }

      const recipients = await ctx.em.find(
        WishlistRecipient,
        { wishlist: { id: wishlist.id } },
        { populate: ['user'], orderBy: { addedAt: 'ASC' } }
      );

      return recipients.map((recipient) => ({
        id: recipient.id,
        userId: recipient.user.id,
        displayName: recipient.user.displayName || recipient.user.email,
        avatarUrl: getAvatarUrl(recipient.user),
        addedAt: recipient.addedAt,
      }));
    }),
});
