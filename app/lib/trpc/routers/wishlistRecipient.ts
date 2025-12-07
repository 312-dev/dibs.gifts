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
 * Helper function to check if a user is a recipient on a wishlist.
 * Recipients are users receiving gifts who CANNOT see dib activity.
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
 * Helper function to check if a user can manage recipients for an event's single shared list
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

  // Group owner/admins can manage
  if (event.group) {
    const membership = await em.findOne(GroupMembership, {
      user: { id: userId },
      group: { id: event.group.id },
    });
    if (membership?.role === GroupRole.ADMIN) return true;
  }

  return false;
}

export const wishlistRecipientRouter = router({
  /**
   * Add a recipient to an event's shared wishlist.
   * Recipients are users receiving gifts who won't see dib activity.
   */
  addEventRecipient: protectedProcedure
    .input(
      z.object({
        eventId: z.string(),
        userId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const currentUser = await ctx.em.findOne(User, { id: ctx.session.user.id });
      if (!currentUser) throw new TRPCError({ code: 'UNAUTHORIZED' });

      // Check permissions
      const canManage = await canManageEventRecipients(ctx.em, input.eventId, currentUser.id);
      if (!canManage) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only event creators and group admins can manage recipients',
        });
      }

      // Get the event and its shared wishlist
      const event = await ctx.em.findOne(
        Event,
        { id: input.eventId },
        { populate: ['group'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });

      if (event.listMode !== EventListMode.SINGLE_SHARED_LIST) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Recipients can only be added to shared list events',
        });
      }

      // Find the shared wishlist for this event
      const wishlist = await ctx.em.findOne(Wishlist, {
        event: { id: event.id },
        type: WishlistType.EVENT,
      });
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND', message: 'Shared wishlist not found' });

      // Get the user to add
      const userToAdd = await ctx.em.findOne(User, { id: input.userId });
      if (!userToAdd) throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });

      // Verify user is a group member
      const membership = await ctx.em.findOne(GroupMembership, {
        user: { id: userToAdd.id },
        group: { id: event.group!.id },
      });
      if (!membership) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'User must be a group member',
        });
      }

      // Check if already a recipient
      const existingRecipient = await ctx.em.findOne(WishlistRecipient, {
        wishlist: { id: wishlist.id },
        user: { id: userToAdd.id },
      });
      if (existingRecipient) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'User is already a recipient',
        });
      }

      // Create the recipient
      const recipient = new WishlistRecipient(wishlist, userToAdd, currentUser);
      await ctx.em.persistAndFlush(recipient);

      // Notify the recipient
      if (userToAdd.id !== currentUser.id) {
        await NotificationService.notifyWishlistRecipientAdded(
          ctx.em,
          userToAdd.id,
          currentUser.displayName || 'Someone',
          event.name,
          wishlist.id,
          currentUser.id
        );
      }

      return {
        id: recipient.id,
        userId: userToAdd.id,
        displayName: userToAdd.displayName || userToAdd.email,
        avatarUrl: getAvatarUrl(userToAdd),
        addedAt: recipient.addedAt,
      };
    }),

  /**
   * Remove a recipient from an event's shared wishlist.
   */
  removeEventRecipient: protectedProcedure
    .input(
      z.object({
        eventId: z.string(),
        userId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const currentUser = await ctx.em.findOne(User, { id: ctx.session.user.id });
      if (!currentUser) throw new TRPCError({ code: 'UNAUTHORIZED' });

      // Check permissions
      const canManage = await canManageEventRecipients(ctx.em, input.eventId, currentUser.id);
      if (!canManage) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only event creators and group admins can manage recipients',
        });
      }

      // Get the event
      const event = await ctx.em.findOne(Event, { id: input.eventId });
      if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });

      // Find the shared wishlist
      const wishlist = await ctx.em.findOne(Wishlist, {
        event: { id: event.id },
        type: WishlistType.EVENT,
      });
      if (!wishlist) throw new TRPCError({ code: 'NOT_FOUND', message: 'Shared wishlist not found' });

      // Find and remove the recipient
      const recipient = await ctx.em.findOne(WishlistRecipient, {
        wishlist: { id: wishlist.id },
        user: { id: input.userId },
      });
      if (!recipient) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Recipient not found',
        });
      }

      await ctx.em.removeAndFlush(recipient);
      return { success: true };
    }),

  /**
   * List recipients for an event's shared wishlist.
   */
  listEventRecipients: protectedProcedure
    .input(z.object({ eventId: z.string() }))
    .query(async ({ ctx, input }) => {
      const event = await ctx.em.findOne(
        Event,
        { id: input.eventId },
        { populate: ['group'] }
      );
      if (!event) throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });

      // Verify current user is a group member
      const membership = await ctx.em.findOne(GroupMembership, {
        user: { id: ctx.session.user.id },
        group: { id: event.group!.id },
      });
      if (!membership) {
        throw new TRPCError({ code: 'FORBIDDEN', message: 'You are not a member of this group' });
      }

      // Find the shared wishlist
      const wishlist = await ctx.em.findOne(Wishlist, {
        event: { id: event.id },
        type: WishlistType.EVENT,
      });
      if (!wishlist) return [];

      // Get recipients
      const recipients = await ctx.em.find(
        WishlistRecipient,
        { wishlist: { id: wishlist.id } },
        { populate: ['user'] }
      );

      return recipients.map((recipient) => ({
        id: recipient.id,
        userId: recipient.user.id,
        displayName: recipient.user.displayName || recipient.user.email,
        avatarUrl: getAvatarUrl(recipient.user),
        addedAt: recipient.addedAt,
        isEventCreator: event.createdBy?.id === recipient.user.id,
      }));
    }),
});
