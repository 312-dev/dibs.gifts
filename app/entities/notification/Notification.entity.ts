import { Entity, PrimaryKey, Property, ManyToOne, Enum, Index } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';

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
  NEW_MEMBER_JOINED = 'NEW_MEMBER_JOINED',
  ITEM_CLAIMED = 'ITEM_CLAIMED',
  DIB_REVEALED = 'DIB_REVEALED',
  ITEM_PRICE_CHANGED = 'ITEM_PRICE_CHANGED',
}

export enum NotificationPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

@Entity({ tableName: 'notification' })
@Index({ properties: ['user', 'isRead', 'createdAt'] }) // Composite index for unread notifications query
@Index({ properties: ['user', 'type'] }) // Index for filtering by type
export class Notification {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => User, { index: true }) // Index for filtering by user
  user!: User;

  @Enum(() => NotificationType)
  type!: NotificationType;

  @Enum(() => NotificationPriority)
  priority: NotificationPriority = NotificationPriority.MEDIUM;

  @Property({ type: 'string' })
  title!: string;

  @Property({ type: 'text' })
  message!: string;

  @Property({ type: 'jsonb', nullable: true })
  metadata?: Record<string, unknown>;

  @Property({ type: 'boolean', default: false, index: true }) // Index for filtering read/unread
  isRead: boolean = false;

  @Property({ type: 'boolean', default: false })
  emailSent: boolean = false;

  @Property({ type: 'boolean', default: false })
  pushSent: boolean = false;

  @Property({ type: 'datetime', onCreate: () => new Date(), index: true }) // Index for sorting by date
  createdAt: Date = new Date();

  @Property({ nullable: true, type: 'timestamp' })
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
