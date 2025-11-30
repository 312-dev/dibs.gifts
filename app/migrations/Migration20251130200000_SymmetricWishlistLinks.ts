import { Migration } from '@mikro-orm/migrations';

/**
 * Migration to convert wishlist links from parent/child model to symmetric model.
 *
 * Before: parentWishlist -> linkedWishlist (directional)
 * After: wishlistA <-> wishlistB (symmetric, either can unlink)
 *
 * Data is preserved - existing links continue to work.
 * The unique constraint changes from "one child per parent" to "one link per pair".
 */
export class Migration20251130200000_SymmetricWishlistLinks extends Migration {
  override async up(): Promise<void> {
    // Step 1: Drop existing constraints and indexes
    this.addSql(`ALTER TABLE "wishlist_link" DROP CONSTRAINT IF EXISTS "wishlist_link_parent_unique";`);
    this.addSql(`DROP INDEX IF EXISTS "wishlist_link_linked_wishlist_idx";`);

    // Step 2: Rename columns
    this.addSql(`ALTER TABLE "wishlist_link" RENAME COLUMN "parent_wishlist_id" TO "wishlist_a_id";`);
    this.addSql(`ALTER TABLE "wishlist_link" RENAME COLUMN "linked_wishlist_id" TO "wishlist_b_id";`);

    // Step 3: Add new constraint to prevent duplicate pairs (in either order)
    // We use a unique index on the sorted pair to ensure (A,B) and (B,A) are treated as the same
    this.addSql(`
      CREATE UNIQUE INDEX "wishlist_link_unique_pair"
      ON "wishlist_link" (LEAST("wishlist_a_id", "wishlist_b_id"), GREATEST("wishlist_a_id", "wishlist_b_id"));
    `);

    // Step 4: Add indexes for lookups from either side
    this.addSql(`CREATE INDEX "wishlist_link_wishlist_a_idx" ON "wishlist_link" ("wishlist_a_id");`);
    this.addSql(`CREATE INDEX "wishlist_link_wishlist_b_idx" ON "wishlist_link" ("wishlist_b_id");`);

    // Step 5: Update the self-link check constraint
    this.addSql(`ALTER TABLE "wishlist_link" DROP CONSTRAINT IF EXISTS "wishlist_link_no_self_link";`);
    this.addSql(`ALTER TABLE "wishlist_link" ADD CONSTRAINT "wishlist_link_no_self_link" CHECK ("wishlist_a_id" != "wishlist_b_id");`);
  }

  override async down(): Promise<void> {
    // Reverse the migration
    this.addSql(`DROP INDEX IF EXISTS "wishlist_link_unique_pair";`);
    this.addSql(`DROP INDEX IF EXISTS "wishlist_link_wishlist_a_idx";`);
    this.addSql(`DROP INDEX IF EXISTS "wishlist_link_wishlist_b_idx";`);

    this.addSql(`ALTER TABLE "wishlist_link" RENAME COLUMN "wishlist_a_id" TO "parent_wishlist_id";`);
    this.addSql(`ALTER TABLE "wishlist_link" RENAME COLUMN "wishlist_b_id" TO "linked_wishlist_id";`);

    this.addSql(`ALTER TABLE "wishlist_link" DROP CONSTRAINT IF EXISTS "wishlist_link_no_self_link";`);
    this.addSql(`ALTER TABLE "wishlist_link" ADD CONSTRAINT "wishlist_link_no_self_link" CHECK ("parent_wishlist_id" != "linked_wishlist_id");`);
    this.addSql(`ALTER TABLE "wishlist_link" ADD CONSTRAINT "wishlist_link_parent_unique" UNIQUE ("parent_wishlist_id");`);
    this.addSql(`CREATE INDEX "wishlist_link_linked_wishlist_idx" ON "wishlist_link" ("linked_wishlist_id");`);
  }
}
