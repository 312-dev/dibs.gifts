import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { NotificationType, NotificationPriority } from './Notification.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class SentNotification {
  id: string = randomUUID();
  actor!: User;
  type!: NotificationType;
  priority: NotificationPriority = NotificationPriority.MEDIUM;
  title!: string;
  message!: string;
  recipientCount: number = 0;
  metadata?: Record<string, unknown>;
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

preserveEntityName(SentNotification, 'SentNotification');

export const SentNotificationSchema = new EntitySchema<SentNotification>({
  class: SentNotification,
  name: 'SentNotification',
  tableName: 'sent_notification',
  properties: {
    id: { type: 'uuid', primary: true },
    actor: { kind: 'm:1', entity: () => User },
    type: { enum: true, items: () => NotificationType },
    priority: {
      enum: true,
      items: () => NotificationPriority,
      default: NotificationPriority.MEDIUM,
    },
    title: { type: 'string' },
    message: { type: 'text' },
    recipientCount: { type: 'integer', default: 0 },
    metadata: { type: 'jsonb', nullable: true },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
