import { Migration } from '@mikro-orm/migrations';

/**
 * Migration to add wishlist_recipient table for shared event wishlists.
 * Recipients are users who CANNOT see dib activity (they're receiving gifts).
 * This is the inverse of collaborators - recipients have LESS visibility.
 *
 * Also migrates existing data:
 * - Group members who are NOT collaborators become recipients
 * - Collaborator records for EVENT wishlists are deleted (no longer needed)
 */
export class Migration20251206000000_AddWishlistRecipient extends Migration {
  override async up(): Promise<void> {
    // Create the wishlist_recipient table
    this.addSql(`
      CREATE TABLE "wishlist_recipient" (
        "id" uuid NOT NULL,
        "wishlist_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "added_by_id" uuid NOT NULL,
        "added_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "wishlist_recipient_pkey" PRIMARY KEY ("id")
      );
    `);

    // Add foreign keys with cascade delete
    this.addSql(`
      ALTER TABLE "wishlist_recipient"
      ADD CONSTRAINT "wishlist_recipient_wishlist_id_foreign"
      FOREIGN KEY ("wishlist_id") REFERENCES "wishlist" ("id")
      ON UPDATE CASCADE ON DELETE CASCADE;
    `);

    this.addSql(`
      ALTER TABLE "wishlist_recipient"
      ADD CONSTRAINT "wishlist_recipient_user_id_foreign"
      FOREIGN KEY ("user_id") REFERENCES "user" ("id")
      ON UPDATE CASCADE ON DELETE CASCADE;
    `);

    this.addSql(`
      ALTER TABLE "wishlist_recipient"
      ADD CONSTRAINT "wishlist_recipient_added_by_id_foreign"
      FOREIGN KEY ("added_by_id") REFERENCES "user" ("id")
      ON UPDATE CASCADE ON DELETE SET NULL;
    `);

    // Add indexes
    this.addSql(`CREATE INDEX "wishlist_recipient_wishlist_id_index" ON "wishlist_recipient" ("wishlist_id");`);
    this.addSql(`CREATE INDEX "wishlist_recipient_user_id_index" ON "wishlist_recipient" ("user_id");`);

    // Add unique constraint (user can only be a recipient once per wishlist)
    this.addSql(`
      CREATE UNIQUE INDEX "wishlist_recipient_wishlist_id_user_id_unique"
      ON "wishlist_recipient" ("wishlist_id", "user_id");
    `);

    // Migrate existing data: Add group members who are NOT collaborators as recipients
    // This preserves existing behavior - people who couldn't see dibs still can't
    this.addSql(`
      INSERT INTO "wishlist_recipient" ("id", "wishlist_id", "user_id", "added_by_id", "added_at")
      SELECT
        gen_random_uuid(),
        w."id" AS wishlist_id,
        gm."user_id",
        w."owner_id" AS added_by_id,
        NOW() AS added_at
      FROM "wishlist" w
      JOIN "event" e ON e."id" = w."event_id"
      JOIN "group_membership" gm ON gm."group_id" = e."group_id"
      WHERE w."type" = 'EVENT'
        AND e."list_mode" = 'SINGLE_SHARED_LIST'
        AND gm."user_id" NOT IN (
          SELECT wc."user_id"
          FROM "wishlist_collaborator" wc
          WHERE wc."wishlist_id" = w."id"
        );
    `);

    // Delete collaborator records for EVENT wishlists (no longer needed)
    this.addSql(`
      DELETE FROM "wishlist_collaborator" wc
      USING "wishlist" w
      WHERE w."id" = wc."wishlist_id" AND w."type" = 'EVENT';
    `);
  }

  override async down(): Promise<void> {
    // Note: This doesn't restore the collaborator records - that data is lost
    this.addSql(`DROP TABLE IF EXISTS "wishlist_recipient" CASCADE;`);
  }
}
