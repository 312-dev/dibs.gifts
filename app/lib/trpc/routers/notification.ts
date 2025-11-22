import { z } from 'zod';
import { raw } from '@mikro-orm/core';
import { router, protectedProcedure } from '../init';
import { Notification, NotificationType } from '../../../entities/notification/Notification.entity';
import { User } from '../../../entities/user/User.entity';
import { TRPCError } from '@trpc/server';

export const notificationRouter = router({
  list: protectedProcedure
    .input(
      z.object({
        type: z.nativeEnum(NotificationType).optional(),
        unreadOnly: z.boolean().optional(),
        limit: z.number().min(1).max(100).optional(),
        offset: z.number().min(0).optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const filters: Record<string, unknown> = { user };
      if (input?.type) filters.type = input.type;
      if (input?.unreadOnly) filters.isRead = false;

      const notifications = await ctx.em.find(Notification, filters, {
        orderBy: { createdAt: 'DESC' },
        limit: input?.limit ?? 50,
        offset: input?.offset ?? 0,
      });

      return notifications;
    }),

  getUnreadCount: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const count = await ctx.em.count(Notification, { user, isRead: false });
    return { count };
  }),

  getRecentActivity: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    // Get counts by type for the "You've got" section
    const notifications = await ctx.em.find(
      Notification,
      { user, isRead: false },
      { orderBy: { createdAt: 'DESC' } }
    );

    // Group by type and count
    const groupInvites = notifications.filter((n) => n.type === NotificationType.GROUP_INVITE);
    const wishlistItems = notifications.filter(
      (n) => n.type === NotificationType.OFFLIST_IDEA_ADDED
    );
    const dibsClaimed = notifications.filter((n) => n.type === NotificationType.ITEM_CLAIMED);
    const newMembers = notifications.filter((n) => n.type === NotificationType.NEW_MEMBER_JOINED);

    return {
      totalUnread: notifications.length,
      groupInvites: {
        count: groupInvites.length,
        items: groupInvites.slice(0, 5),
      },
      wishlistItems: {
        count: wishlistItems.length,
        items: wishlistItems.slice(0, 5),
      },
      dibsClaimed: {
        count: dibsClaimed.length,
        items: dibsClaimed.slice(0, 5),
      },
      newMembers: {
        count: newMembers.length,
        items: newMembers.slice(0, 5),
      },
      recentActivity: notifications.slice(0, 10),
    };
  }),

  markAsRead: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const notification = await ctx.em.findOne(Notification, { id: input.id, user });
      if (!notification) throw new TRPCError({ code: 'NOT_FOUND' });

      notification.isRead = true;
      notification.readAt = new Date();

      await ctx.em.persistAndFlush(notification);
      return notification;
    }),

  markAllAsRead: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const notifications = await ctx.em.find(Notification, { user, isRead: false });

    for (const notification of notifications) {
      notification.isRead = true;
      notification.readAt = new Date();
    }

    await ctx.em.flush();
    return { success: true, count: notifications.length };
  }),

  delete: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const notification = await ctx.em.findOne(Notification, { id: input.id, user });
      if (!notification) throw new TRPCError({ code: 'NOT_FOUND' });

      await ctx.em.removeAndFlush(notification);
      return { success: true };
    }),

  clearAll: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const notifications = await ctx.em.find(Notification, { user });
    const count = notifications.length;

    for (const notification of notifications) {
      ctx.em.remove(notification);
    }

    await ctx.em.flush();
    return { success: true, count };
  }),

  /**
   * Get user's own activity - notifications where they are the actor
   * This shows what actions the current user has performed that others were notified about
   */
  getMyActivity: protectedProcedure
    .input(
      z.object({
        limit: z.number().min(1).max(100).optional(),
        offset: z.number().min(0).optional(),
      }).optional()
    )
    .query(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Query notifications where this user is the actor (stored in metadata.actorId)
      // We need to use raw SQL since MikroORM doesn't support JSONB field queries directly
      const qb = ctx.em.createQueryBuilder(Notification);
      const notifications = await qb
        .select('*')
        .where({ [raw(`metadata->>'actorId'`)]: user.id })
        .orderBy({ createdAt: 'DESC' })
        .limit(input?.limit ?? 50)
        .offset(input?.offset ?? 0)
        .getResult();

      // Also get total count for pagination
      const countQb = ctx.em.createQueryBuilder(Notification);
      const countResult = await countQb
        .count()
        .where({ [raw(`metadata->>'actorId'`)]: user.id })
        .execute('get');

      const total = Number(countResult?.count ?? 0);

      return {
        items: notifications,
        total,
        hasMore: (input?.offset ?? 0) + notifications.length < total,
      };
    }),
});
