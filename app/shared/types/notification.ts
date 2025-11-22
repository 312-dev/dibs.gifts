// Notification types - shared between client and server
// These are duplicated from the entity to avoid importing MikroORM code in client components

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
  NEW_MEMBER_JOINED = 'NEW_MEMBER_JOINED',
  ITEM_CLAIMED = 'ITEM_CLAIMED',
  DIB_REVEALED = 'DIB_REVEALED',
}

export enum NotificationPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}
