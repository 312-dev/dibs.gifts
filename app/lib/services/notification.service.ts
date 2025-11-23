import { EntityManager } from '@mikro-orm/core';
import { Notification, NotificationType, NotificationPriority } from '../../entities/notification/Notification.entity';
import { User } from '../../entities/user/User.entity';
import { sendNotificationEmail } from '../email/templates/notification-email';

// Default email preferences for each notification type
const DEFAULT_EMAIL_PREFERENCES: Record<NotificationType, boolean> = {
  [NotificationType.GROUP_INVITE]: true,
  [NotificationType.NEW_MEMBER_JOINED]: false,
  [NotificationType.ITEM_CLAIMED]: false,
  [NotificationType.OFFLIST_IDEA_ADDED]: true,
  [NotificationType.ITEM_COMMENT]: false,
  [NotificationType.GROUP_DISBANDED]: true,
  [NotificationType.GROUP_DIB_FILLED]: false,
  [NotificationType.GROUP_DIB_JOINED]: true, // Notify initiator when someone joins their group dib
  [NotificationType.EVENT_STARTING]: true,
  [NotificationType.MAGIC_LINK]: false, // Never send extra emails for magic links
  [NotificationType.SUPER_ADMIN_ASSIGNED]: true,
  [NotificationType.DIB_REVEALED]: true, // Notify dibbers when their identity is revealed
};

export interface NotificationMetadata {
  groupId?: string;
  groupName?: string;
  wishlistId?: string;
  wishlistName?: string;
  itemId?: string;
  itemName?: string;
  eventId?: string;
  eventName?: string;
  actorId?: string;
  actorName?: string;
  actionUrl?: string;
  [key: string]: unknown;
}

interface CreateNotificationParams {
  em: EntityManager;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  priority?: NotificationPriority;
  metadata?: NotificationMetadata;
  sendEmail?: boolean; // Override email sending
}

/**
 * Central notification service for creating and managing notifications
 */
export class NotificationService {
  /**
   * Check if a user has email notifications enabled for a specific type
   * GDPR: Email notifications require explicit consent (emailConsentTimestamp)
   */
  static isEmailEnabled(user: User, type: NotificationType): boolean {
    // Never send email for magic links (handled separately)
    if (type === NotificationType.MAGIC_LINK) return false;

    // GDPR: Only send emails if user has explicitly consented to email notifications
    // Users must opt-in during onboarding by checking the email consent checkbox
    if (!user.emailConsentTimestamp) {
      return false;
    }

    const prefs = user.notificationPreferences;
    if (!prefs || !prefs.email) {
      // Use defaults if no preferences set (but only if user consented)
      return DEFAULT_EMAIL_PREFERENCES[type] ?? false;
    }

    return prefs.email.includes(type);
  }

  /**
   * Create a notification and optionally send email
   */
  static async create(params: CreateNotificationParams): Promise<Notification> {
    const { em, userId, type, title, message, priority = NotificationPriority.MEDIUM, metadata, sendEmail } = params;

    const user = await em.findOne(User, { id: userId });
    if (!user) {
      throw new Error(`User not found: ${userId}`);
    }

    // Create the notification
    const notification = new Notification(user, type, title, message, priority);
    if (metadata) {
      notification.metadata = metadata;
    }

    await em.persistAndFlush(notification);

    // Send email if enabled
    const shouldSendEmail = sendEmail ?? this.isEmailEnabled(user, type);
    if (shouldSendEmail) {
      try {
        const result = await sendNotificationEmail({
          to: user.email,
          userName: user.displayName,
          type,
          title,
          message,
          actionUrl: metadata?.actionUrl,
          metadata,
        });

        if (result.success) {
          notification.emailSent = true;
          await em.flush();
        }
      } catch (error) {
        console.error('Failed to send notification email:', error);
        // Don't fail the notification creation if email fails
      }
    }

    return notification;
  }

