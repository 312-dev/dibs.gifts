import { EntityManager } from '@mikro-orm/core';
import { Notification, NotificationType, NotificationPriority } from '../../entities/notification/Notification.entity';
import { SentNotification } from '../../entities/notification/SentNotification.entity';
import { User } from '../../entities/user/User.entity';
import { sendNotificationEmail } from '../email/templates/notification-email';
import { getPossessive } from '../utils/wishlist-name';
import { PushService } from './push.service';
import { sanitizeErrorForLog, devLog } from '../utils/error-sanitizer';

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
  [NotificationType.GROUP_DIB_LEFT]: true, // Notify initiator when someone leaves their group dib
  [NotificationType.GROUP_DIB_PROMOTED]: true, // Notify new initiator when promoted
  [NotificationType.GROUP_DIB_PURCHASED]: true, // Notify participants when item is purchased
  [NotificationType.GROUP_DIB_CONTRIBUTION_CHANGED]: true, // Notify initiator when contribution changes
  [NotificationType.GROUP_DIB_DEADLINE]: true, // Notify initiator when deadline reached
  [NotificationType.GROUP_DIB_PARTICIPANT_PAID]: true, // Notify initiator when participant marks themselves as paid
  [NotificationType.ITEM_PRICE_CHANGED]: true, // Notify initiator when item price changes
  [NotificationType.EVENT_STARTING]: true,
  [NotificationType.MAGIC_LINK]: false, // Never send extra emails for magic links
  [NotificationType.SUPER_ADMIN_ASSIGNED]: true,
  [NotificationType.DIB_REVEALED]: true, // Notify dibbers when their identity is revealed
  [NotificationType.WISHLIST_INVITE]: true, // Notify when invited to collaborate on a wishlist
  [NotificationType.WISHLIST_INVITE_ACCEPTED]: true, // Notify owner when invite is accepted
  [NotificationType.WISHLIST_COLLABORATOR_ADDED]: true, // Notify when added as a collaborator (for events)
  [NotificationType.ITEM_EDITED]: true, // Notify dibbers when an item they dibbed is edited
  [NotificationType.WISHLIST_REASSIGNED]: true, // Notify user when an orphaned wishlist is assigned to them
  // Anonymous public wishlist activity - disabled by default to avoid spam
  [NotificationType.PUBLIC_WISHLIST_ITEM_DIBBED]: false,
  [NotificationType.PUBLIC_WISHLIST_FOLLOWED]: false,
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
      throw new Error('User not found');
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
        console.error('Failed to send notification email:', sanitizeErrorForLog(error));
        // Don't fail the notification creation if email fails
      }
    }

    // Send push notification if enabled
    const shouldSendPush = PushService.isPushEnabled(user, type);
    if (shouldSendPush) {
      try {
        const pushResult = await PushService.sendToUser(em, userId, {
          title,
          message,
          actionUrl: metadata?.actionUrl,
          tag: `${type}-${notification.id}`,
          priority,
          notificationId: notification.id,
        });

        if (pushResult.sent > 0) {
          notification.pushSent = true;
          await em.flush();
        }

        if (pushResult.expired > 0) {
          devLog(`Cleaned up ${pushResult.expired} expired push subscriptions`);
        }
      } catch (error) {
        console.error('Failed to send push notification:', sanitizeErrorForLog(error));
        // Don't fail the notification creation if push fails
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
        console.error(`Failed to create notification:`, sanitizeErrorForLog(error));
      }
    }

    return notifications;
  }

  /**
   * Create an audit log entry for a notification action.
   * This creates ONE record per action (regardless of recipient count).
   * The audit log is immutable - users cannot delete these entries.
   */
  static async createAuditLog(
    em: EntityManager,
    actorId: string,
    type: NotificationType,
    title: string,
    message: string,
    recipientCount: number,
    priority: NotificationPriority = NotificationPriority.MEDIUM,
    metadata?: NotificationMetadata
  ): Promise<SentNotification | null> {
    // Skip audit log for magic link notifications (login events)
    if (type === NotificationType.MAGIC_LINK) {
      return null;
    }

    try {
      const actor = await em.findOne(User, { id: actorId });
      if (!actor) {
        console.error('Actor not found for audit log');
        return null;
      }

      const sentNotification = new SentNotification(
        actor,
        type,
        title,
        message,
        recipientCount,
        priority
      );

      if (metadata) {
        sentNotification.metadata = metadata;
      }

      await em.persistAndFlush(sentNotification);
      return sentNotification;
    } catch (error) {
      console.error('Failed to create audit log entry:', sanitizeErrorForLog(error));
      return null;
    }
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
    const title = 'Group Invitation';
    const message = `${inviterName} invited you to join "${groupName}"`;
    const metadata = {
      groupId,
      groupName,
      actorId: inviterId,
      actorName: inviterName,
      actionUrl: `/groups`,
    };

    const notification = await this.create({
      em,
      userId: invitedUserId,
      type: NotificationType.GROUP_INVITE,
      title,
      message,
      priority: NotificationPriority.HIGH,
      metadata,
    });

    // Create audit log entry
    if (inviterId) {
      await this.createAuditLog(
        em,
        inviterId,
        NotificationType.GROUP_INVITE,
        title,
        message,
        1,
        NotificationPriority.HIGH,
        metadata
      );
    }

    return notification;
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
    const title = 'New Member Joined';
    const message = `${newMemberName} joined "${groupName}"`;
    const metadata = {
      groupId,
      groupName,
      actorId: newMemberId,
      actorName: newMemberName,
      actionUrl: `/groups/${groupId}`,
    };

    const notifications = await this.createBulk(
      em,
      adminUserIds,
      NotificationType.NEW_MEMBER_JOINED,
      title,
      message,
      NotificationPriority.LOW,
      metadata
    );

    // Create audit log entry
    if (newMemberId) {
      await this.createAuditLog(
        em,
        newMemberId,
        NotificationType.NEW_MEMBER_JOINED,
        title,
        message,
        notifications.length,
        NotificationPriority.LOW,
        metadata
      );
    }

    return notifications;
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
    claimerId?: string,
    wishlistId?: string,
    isGroupDibInitiator?: boolean
  ): Promise<Notification[]> {
    const title = isGroupDibInitiator ? 'Group Dib Started' : 'Item Dibbed';
    const message = isGroupDibInitiator
      ? `${claimerName} is looking for help with "${itemName}" from ${getPossessive(wishlistOwnerName)} wishlist`
      : `${claimerName} dibbed "${itemName}" from ${getPossessive(wishlistOwnerName)} wishlist`;
    const metadata = {
      groupId,
      itemId,
      itemName,
      actorId: claimerId,
      actorName: claimerName,
      wishlistId,
      wishlistOwnerName,
      isGroupDibInitiator,
      actionUrl: wishlistId ? `/wishlists/${wishlistId}#item-${itemId}` : undefined,
    };

    const notifications = await this.createBulk(
      em,
      recipientUserIds,
      NotificationType.ITEM_CLAIMED,
      title,
      message,
      NotificationPriority.MEDIUM,
      metadata
    );

    // Create audit log entry
    if (claimerId) {
      await this.createAuditLog(
        em,
        claimerId,
        NotificationType.ITEM_CLAIMED,
        title,
        message,
        notifications.length,
        NotificationPriority.MEDIUM,
        metadata
      );
    }

    return notifications;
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
    itemId: string,
    groupId?: string,
    adderId?: string
  ): Promise<Notification> {
    const title = 'New Offlist Idea';
    const message = `${adderName} suggested "${itemName}" for your "${wishlistName}" wishlist`;
    const metadata = {
      groupId,
      wishlistId,
      wishlistName,
      itemName,
      itemId,
      actorId: adderId,
      actorName: adderName,
      actionUrl: `/wishlists/${wishlistId}#idea-${itemId}`,
    };

    const notification = await this.create({
      em,
      userId: wishlistOwnerId,
      type: NotificationType.OFFLIST_IDEA_ADDED,
      title,
      message,
      priority: NotificationPriority.MEDIUM,
      metadata,
    });

    // Create audit log entry
    if (adderId) {
      await this.createAuditLog(
        em,
        adderId,
        NotificationType.OFFLIST_IDEA_ADDED,
        title,
        message,
        1,
        NotificationPriority.MEDIUM,
        metadata
      );
    }

    return notification;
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
    commenterId?: string,
    wishlistId?: string,
    wishlistOwnerName?: string,
    commentId?: string
  ): Promise<Notification[]> {
    const truncatedComment = comment.length > 50 ? comment.slice(0, 50) + '...' : comment;
    const title = 'New Comment';
    const message = `${commenterName} commented on "${itemName}": "${truncatedComment}"`;
    // Build actionUrl with comment expansion and optional highlight
    const actionUrl = wishlistId
      ? `/wishlists/${wishlistId}?expandComments=${itemId}${commentId ? `&highlightComment=${commentId}` : ''}`
      : undefined;
    const metadata = {
      groupId,
      itemId,
      itemName,
      actorId: commenterId,
      actorName: commenterName,
      wishlistId,
      wishlistOwnerName,
      commentId,
      actionUrl,
    };

    const notifications = await this.createBulk(
      em,
      recipientUserIds,
      NotificationType.ITEM_COMMENT,
      title,
      message,
      NotificationPriority.LOW,
      metadata
    );

    // Create audit log entry
    if (commenterId) {
      await this.createAuditLog(
        em,
        commenterId,
        NotificationType.ITEM_COMMENT,
        title,
        message,
        notifications.length,
        NotificationPriority.LOW,
        metadata
      );
    }

    return notifications;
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
    const title = 'Group Disbanded';
    const message = `"${groupName}" has been disbanded by ${adminName}`;
    const metadata = {
      groupName,
      actorId: adminId,
      actorName: adminName,
    };

    const notifications = await this.createBulk(
      em,
      memberUserIds,
      NotificationType.GROUP_DISBANDED,
      title,
      message,
      NotificationPriority.HIGH,
      metadata
    );

    // Create audit log entry
    if (adminId) {
      await this.createAuditLog(
        em,
        adminId,
        NotificationType.GROUP_DISBANDED,
        title,
        message,
        notifications.length,
        NotificationPriority.HIGH,
        metadata
      );
    }

    return notifications;
  }

  /**
   * Notify when a group dib reaches its participant goal
   * Note: This is a system-triggered event, no actor to log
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
   * Note: This is a system-triggered event (cron job), no actor to log
   * @param reminderType - '7day' for 1 week reminder, '1day' for tomorrow reminder
   */
  static async notifyEventStarting(
    em: EntityManager,
    memberUserIds: string[],
    eventName: string,
    eventDate: string,
    groupName: string,
    eventId: string,
    reminderType: '7day' | '1day' = '7day'
  ): Promise<Notification[]> {
    const title = reminderType === '1day' ? 'Event Tomorrow!' : 'Event Reminder';
    const message = reminderType === '1day'
      ? `"${eventName}" in ${groupName} is tomorrow!`
      : `"${eventName}" in ${groupName} is coming up in 1 week (${eventDate})`;

    return this.createBulk(
      em,
      memberUserIds,
      NotificationType.EVENT_STARTING,
      title,
      message,
      NotificationPriority.MEDIUM,
      {
        eventId,
        eventName,
        groupName,
        actionUrl: `/events/${eventId}`,
        reminderType,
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
    const title = 'Admin Role Assigned';
    const message = `${assignerName} made you an admin of "${groupName}"`;
    const metadata = {
      groupId,
      groupName,
      actorId: assignerId,
      actorName: assignerName,
      actionUrl: `/groups/${groupId}/settings`,
    };

    const notification = await this.create({
      em,
      userId,
      type: NotificationType.SUPER_ADMIN_ASSIGNED,
      title,
      message,
      priority: NotificationPriority.HIGH,
      metadata,
    });

    // Create audit log entry
    if (assignerId) {
      await this.createAuditLog(
        em,
        assignerId,
        NotificationType.SUPER_ADMIN_ASSIGNED,
        title,
        message,
        1,
        NotificationPriority.HIGH,
        metadata
      );
    }

    return notification;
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
    itemId: string,
    ownerId?: string
  ): Promise<Notification[]> {
    const title = 'Dib Identity Viewed';
    const message = `${ownerName} saw that you dibbed "${itemName}"`;
    const metadata = {
      wishlistId,
      itemId,
      itemName,
      actorId: ownerId,
      actorName: ownerName,
      actionUrl: `/wishlists/${wishlistId}#item-${itemId}`,
    };

    const notifications = await this.createBulk(
      em,
      dibberUserIds,
      NotificationType.DIB_REVEALED,
      title,
      message,
      NotificationPriority.MEDIUM,
      metadata
    );

    // Create audit log entry
    if (ownerId) {
      await this.createAuditLog(
        em,
        ownerId,
        NotificationType.DIB_REVEALED,
        title,
        message,
        notifications.length,
        NotificationPriority.MEDIUM,
        metadata
      );
    }

    return notifications;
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
    itemId?: string,
    giftIdeaId?: string,
    joinerId?: string
  ): Promise<Notification[]> {
    const title = 'Someone Joined Your Group Dib';
    const message = `${joinerName} joined your group dib on "${itemName}"`;
    const anchorId = itemId ? `item-${itemId}` : giftIdeaId ? `idea-${giftIdeaId}` : '';
    const metadata = {
      wishlistId,
      itemId,
      giftIdeaId,
      itemName,
      actorId: joinerId,
      actorName: joinerName,
      actionUrl: `/wishlists/${wishlistId}${anchorId ? `#${anchorId}` : ''}`,
    };

    const notifications = await this.createBulk(
      em,
      initiatorUserIds,
      NotificationType.GROUP_DIB_JOINED,
      title,
      message,
      NotificationPriority.MEDIUM,
      metadata
    );

    // Create audit log entry
    if (joinerId) {
      await this.createAuditLog(
        em,
        joinerId,
        NotificationType.GROUP_DIB_JOINED,
        title,
        message,
        notifications.length,
        NotificationPriority.MEDIUM,
        metadata
      );
    }

    return notifications;
  }

  /**
   * Notify the group dib initiator when someone leaves their group dib
   */
  static async notifyGroupDibLeft(
    em: EntityManager,
    initiatorUserIds: string[],
    leaverName: string,
    itemName: string,
    wishlistId: string,
    itemId?: string,
    giftIdeaId?: string,
    leaverId?: string
  ): Promise<Notification[]> {
    const title = 'Someone Left Your Group Dib';
    const message = `${leaverName} left your group dib on "${itemName}"`;
    const anchorId = itemId ? `item-${itemId}` : giftIdeaId ? `idea-${giftIdeaId}` : '';
    const metadata = {
      wishlistId,
      itemId,
      giftIdeaId,
      itemName,
      actorId: leaverId,
      actorName: leaverName,
      actionUrl: `/wishlists/${wishlistId}${anchorId ? `#${anchorId}` : ''}`,
    };

    const notifications = await this.createBulk(
      em,
      initiatorUserIds,
      NotificationType.GROUP_DIB_LEFT,
      title,
      message,
      NotificationPriority.MEDIUM,
      metadata
    );

    // Create audit log entry
    if (leaverId) {
      await this.createAuditLog(
        em,
        leaverId,
        NotificationType.GROUP_DIB_LEFT,
        title,
        message,
        notifications.length,
        NotificationPriority.MEDIUM,
        metadata
      );
    }

    return notifications;
  }

  /**
   * Notify a participant when they are promoted to group dib initiator
   * Note: This is a system-triggered promotion (no specific actor)
   */
  static async notifyGroupDibPromoted(
    em: EntityManager,
    promotedUserIds: string[],
    itemName: string,
    wishlistId: string,
    itemId: string
  ): Promise<Notification[]> {
    return this.createBulk(
      em,
      promotedUserIds,
      NotificationType.GROUP_DIB_PROMOTED,
      'You Are Now the Group Dib Initiator',
      `You are now managing the group dib on "${itemName}"`,
      NotificationPriority.HIGH,
      {
        wishlistId,
        itemId,
        itemName,
        actionUrl: `/wishlists/${wishlistId}#item-${itemId}`,
      }
    );
  }

  /**
   * Notify participants when a group dib item is purchased
   */
  static async notifyGroupDibPurchased(
    em: EntityManager,
    participantUserIds: string[],
    initiatorName: string,
    itemName: string,
    wishlistId: string,
    initiatorId?: string
  ): Promise<Notification[]> {
    const title = 'Group Dib Item Purchased';
    const message = `${initiatorName} purchased "${itemName}" - check your dibs list to settle up`;
    const metadata = {
      wishlistId,
      itemName,
      actorId: initiatorId,
      actorName: initiatorName,
      actionUrl: `/wishlists`,
    };

    const notifications = await this.createBulk(
      em,
      participantUserIds,
      NotificationType.GROUP_DIB_PURCHASED,
      title,
      message,
      NotificationPriority.HIGH,
      metadata
    );

    // Create audit log entry
    if (initiatorId) {
      await this.createAuditLog(
        em,
        initiatorId,
        NotificationType.GROUP_DIB_PURCHASED,
        title,
        message,
        notifications.length,
        NotificationPriority.HIGH,
        metadata
      );
    }

    return notifications;
  }

  /**
   * Notify initiator when someone changes their contribution amount
   */
  static async notifyContributionChanged(
    em: EntityManager,
    initiatorUserIds: string[],
    changerName: string,
    itemName: string,
    previousAmount: number,
    newAmount: number,
    wishlistId: string,
    itemId: string,
    changerId?: string
  ): Promise<Notification[]> {
    const direction = newAmount > previousAmount ? 'increased' : 'decreased';
    const title = 'Contribution Amount Changed';
    const message = `${changerName} ${direction} their contribution on "${itemName}" from $${previousAmount.toFixed(2)} to $${newAmount.toFixed(2)}`;
    const metadata = {
      wishlistId,
      itemId,
      itemName,
      actorId: changerId,
      actorName: changerName,
      previousAmount,
      newAmount,
      actionUrl: `/wishlists/${wishlistId}#item-${itemId}`,
    };

    const notifications = await this.createBulk(
      em,
      initiatorUserIds,
      NotificationType.GROUP_DIB_CONTRIBUTION_CHANGED,
      title,
      message,
      NotificationPriority.MEDIUM,
      metadata
    );

    // Create audit log entry
    if (changerId) {
      await this.createAuditLog(
        em,
        changerId,
        NotificationType.GROUP_DIB_CONTRIBUTION_CHANGED,
        title,
        message,
        notifications.length,
        NotificationPriority.MEDIUM,
        metadata
      );
    }

    return notifications;
  }

  /**
   * Notify initiator when a group dib deadline is reached
   * Note: This is a system-triggered event (cron job), no actor to log
   */
  static async notifyGroupDibDeadline(
    em: EntityManager,
    initiatorUserId: string,
    itemName: string,
    wishlistId: string,
    itemId: string,
    currentParticipants: number
  ): Promise<Notification> {
    return this.create({
      em,
      userId: initiatorUserId,
      type: NotificationType.GROUP_DIB_DEADLINE,
      title: 'Group Dib Deadline Reached',
      message: `Your group dib on "${itemName}" has reached its deadline with ${currentParticipants} participants`,
      priority: NotificationPriority.HIGH,
      metadata: {
        wishlistId,
        itemId,
        itemName,
        currentParticipants,
        actionUrl: `/wishlists/${wishlistId}#item-${itemId}`,
      },
    });
  }

  /**
   * Notify initiator when a participant marks themselves as paid
   */
  static async notifyParticipantPaid(
    em: EntityManager,
    initiatorUserIds: string[],
    participantName: string,
    itemName: string,
    contributionAmount: number,
    wishlistId: string,
    itemId: string,
    participantId?: string
  ): Promise<Notification[]> {
    const title = 'Participant Marked Payment Complete';
    const message = `${participantName} marked their contribution of $${contributionAmount.toFixed(2)} as paid for "${itemName}"`;
    const metadata = {
      wishlistId,
      itemId,
      itemName,
      actorId: participantId,
      actorName: participantName,
      contributionAmount,
      actionUrl: `/wishlists/${wishlistId}#item-${itemId}`,
    };

    const notifications = await this.createBulk(
      em,
      initiatorUserIds,
      NotificationType.GROUP_DIB_PARTICIPANT_PAID,
      title,
      message,
      NotificationPriority.MEDIUM,
      metadata
    );

    // Create audit log entry
    if (participantId) {
      await this.createAuditLog(
        em,
        participantId,
        NotificationType.GROUP_DIB_PARTICIPANT_PAID,
        title,
        message,
        notifications.length,
        NotificationPriority.MEDIUM,
        metadata
      );
    }

    return notifications;
  }

  /**
   * Notify initiator when an item's price changes
   * Note: This is a system-triggered event (price monitoring), no actor to log
   */
  static async notifyItemPriceChanged(
    em: EntityManager,
    initiatorUserId: string,
    itemName: string,
    previousPrice: number,
    newPrice: number,
    wishlistId: string,
    itemId: string
  ): Promise<Notification> {
    const direction = newPrice > previousPrice ? 'increased' : 'decreased';
    return this.create({
      em,
      userId: initiatorUserId,
      type: NotificationType.ITEM_PRICE_CHANGED,
      title: 'Group Dib Item Price Changed',
      message: `The price of "${itemName}" ${direction} from $${previousPrice.toFixed(2)} to $${newPrice.toFixed(2)}. Your contribution has been adjusted.`,
      priority: NotificationPriority.HIGH,
      metadata: {
        wishlistId,
        itemId,
        itemName,
        previousPrice,
        newPrice,
        actionUrl: `/wishlists/${wishlistId}#item-${itemId}`,
      },
    });
  }

  /**
   * Notify dibbers when an item they dibbed has been edited by the owner
   */
  static async notifyItemEdited(
    em: EntityManager,
    dibberUserIds: string[],
    ownerName: string,
    itemName: string,
    changes: Array<{ field: string; oldValue: string; newValue: string }>,
    wishlistId: string,
    itemId: string,
    ownerId?: string
  ): Promise<Notification[]> {
    // Build human-readable changes summary for the message
    const changesText = changes
      .slice(0, 3) // Limit to 3 changes in message to avoid overly long text
      .map((c) => `${c.field}: "${c.oldValue}" → "${c.newValue}"`)
      .join('; ');
    const moreText = changes.length > 3 ? ` (+${changes.length - 3} more)` : '';

    const title = 'Item Updated';
    const message = `${ownerName} updated "${itemName}". Changes: ${changesText}${moreText}`;
    const metadata = {
      wishlistId,
      itemId,
      itemName,
      actorId: ownerId,
      actorName: ownerName,
      changes, // Store structured changes for rich email rendering
      actionUrl: `/wishlists/${wishlistId}#item-${itemId}`,
    };

    const notifications = await this.createBulk(
      em,
      dibberUserIds,
      NotificationType.ITEM_EDITED,
      title,
      message,
      NotificationPriority.MEDIUM,
      metadata
    );

    // Create audit log entry
    if (ownerId) {
      await this.createAuditLog(
        em,
        ownerId,
        NotificationType.ITEM_EDITED,
        title,
        message,
        notifications.length,
        NotificationPriority.MEDIUM,
        metadata
      );
    }

    return notifications;
  }

  // ============================================
  // Wishlist Collaboration Notifications
  // ============================================

  /**
   * Notify a user when the wishlist owner accepts their collaboration invite
   * This is sent to the owner when someone accepts their invite
   */
  static async notifyWishlistInviteAccepted(
    em: EntityManager,
    ownerId: string,
    collaboratorName: string,
    wishlistName: string,
    wishlistId: string,
    collaboratorId?: string
  ): Promise<Notification> {
    const title = 'Collaboration Invite Accepted';
    const message = `${collaboratorName} accepted your invite to collaborate on "${wishlistName}"`;
    const metadata = {
      wishlistId,
      wishlistName,
      actorId: collaboratorId,
      actorName: collaboratorName,
      actionUrl: `/wishlists/${wishlistId}`,
    };

    const notification = await this.create({
      em,
      userId: ownerId,
      type: NotificationType.WISHLIST_INVITE_ACCEPTED,
      title,
      message,
      priority: NotificationPriority.MEDIUM,
      metadata,
    });

    // Create audit log entry
    if (collaboratorId) {
      await this.createAuditLog(
        em,
        collaboratorId,
        NotificationType.WISHLIST_INVITE_ACCEPTED,
        title,
        message,
        1,
        NotificationPriority.MEDIUM,
        metadata
      );
    }

    return notification;
  }

  /**
   * Notify a user when they are added as a collaborator (for event single list mode)
   */
  static async notifyWishlistCollaboratorAdded(
    em: EntityManager,
    collaboratorId: string,
    adderName: string,
    wishlistName: string,
    wishlistId: string,
    adderId?: string
  ): Promise<Notification> {
    const title = 'Added as Collaborator';
    const message = `${adderName} added you as a collaborator on "${wishlistName}"`;
    const metadata = {
      wishlistId,
      wishlistName,
      actorId: adderId,
      actorName: adderName,
      actionUrl: `/wishlists/${wishlistId}`,
    };

    const notification = await this.create({
      em,
      userId: collaboratorId,
      type: NotificationType.WISHLIST_COLLABORATOR_ADDED,
      title,
      message,
      priority: NotificationPriority.HIGH,
      metadata,
    });

    // Create audit log entry
    if (adderId) {
      await this.createAuditLog(
        em,
        adderId,
        NotificationType.WISHLIST_COLLABORATOR_ADDED,
        title,
        message,
        1,
        NotificationPriority.HIGH,
        metadata
      );
    }

    return notification;
  }

  /**
   * Notify a user when they are added as a recipient (for event single list mode).
   * Recipients are users receiving gifts who can't see dib activity.
   */
  static async notifyWishlistRecipientAdded(
    em: EntityManager,
    recipientId: string,
    adderName: string,
    eventName: string,
    wishlistId: string,
    adderId?: string
  ): Promise<Notification> {
    const title = 'Added to Gift List';
    const message = `${adderName} added you as a recipient on the "${eventName}" gift list`;
    const metadata = {
      wishlistId,
      eventName,
      actorId: adderId,
      actorName: adderName,
      actionUrl: `/wishlists/${wishlistId}`,
    };

    const notification = await this.create({
      em,
      userId: recipientId,
      type: NotificationType.WISHLIST_COLLABORATOR_ADDED, // Reuse existing type for now
      title,
      message,
      priority: NotificationPriority.HIGH,
      metadata,
    });

    // Create audit log entry
    if (adderId) {
      await this.createAuditLog(
        em,
        adderId,
        NotificationType.WISHLIST_COLLABORATOR_ADDED,
        title,
        message,
        1,
        NotificationPriority.HIGH,
        metadata
      );
    }

    return notification;
  }

  // ============================================
  // Cleanup Methods
  // ============================================

  /**
   * Remove ITEM_CLAIMED notifications and audit log when a dib is undone.
   * This cleans up the activity log so undone dibs don't appear in history.
   */
  static async removeItemClaimedNotifications(
    em: EntityManager,
    itemId: string,
    actorId: string
  ): Promise<{ notificationsRemoved: number; auditLogRemoved: number }> {
    let notificationsRemoved = 0;
    let auditLogRemoved = 0;

    try {
      // Find and remove all ITEM_CLAIMED notifications for this item and actor
      // The metadata contains itemId and actorId
      const notifications = await em.find(Notification, {
        type: NotificationType.ITEM_CLAIMED,
        metadata: {
          itemId,
          actorId,
        },
      });

      for (const notification of notifications) {
        em.remove(notification);
        notificationsRemoved++;
      }

      // Find and remove the audit log entry (SentNotification)
      const auditLogs = await em.find(SentNotification, {
        type: NotificationType.ITEM_CLAIMED,
        actor: { id: actorId },
        metadata: {
          itemId,
        },
      });

      for (const auditLog of auditLogs) {
        em.remove(auditLog);
        auditLogRemoved++;
      }

      if (notificationsRemoved > 0 || auditLogRemoved > 0) {
        await em.flush();
      }
    } catch (error) {
      console.error('Failed to remove item claimed notifications:', sanitizeErrorForLog(error));
    }

    return { notificationsRemoved, auditLogRemoved };
  }

  /**
   * Item-related notification types that should be cleaned up when an item is deleted.
   * These notifications contain itemId in their metadata.
   */
  private static readonly ITEM_RELATED_NOTIFICATION_TYPES: NotificationType[] = [
    NotificationType.ITEM_CLAIMED,
    NotificationType.ITEM_COMMENT,
    NotificationType.ITEM_EDITED,
    NotificationType.DIB_REVEALED,
    NotificationType.OFFLIST_IDEA_ADDED,
    NotificationType.GROUP_DIB_JOINED,
    NotificationType.GROUP_DIB_LEFT,
    NotificationType.GROUP_DIB_PROMOTED,
    NotificationType.GROUP_DIB_PURCHASED,
    NotificationType.GROUP_DIB_CONTRIBUTION_CHANGED,
    NotificationType.GROUP_DIB_DEADLINE,
    NotificationType.GROUP_DIB_PARTICIPANT_PAID,
    NotificationType.ITEM_PRICE_CHANGED,
  ];

  /**
   * Remove ALL notifications related to an item when the item is deleted.
   * This removes both present notifications and historical audit log entries.
   */
  static async removeAllItemNotifications(
    em: EntityManager,
    itemId: string
  ): Promise<{ notificationsRemoved: number; auditLogRemoved: number }> {
    let notificationsRemoved = 0;
    let auditLogRemoved = 0;

    try {
      // Find and remove all item-related notifications
      // We query for each type that could have itemId in metadata
      for (const type of this.ITEM_RELATED_NOTIFICATION_TYPES) {
        const notifications = await em.find(Notification, {
          type,
          metadata: { itemId },
        });

        for (const notification of notifications) {
          em.remove(notification);
          notificationsRemoved++;
        }
      }

      // Find and remove all audit log entries (SentNotification) for this item
      for (const type of this.ITEM_RELATED_NOTIFICATION_TYPES) {
        const auditLogs = await em.find(SentNotification, {
          type,
          metadata: { itemId },
        });

        for (const auditLog of auditLogs) {
          em.remove(auditLog);
          auditLogRemoved++;
        }
      }

      if (notificationsRemoved > 0 || auditLogRemoved > 0) {
        await em.flush();
      }

      devLog(
        `Removed ${notificationsRemoved} notifications and ${auditLogRemoved} audit logs for deleted item ${itemId}`
      );
    } catch (error) {
      console.error('Failed to remove item notifications:', sanitizeErrorForLog(error));
    }

    return { notificationsRemoved, auditLogRemoved };
  }

  /**
   * Notify user when an orphaned wishlist is reassigned to them
   */
  static async notifyWishlistReassigned(
    em: EntityManager,
    userId: string,
    wishlistName: string,
    wishlistId: string
  ): Promise<Notification> {
    return this.create({
      em,
      userId,
      type: NotificationType.WISHLIST_REASSIGNED,
      title: 'Wishlist Assigned to You',
      message: `A wishlist "${wishlistName}" has been assigned to you by a group admin.`,
      priority: NotificationPriority.MEDIUM,
      metadata: {
        wishlistId,
        wishlistName,
        actionUrl: `/wishlists/${wishlistId}`,
      },
    });
  }

  // ============================================
  // Anonymous Public Wishlist Notifications
  // ============================================

  /**
   * Notify wishlist owner when someone dibs an item on their PUBLIC wishlist.
   * ANONYMOUS: No actor information is stored - fully private.
   * No audit log is created for anonymous activity.
   */
  static async notifyPublicWishlistItemDibbed(
    em: EntityManager,
    wishlistOwnerId: string,
    itemName: string,
    wishlistId: string,
    wishlistName: string,
    itemId: string
  ): Promise<Notification> {
    return this.create({
      em,
      userId: wishlistOwnerId,
      type: NotificationType.PUBLIC_WISHLIST_ITEM_DIBBED,
      title: 'Someone dibbed your item!',
      message: `Someone dibbed "${itemName}" from your wishlist`,
      priority: NotificationPriority.MEDIUM,
      metadata: {
        wishlistId,
        wishlistName,
        itemId,
        itemName,
        actionUrl: `/wishlists/${wishlistId}#item-${itemId}`,
        isAnonymousBuzz: true,
      },
      sendEmail: false, // Don't spam with public activity emails
    });
  }

  /**
   * Notify wishlist owner when someone follows their PUBLIC wishlist.
   * ANONYMOUS: No actor information is stored - fully private.
   * No audit log is created for anonymous activity.
   */
  static async notifyPublicWishlistFollowed(
    em: EntityManager,
    wishlistOwnerId: string,
    wishlistId: string,
    wishlistName: string
  ): Promise<Notification> {
    return this.create({
      em,
      userId: wishlistOwnerId,
      type: NotificationType.PUBLIC_WISHLIST_FOLLOWED,
      title: 'Someone followed your wishlist!',
      message: `Someone started following your "${wishlistName}" wishlist`,
      priority: NotificationPriority.LOW,
      metadata: {
        wishlistId,
        wishlistName,
        actionUrl: `/wishlists/${wishlistId}`,
        isAnonymousBuzz: true,
      },
      sendEmail: false, // Don't spam with public activity emails
    });
  }
}
