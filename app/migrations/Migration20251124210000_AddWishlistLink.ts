import { Migration } from '@mikro-orm/migrations';

export class Migration20251124210000_AddWishlistLink extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      CREATE TABLE "wishlist_link" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "parent_wishlist_id" UUID NOT NULL REFERENCES "wishlist"("id") ON DELETE CASCADE,
        "linked_wishlist_id" UUID NOT NULL REFERENCES "wishlist"("id") ON DELETE CASCADE,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "wishlist_link_parent_unique" UNIQUE ("parent_wishlist_id"),
        CONSTRAINT "wishlist_link_no_self_link" CHECK ("parent_wishlist_id" != "linked_wishlist_id")
      );
    `);

    // Index for looking up what lists a wishlist is linked to
    this.addSql(`
      CREATE INDEX "wishlist_link_linked_wishlist_idx" ON "wishlist_link" ("linked_wishlist_id");
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`DROP TABLE IF EXISTS "wishlist_link";`);
  }
}
