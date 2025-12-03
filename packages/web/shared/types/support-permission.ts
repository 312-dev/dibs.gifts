// Support code permissions
// This is in a separate file to avoid importing MikroORM in client components
export enum SupportPermission {
  VIEW_MEMBERS = 'VIEW_MEMBERS',
  VIEW_WISHLISTS = 'VIEW_WISHLISTS',
  MODERATE_CONTENT = 'MODERATE_CONTENT',
  MANAGE_INVITES = 'MANAGE_INVITES',
  EDIT_ITEMS = 'EDIT_ITEMS',
}
