import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { Notification } from '../../../entities/notification/Notification.entity';
import { User } from '../../../entities/user/User.entity';
import { TRPCError } from '@trpc/server';

export const notificationRouter = router({
  list: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const notifications = await ctx.em.find(
      Notification,
      { user },
      { orderBy: { createdAt: 'DESC' }, limit: 50 }
    );

    return notifications;
  }),

  markAsRead: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const notification = await ctx.em.findOne(Notification, { id: input.id });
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
    return { success: true };
  }),
});
