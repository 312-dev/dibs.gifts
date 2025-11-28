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
  SPECIFIC_GROUPS = 'SPECIFIC_GROUPS',
  ALL_MY_GROUPS = 'ALL_MY_GROUPS',
  GROUPS_AND_LINK = 'GROUPS_AND_LINK',
}
