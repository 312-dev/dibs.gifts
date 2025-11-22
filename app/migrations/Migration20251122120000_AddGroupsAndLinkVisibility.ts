import { Migration } from '@mikro-orm/migrations';

export class Migration20251122120000_AddGroupsAndLinkVisibility extends Migration {
  async up(): Promise<void> {
    // Drop the old constraint and add a new one that includes GROUPS_AND_LINK
    this.addSql('ALTER TABLE "wishlist" DROP CONSTRAINT IF EXISTS "wishlist_visibility_check";');
    this.addSql(`
      ALTER TABLE "wishlist" ADD CONSTRAINT "wishlist_visibility_check"
      CHECK (visibility IN ('PRIVATE', 'PUBLIC', 'SPECIFIC_GROUPS', 'ALL_MY_GROUPS', 'GROUPS_AND_LINK'));
    `);
  }

  async down(): Promise<void> {
    // Revert to old constraint without GROUPS_AND_LINK
    this.addSql('ALTER TABLE "wishlist" DROP CONSTRAINT IF EXISTS "wishlist_visibility_check";');
    this.addSql(`
      ALTER TABLE "wishlist" ADD CONSTRAINT "wishlist_visibility_check"
      CHECK (visibility IN ('PRIVATE', 'PUBLIC', 'SPECIFIC_GROUPS', 'ALL_MY_GROUPS'));
    `);
  }
}
