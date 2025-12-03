import { z } from 'zod';
import { router, protectedProcedure } from '../init';
import { PushSubscription } from '../../../entities/push-subscription/PushSubscription.entity';
import { User } from '../../../entities/user/User.entity';
import { TRPCError } from '@trpc/server';
import { PushService } from '../../services/push.service';

export const pushRouter = router({
  // Get VAPID public key for client-side subscription
  getVapidPublicKey: protectedProcedure.query(() => {
    return { publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || null };
  }),

  // Subscribe to push notifications
  subscribe: protectedProcedure
    .input(
      z.object({
        endpoint: z.string().url(),
        p256dh: z.string(),
        auth: z.string(),
        userAgent: z.string().optional(),
        deviceName: z.string().max(255).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      // Rate limit: max 10 active subscriptions per user
      const activeCount = await ctx.em.count(PushSubscription, {
        user,
        isActive: true,
      });

      if (activeCount >= 10) {
        // Find and deactivate the oldest subscription
        const oldest = await ctx.em.findOne(
          PushSubscription,
          { user, isActive: true },
          { orderBy: { lastUsedAt: 'ASC' } }
        );
        if (oldest) {
          oldest.isActive = false;
        }
      }

      // Check if subscription already exists
      let subscription = await ctx.em.findOne(PushSubscription, {
        user,
        endpoint: input.endpoint,
      });

      if (subscription) {
        // Update existing subscription
        subscription.p256dh = input.p256dh;
        subscription.auth = input.auth;
        subscription.userAgent = input.userAgent;
        subscription.deviceName = input.deviceName;
        subscription.isActive = true;
        subscription.lastUsedAt = new Date();
      } else {
        // Create new subscription
        subscription = new PushSubscription(user, input.endpoint, input.p256dh, input.auth);
        subscription.userAgent = input.userAgent;
        subscription.deviceName = input.deviceName;
        ctx.em.persist(subscription);
      }

      // Initialize push preferences to defaults if not set
      if (!user.notificationPreferences) {
        user.notificationPreferences = {
          email: [],
          push: PushService.getDefaultPushPreferences(),
        };
      } else if (!user.notificationPreferences.push || user.notificationPreferences.push.length === 0) {
        user.notificationPreferences = {
          ...user.notificationPreferences,
          push: PushService.getDefaultPushPreferences(),
        };
      }

      await ctx.em.flush();
      return { success: true, subscriptionId: subscription.id };
    }),

  // Unsubscribe from push notifications on current device
  unsubscribe: protectedProcedure
    .input(
      z.object({
        endpoint: z.string().url(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const subscription = await ctx.em.findOne(PushSubscription, {
        user,
        endpoint: input.endpoint,
      });

      if (subscription) {
        subscription.isActive = false;
        await ctx.em.flush();
      }

      return { success: true };
    }),

  // List user's push subscriptions (for device management)
  listSubscriptions: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const subscriptions = await ctx.em.find(
      PushSubscription,
      {
        user,
        isActive: true,
      },
      {
        orderBy: { lastUsedAt: 'DESC' },
      }
    );

    return subscriptions.map((sub) => ({
      id: sub.id,
      deviceName: sub.deviceName || parseDeviceName(sub.userAgent),
      userAgent: sub.userAgent,
      lastUsedAt: sub.lastUsedAt,
      createdAt: sub.createdAt,
    }));
  }),

  // Remove a specific subscription (device)
  removeSubscription: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

      const subscription = await ctx.em.findOne(PushSubscription, {
        id: input.id,
        user,
      });

      if (!subscription) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      await ctx.em.removeAndFlush(subscription);
      return { success: true };
    }),

  // Test push notification (for debugging)
  testPush: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) throw new TRPCError({ code: 'NOT_FOUND' });

    const result = await PushService.sendToUser(ctx.em, user.id, {
      title: 'Test Notification',
      message: 'Push notifications are working!',
      actionUrl: '/notifications',
      tag: 'test-notification',
    });

    return result;
  }),
});

// Helper to parse user agent into friendly device name
function parseDeviceName(userAgent?: string): string {
  if (!userAgent) return 'Unknown Device';

  // Browser detection
  let browser = 'Browser';
  if (userAgent.includes('Chrome') && !userAgent.includes('Edg')) {
    browser = 'Chrome';
  } else if (userAgent.includes('Firefox')) {
    browser = 'Firefox';
  } else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) {
    browser = 'Safari';
  } else if (userAgent.includes('Edg')) {
    browser = 'Edge';
  }

  // OS detection
  let os = '';
  if (userAgent.includes('Windows')) {
    os = 'Windows';
  } else if (userAgent.includes('Mac OS')) {
    os = 'Mac';
  } else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) {
    os = 'iOS';
  } else if (userAgent.includes('Android')) {
    os = 'Android';
  } else if (userAgent.includes('Linux')) {
    os = 'Linux';
  }

  return os ? `${browser} on ${os}` : browser;
}
