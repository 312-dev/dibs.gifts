import { Migration } from '@mikro-orm/migrations';

/**
 * Migration to add wishlist_follower table.
 * Allows users to follow wishlists and get notified of updates.
 */
export class Migration20251201050000_AddWishlistFollower extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      CREATE TABLE "wishlist_follower" (
        "id" uuid NOT NULL,
        "wishlist_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "followed_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "wishlist_follower_pkey" PRIMARY KEY ("id")
      );
    `);

    // Add foreign keys with cascade delete
    this.addSql(`
      ALTER TABLE "wishlist_follower"
      ADD CONSTRAINT "wishlist_follower_wishlist_id_foreign"
      FOREIGN KEY ("wishlist_id") REFERENCES "wishlist" ("id")
      ON UPDATE CASCADE ON DELETE CASCADE;
    `);

    this.addSql(`
      ALTER TABLE "wishlist_follower"
      ADD CONSTRAINT "wishlist_follower_user_id_foreign"
      FOREIGN KEY ("user_id") REFERENCES "user" ("id")
      ON UPDATE CASCADE ON DELETE CASCADE;
    `);

    // Add indexes
    this.addSql(`CREATE INDEX "wishlist_follower_wishlist_id_index" ON "wishlist_follower" ("wishlist_id");`);
    this.addSql(`CREATE INDEX "wishlist_follower_user_id_index" ON "wishlist_follower" ("user_id");`);

    // Add unique constraint (user can only follow a wishlist once)
    this.addSql(`
      CREATE UNIQUE INDEX "wishlist_follower_wishlist_id_user_id_unique"
      ON "wishlist_follower" ("wishlist_id", "user_id");
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`DROP TABLE IF EXISTS "wishlist_follower" CASCADE;`);
  }
}