  /**
   * Create notifications for multiple users
   */
  static async createBulk(
    em: EntityManager,
    userIds: string[],
    type: NotificationType,
    title: string,
    message: string,
    priority: NotificationPriority = NotificationPriority.MEDIUM,
    metadata?: NotificationMetadata
  ): Promise<Notification[]> {
    const notifications: Notification[] = [];

    for (const userId of userIds) {
      try {
        const notification = await this.create({
          em,
          userId,
          type,
          title,
          message,
          priority,
          metadata,
        });
        notifications.push(notification);
      } catch (error) {
        console.error(`Failed to create notification for user ${userId}:`, error);
      }
    }

    return notifications;
  }

  // ============================================
  // Convenience methods for specific notification types
  // ============================================

  /**
   * Notify when someone is invited to a group
   */
  static async notifyGroupInvite(
    em: EntityManager,
    invitedUserId: string,
    groupName: string,
    inviterName: string,
    groupId: string,
    inviterId?: string
  ): Promise<Notification> {
    return this.create({
      em,
      userId: invitedUserId,
      type: NotificationType.GROUP_INVITE,
      title: 'Group Invitation',
      message: `${inviterName} invited you to join "${groupName}"`,
      priority: NotificationPriority.HIGH,
      metadata: {
        groupId,
        groupName,
        actorId: inviterId,
        actorName: inviterName,
        // Link to groups page where user can accept/decline the invite
        actionUrl: `/groups`,
      },
    });
  }

  /**
   * Notify group admins when a new member joins
   */
  static async notifyNewMemberJoined(
    em: EntityManager,
    adminUserIds: string[],
    newMemberName: string,
    groupName: string,
    groupId: string,
    newMemberId?: string
  ): Promise<Notification[]> {
    return this.createBulk(
      em,
      adminUserIds,
      NotificationType.NEW_MEMBER_JOINED,
      'New Member Joined',
      `${newMemberName} joined "${groupName}"`,
      NotificationPriority.LOW,
      {
        groupId,
        groupName,
        actorId: newMemberId,
        actorName: newMemberName,
        actionUrl: `/groups/${groupId}`,
      }
    );
  }

  /**
   * Notify when someone dibs an item
   */
  static async notifyItemClaimed(
    em: EntityManager,
    recipientUserIds: string[],
    claimerName: string,
    itemName: string,
    wishlistOwnerName: string,
    groupId: string,
    itemId: string,
    claimerId?: string
  ): Promise<Notification[]> {
    return this.createBulk(
      em,
      recipientUserIds,
      NotificationType.ITEM_CLAIMED,
      'Item Claimed',
      `${claimerName} dibs on "${itemName}" from ${wishlistOwnerName}'s wishlist`,
      NotificationPriority.MEDIUM,
      {
        groupId,
        itemId,
        itemName,
        actorId: claimerId,
        actorName: claimerName,
      }
    );
  }

  /**
   * Notify wishlist owner when someone adds an offlist idea
   */
  static async notifyOfflistIdeaAdded(
    em: EntityManager,
    wishlistOwnerId: string,
    adderName: string,
    itemName: string,
    wishlistId: string,
    wishlistName: string,
    groupId?: string,
    adderId?: string
  ): Promise<Notification> {
    return this.create({
      em,
      userId: wishlistOwnerId,
      type: NotificationType.OFFLIST_IDEA_ADDED,
      title: 'New Gift Idea',
      message: `${adderName} suggested "${itemName}" for your ${wishlistName}`,
      priority: NotificationPriority.MEDIUM,
      metadata: {
        groupId,
        wishlistId,
        wishlistName,
        itemName,
        actorId: adderId,
        actorName: adderName,
        actionUrl: `/wishlists/${wishlistId}`,
      },
    });
  }

  /**
   * Notify when someone comments on an item
   */
  static async notifyItemComment(
    em: EntityManager,
    recipientUserIds: string[],
    commenterName: string,
    itemName: string,
    comment: string,
    itemId: string,
    groupId?: string,
    commenterId?: string
  ): Promise<Notification[]> {
    const truncatedComment = comment.length > 50 ? comment.slice(0, 50) + '...' : comment;
    return this.createBulk(
      em,
      recipientUserIds,
      NotificationType.ITEM_COMMENT,
      'New Comment',
      `${commenterName} commented on "${itemName}": "${truncatedComment}"`,
      NotificationPriority.LOW,
      {
        groupId,
        itemId,
        itemName,
        actorId: commenterId,
        actorName: commenterName,
      }
    );
  }

