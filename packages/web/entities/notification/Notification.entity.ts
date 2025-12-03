import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export enum NotificationType {
  GROUP_INVITE = 'GROUP_INVITE',
  MAGIC_LINK = 'MAGIC_LINK',
  GROUP_DISBANDED = 'GROUP_DISBANDED',
  OFFLIST_IDEA_ADDED = 'OFFLIST_IDEA_ADDED',
  ITEM_COMMENT = 'ITEM_COMMENT',
  EVENT_STARTING = 'EVENT_STARTING',
  SUPER_ADMIN_ASSIGNED = 'SUPER_ADMIN_ASSIGNED',
  GROUP_DIB_FILLED = 'GROUP_DIB_FILLED',
  GROUP_DIB_JOINED = 'GROUP_DIB_JOINED',
  GROUP_DIB_LEFT = 'GROUP_DIB_LEFT',
  GROUP_DIB_PROMOTED = 'GROUP_DIB_PROMOTED',
  GROUP_DIB_PURCHASED = 'GROUP_DIB_PURCHASED',
  GROUP_DIB_CONTRIBUTION_CHANGED = 'GROUP_DIB_CONTRIBUTION_CHANGED',
  GROUP_DIB_DEADLINE = 'GROUP_DIB_DEADLINE',
  GROUP_DIB_PARTICIPANT_PAID = 'GROUP_DIB_PARTICIPANT_PAID',
  NEW_MEMBER_JOINED = 'NEW_MEMBER_JOINED',
  ITEM_CLAIMED = 'ITEM_CLAIMED',
  DIB_REVEALED = 'DIB_REVEALED',
  ITEM_PRICE_CHANGED = 'ITEM_PRICE_CHANGED',
  WISHLIST_INVITE = 'WISHLIST_INVITE',
  WISHLIST_INVITE_ACCEPTED = 'WISHLIST_INVITE_ACCEPTED',
  WISHLIST_COLLABORATOR_ADDED = 'WISHLIST_COLLABORATOR_ADDED',
  ITEM_EDITED = 'ITEM_EDITED',
  WISHLIST_REASSIGNED = 'WISHLIST_REASSIGNED',
  // Anonymous public wishlist activity (owner notifications only)
  PUBLIC_WISHLIST_ITEM_DIBBED = 'PUBLIC_WISHLIST_ITEM_DIBBED',
  PUBLIC_WISHLIST_FOLLOWED = 'PUBLIC_WISHLIST_FOLLOWED',
}

export enum NotificationPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export class Notification {
  id: string = randomUUID();
  user!: User;
  type!: NotificationType;
  priority: NotificationPriority = NotificationPriority.MEDIUM;
  title!: string;
  message!: string;
  metadata?: Record<string, unknown>;
  isRead: boolean = false;
  emailSent: boolean = false;
  pushSent: boolean = false;
  createdAt: Date = new Date();
  readAt?: Date;

  constructor(
    user: User,
    type: NotificationType,
    title: string,
    message: string,
    priority: NotificationPriority = NotificationPriority.MEDIUM
  ) {
    this.user = user;
    this.type = type;
    this.title = title;
    this.message = message;
    this.priority = priority;
  }
}

preserveEntityName(Notification, 'Notification');

export const NotificationSchema = new EntitySchema<Notification>({
  class: Notification,
  name: 'Notification',
  tableName: 'notification',
  indexes: [
    { properties: ['user', 'isRead', 'createdAt'] },
    { properties: ['user', 'type'] },
  ],
  properties: {
    id: { type: 'uuid', primary: true },
    user: { kind: 'm:1', entity: () => User, index: true },
    type: { enum: true, items: () => NotificationType },
    priority: {
      enum: true,
      items: () => NotificationPriority,
      default: NotificationPriority.MEDIUM,
    },
    title: { type: 'string' },
    message: { type: 'text' },
    metadata: { type: 'jsonb', nullable: true },
    isRead: { type: 'boolean', default: false, index: true },
    emailSent: { type: 'boolean', default: false },
    pushSent: { type: 'boolean', default: false },
    createdAt: { type: 'datetime', onCreate: () => new Date(), index: true },
    readAt: { type: 'timestamp', nullable: true },
  },
});
