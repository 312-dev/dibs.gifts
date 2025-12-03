import webPush from 'web-push';
import { EntityManager } from '@mikro-orm/core';
import { PushSubscription } from '../../entities/push-subscription/PushSubscription.entity';
import { User } from '../../entities/user/User.entity';
import { NotificationType, NotificationPriority } from '../../entities/notification/Notification.entity';

// Configure web-push with VAPID keys
const vapidConfigured =
  process.env.VAPID_SUBJECT &&
  process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
  process.env.VAPID_PRIVATE_KEY;

if (vapidConfigured) {
  webPush.setVapidDetails(
    process.env.VAPID_SUBJECT!,
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!
  );
}

export interface PushPayload {
  title: string;
  message: string;
  actionUrl?: string;
  tag?: string;
  priority?: NotificationPriority;
  notificationId?: string;
}

// Default push preferences for each notification type (same as email defaults)
const DEFAULT_PUSH_PREFERENCES: Record<NotificationType, boolean> = {
  [NotificationType.GROUP_INVITE]: true,
  [NotificationType.NEW_MEMBER_JOINED]: false,
  [NotificationType.ITEM_CLAIMED]: false,
  [NotificationType.OFFLIST_IDEA_ADDED]: true,
  [NotificationType.ITEM_COMMENT]: false,
  [NotificationType.GROUP_DISBANDED]: true,
  [NotificationType.GROUP_DIB_FILLED]: false,
  [NotificationType.GROUP_DIB_JOINED]: true,
  [NotificationType.GROUP_DIB_LEFT]: true,
  [NotificationType.GROUP_DIB_PROMOTED]: true,
  [NotificationType.GROUP_DIB_PURCHASED]: true,
  [NotificationType.GROUP_DIB_CONTRIBUTION_CHANGED]: true,
  [NotificationType.GROUP_DIB_DEADLINE]: true,
  [NotificationType.GROUP_DIB_PARTICIPANT_PAID]: true,
  [NotificationType.ITEM_PRICE_CHANGED]: true,
  [NotificationType.EVENT_STARTING]: true,
  [NotificationType.MAGIC_LINK]: false, // Never send push for magic links
  [NotificationType.SUPER_ADMIN_ASSIGNED]: true,
  [NotificationType.DIB_REVEALED]: true,
  [NotificationType.WISHLIST_INVITE]: true,
  [NotificationType.WISHLIST_INVITE_ACCEPTED]: true,
  [NotificationType.WISHLIST_COLLABORATOR_ADDED]: true,
  [NotificationType.ITEM_EDITED]: true,
  [NotificationType.WISHLIST_REASSIGNED]: true,
  // Anonymous public wishlist activity - disabled by default to reduce noise
  [NotificationType.PUBLIC_WISHLIST_ITEM_DIBBED]: false,
  [NotificationType.PUBLIC_WISHLIST_FOLLOWED]: false,
};

export class PushService {
  /**
   * Check if a user has push notifications enabled for a specific type
   */
  static isPushEnabled(user: User, type: NotificationType): boolean {
    // Never send push for magic links
    if (type === NotificationType.MAGIC_LINK) return false;

    // Check if VAPID is configured
    if (!vapidConfigured) return false;

    const prefs = user.notificationPreferences;
    if (!prefs || !prefs.push) {
      // Use defaults if no preferences set
      return DEFAULT_PUSH_PREFERENCES[type] ?? false;
    }

    return prefs.push.includes(type);
  }

  /**
   * Get the default push preferences (same as email defaults)
   */
  static getDefaultPushPreferences(): NotificationType[] {
    return Object.entries(DEFAULT_PUSH_PREFERENCES)
      .filter(([, enabled]) => enabled)
      .map(([type]) => type as NotificationType);
  }

  /**
   * Send push notification to all active subscriptions for a user
   */
  static async sendToUser(
    em: EntityManager,
    userId: string,
    payload: PushPayload
  ): Promise<{ sent: number; failed: number; expired: number }> {
    if (!vapidConfigured) {
      return { sent: 0, failed: 0, expired: 0 };
    }

    const subscriptions = await em.find(PushSubscription, {
      user: { id: userId },
      isActive: true,
    });

    if (subscriptions.length === 0) {
      return { sent: 0, failed: 0, expired: 0 };
    }

    let sent = 0;
    let failed = 0;
    let expired = 0;

    const pushPromises = subscriptions.map(async (sub) => {
      try {
        await webPush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: {
              p256dh: sub.p256dh,
              auth: sub.auth,
            },
          },
          JSON.stringify(payload),
          {
            TTL: 86400, // 24 hours
            urgency: payload.priority === NotificationPriority.HIGH ? 'high' : 'normal',
          }
        );
        sub.lastUsedAt = new Date();
        sent++;
      } catch (error: unknown) {
        const webPushError = error as { statusCode?: number; message?: string };
        // Handle expired/invalid subscriptions (410 Gone or 404 Not Found)
        if (webPushError.statusCode === 410 || webPushError.statusCode === 404) {
          sub.isActive = false;
          expired++;
        } else {
          console.error(`Push failed for subscription ${sub.id}:`, webPushError.message);
          failed++;
        }
      }
    });

    await Promise.allSettled(pushPromises);
    await em.flush();

    return { sent, failed, expired };
  }

  /**
   * Send push to multiple users
   */
  static async sendToUsers(
    em: EntityManager,
    userIds: string[],
    payload: PushPayload
  ): Promise<{ totalSent: number; totalFailed: number; totalExpired: number }> {
    let totalSent = 0;
    let totalFailed = 0;
    let totalExpired = 0;

    for (const userId of userIds) {
      const result = await this.sendToUser(em, userId, payload);
      totalSent += result.sent;
      totalFailed += result.failed;
      totalExpired += result.expired;
    }

    return { totalSent, totalFailed, totalExpired };
  }
}
