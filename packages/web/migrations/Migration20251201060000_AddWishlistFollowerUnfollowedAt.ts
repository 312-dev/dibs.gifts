import { Migration } from '@mikro-orm/migrations';

/**
 * Migration to add unfollowed_at column to wishlist_follower table.
 * This enables soft-delete to prevent auto-re-following on subsequent dibs.
 */
export class Migration20251201060000_AddWishlistFollowerUnfollowedAt extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      ALTER TABLE "wishlist_follower"
      ADD COLUMN "unfollowed_at" timestamptz NULL;
    `);

    // Add index for efficient querying of active followers
    this.addSql(`
      CREATE INDEX "wishlist_follower_unfollowed_at_index"
      ON "wishlist_follower" ("unfollowed_at");
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`DROP INDEX IF EXISTS "wishlist_follower_unfollowed_at_index";`);
    this.addSql(`ALTER TABLE "wishlist_follower" DROP COLUMN IF EXISTS "unfollowed_at";`);
  }
}
