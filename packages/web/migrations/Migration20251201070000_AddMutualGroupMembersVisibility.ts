import { Migration } from '@mikro-orm/migrations';

export class Migration20251201070000_AddMutualGroupMembersVisibility extends Migration {
  override async up(): Promise<void> {
    // The visibility column uses a CHECK constraint, not a PostgreSQL enum type.
    // We need to drop the old constraint and add a new one with MUTUAL_GROUP_MEMBERS included.

    // Drop the existing check constraint on visibility
    this.addSql(`ALTER TABLE "wishlist" DROP CONSTRAINT IF EXISTS "wishlist_visibility_check"`);

    // Add a new check constraint that includes MUTUAL_GROUP_MEMBERS
    this.addSql(`ALTER TABLE "wishlist" ADD CONSTRAINT "wishlist_visibility_check" CHECK ("visibility" IN ('PRIVATE', 'PUBLIC', 'SPECIFIC_GROUPS', 'ALL_MY_GROUPS', 'GROUPS_AND_LINK', 'MUTUAL_GROUP_MEMBERS'))`);
  }

  override async down(): Promise<void> {
    // Revert to the old constraint without MUTUAL_GROUP_MEMBERS
    this.addSql(`ALTER TABLE "wishlist" DROP CONSTRAINT IF EXISTS "wishlist_visibility_check"`);
    this.addSql(`ALTER TABLE "wishlist" ADD CONSTRAINT "wishlist_visibility_check" CHECK ("visibility" IN ('PRIVATE', 'PUBLIC', 'SPECIFIC_GROUPS', 'ALL_MY_GROUPS', 'GROUPS_AND_LINK'))`);
  }
}
