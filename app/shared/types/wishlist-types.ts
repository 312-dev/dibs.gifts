// Wishlist type definitions
// This is in a separate file to avoid importing MikroORM in client components

export enum WishlistType {
  BIRTHDAY = 'BIRTHDAY',
  CUSTOM = 'CUSTOM',
  EVENT = 'EVENT',
}

export enum WishlistStatus {
  ACTIVE = 'ACTIVE',
  ARCHIVED = 'ARCHIVED',
}

export enum WishlistVisibility {
  PRIVATE = 'PRIVATE',
  PUBLIC = 'PUBLIC',
  /** @deprecated Not used in UI. Kept for backwards compatibility with existing data. */
  SPECIFIC_GROUPS = 'SPECIFIC_GROUPS',
  /** @deprecated Use MUTUAL_GROUP_MEMBERS instead. Kept for backwards compatibility with existing data. */
  ALL_MY_GROUPS = 'ALL_MY_GROUPS',
  /** @deprecated Use MUTUAL_GROUP_MEMBERS instead. Kept for backwards compatibility with existing data. */
  GROUPS_AND_LINK = 'GROUPS_AND_LINK',
  MUTUAL_GROUP_MEMBERS = 'MUTUAL_GROUP_MEMBERS',
}