  /**
   * Notify all members when a group is disbanded
   */
  static async notifyGroupDisbanded(
    em: EntityManager,
    memberUserIds: string[],
    groupName: string,
    adminName: string,
    adminId?: string
  ): Promise<Notification[]> {
    return this.createBulk(
      em,
      memberUserIds,
      NotificationType.GROUP_DISBANDED,
      'Group Disbanded',
      `"${groupName}" has been disbanded by ${adminName}`,
      NotificationPriority.HIGH,
      {
        groupName,
        actorId: adminId,
        actorName: adminName,
      }
    );
  }

  /**
   * Notify when a group dib reaches its participant goal
   */
  static async notifyGroupDibFilled(
    em: EntityManager,
    participantUserIds: string[],
    itemName: string,
    recipientName: string,
    groupId: string
  ): Promise<Notification[]> {
    return this.createBulk(
      em,
      participantUserIds,
      NotificationType.GROUP_DIB_FILLED,
      'Group Dib Complete',
      `The group gift "${itemName}" for ${recipientName} is fully funded!`,
      NotificationPriority.MEDIUM,
      {
        groupId,
        itemName,
      }
    );
  }

  /**
   * Notify users about an upcoming event
   */
  static async notifyEventStarting(
    em: EntityManager,
    memberUserIds: string[],
    eventName: string,
    eventDate: string,
    groupName: string,
    eventId: string
  ): Promise<Notification[]> {
    return this.createBulk(
      em,
      memberUserIds,
      NotificationType.EVENT_STARTING,
      'Event Reminder',
      `"${eventName}" in ${groupName} is coming up on ${eventDate}`,
      NotificationPriority.MEDIUM,
      {
        eventId,
        eventName,
        groupName,
        actionUrl: `/events/${eventId}`,
      }
    );
  }

  /**
   * Notify user when they become a super admin
   */
  static async notifySuperAdminAssigned(
    em: EntityManager,
    userId: string,
    groupName: string,
    groupId: string,
    assignerName: string,
    assignerId?: string
  ): Promise<Notification> {
    return this.create({
      em,
      userId,
      type: NotificationType.SUPER_ADMIN_ASSIGNED,
      title: 'Admin Role Assigned',
      message: `${assignerName} made you an admin of "${groupName}"`,
      priority: NotificationPriority.HIGH,
      metadata: {
        groupId,
        groupName,
        actorId: assignerId,
        actorName: assignerName,
        actionUrl: `/groups/${groupId}/settings`,
      },
    });
  }

  /**
   * Notify dibbers when the wishlist owner reveals their identity while editing an item
   */
  static async notifyDibRevealed(
    em: EntityManager,
    dibberUserIds: string[],
    ownerName: string,
    itemName: string,
    wishlistId: string,
    ownerId?: string
  ): Promise<Notification[]> {
    return this.createBulk(
      em,
      dibberUserIds,
      NotificationType.DIB_REVEALED,
      'Dib Identity Viewed',
      `${ownerName} saw that you dibbed "${itemName}"`,
      NotificationPriority.MEDIUM,
      {
        wishlistId,
        itemName,
        actorId: ownerId,
        actorName: ownerName,
        actionUrl: `/wishlists/${wishlistId}`,
      }
    );
  }

  /**
   * Notify the group dib initiator when someone joins their group dib
   */
  static async notifyGroupDibJoined(
    em: EntityManager,
    initiatorUserIds: string[],
    joinerName: string,
    itemName: string,
    wishlistId: string,
    joinerId?: string
  ): Promise<Notification[]> {
    return this.createBulk(
      em,
      initiatorUserIds,
      NotificationType.GROUP_DIB_JOINED,
      'Someone Joined Your Group Dib',
      `${joinerName} joined your group dib on "${itemName}"`,
      NotificationPriority.MEDIUM,
      {
        wishlistId,
        itemName,
        actorId: joinerId,
        actorName: joinerName,
        actionUrl: `/wishlists/${wishlistId}`,
      }
    );
  }
}
