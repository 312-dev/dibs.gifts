// System-level admin roles
// This is in a separate file to avoid importing MikroORM in client components
export enum SystemRole {
  USER = 'USER',
  SUPPORT = 'SUPPORT',
  ADMIN = 'ADMIN',
  SUPER_ADMIN = 'SUPER_ADMIN',
}
