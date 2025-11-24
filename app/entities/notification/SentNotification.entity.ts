import { Entity, PrimaryKey, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { NotificationType, NotificationPriority } from './Notification.entity';

/**
 * SentNotification tracks outgoing notifications from a user's perspective (audit log).
 * Unlike Notification (which creates one record per recipient), this creates ONE record
 * per action the user takes, regardless of how many people received the notification.
 *
 * This serves as an immutable audit log of user actions that triggered notifications.
 * Users cannot delete these - they persist as a historical record.
 */
@Entity({ tableName: 'sent_notification' })
export class SentNotification {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  /** The user who performed the action (actor) */
  @ManyToOne(() => User)
  actor!: User;

  @Enum(() => NotificationType)
  type!: NotificationType;

  @Enum(() => NotificationPriority)
  priority: NotificationPriority = NotificationPriority.MEDIUM;

  @Property({ type: 'string' })
  title!: string;

  @Property({ type: 'text' })
  message!: string;

  /** Number of users who received this notification */
  @Property({ type: 'integer', default: 0 })
  recipientCount: number = 0;

  /** Contextual data about the action */
  @Property({ type: 'jsonb', nullable: true })
  metadata?: Record<string, unknown>;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  createdAt: Date = new Date();

  constructor(
    actor: User,
    type: NotificationType,
    title: string,
    message: string,
    recipientCount: number = 0,
    priority: NotificationPriority = NotificationPriority.MEDIUM
  ) {
    this.actor = actor;
    this.type = type;
    this.title = title;
    this.message = message;
    this.recipientCount = recipientCount;
    this.priority = priority;
  }
}
