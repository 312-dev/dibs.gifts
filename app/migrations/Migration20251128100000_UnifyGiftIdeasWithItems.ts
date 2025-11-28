import { Migration } from '@mikro-orm/migrations';

export class Migration20251128100000_UnifyGiftIdeasWithItems extends Migration {
  override async up(): Promise<void> {
    // Step 1: Add new columns to item table
    this.addSql(`
      ALTER TABLE "item"
        ADD COLUMN "type" VARCHAR(20) NOT NULL DEFAULT 'ITEM',
        ADD COLUMN "visible_to_group" BOOLEAN NOT NULL DEFAULT true;
    `);

    // Step 2: Create index for type column
    this.addSql(`
      CREATE INDEX "item_wishlist_type_idx" ON "item" ("wishlist_id", "type");
    `);

    // Step 3: Migrate existing gift_idea records into item table
    // Note: gift_idea has: id, wishlist_id, added_by_user_id, name, notes, url, price, quantity,
    //       thumbnail_url, visible_to_group, allow_group_dibs, created_at, updated_at
    this.addSql(`
      INSERT INTO "item" (
        "id", "wishlist_id", "added_by_user_id", "name", "notes", "url", "price", "quantity",
        "thumbnail_url", "priority", "sort_order", "allow_group_dibs", "ship_directly_to_owner",
        "view_count", "version", "created_at", "updated_at", "type", "visible_to_group"
      )
      SELECT
        "id", "wishlist_id", "added_by_user_id", "name", "notes", "url", "price", "quantity",
        "thumbnail_url", 'MEDIUM', 0, "allow_group_dibs", false,
        0, 1, "created_at", "updated_at", 'GIFT_IDEA', "visible_to_group"
      FROM "gift_idea";
    `);

    // Step 4: Update dibs that reference gift_idea to reference item instead
    // The gift_idea IDs are now item IDs since we used the same UUIDs
    this.addSql(`
      UPDATE "dib" SET "item_id" = "gift_idea_id" WHERE "gift_idea_id" IS NOT NULL;
    `);

    // Step 5: Drop the gift_idea foreign key constraint from dib table
    this.addSql(`
      ALTER TABLE "dib" DROP CONSTRAINT IF EXISTS "dib_gift_idea_id_foreign";
    `);

    // Step 6: Drop the gift_idea_id column from dib table
    this.addSql(`
      ALTER TABLE "dib" DROP COLUMN IF EXISTS "gift_idea_id";
    `);

    // Step 7: Drop the gift_idea table
    this.addSql(`
      DROP TABLE IF EXISTS "gift_idea";
    `);
  }

  override async down(): Promise<void> {
    // Step 1: Recreate gift_idea table
    this.addSql(`
      CREATE TABLE "gift_idea" (
        "id" UUID PRIMARY KEY,
        "wishlist_id" UUID NOT NULL REFERENCES "wishlist"("id") ON DELETE CASCADE,
        "added_by_user_id" UUID NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
        "name" VARCHAR(255) NOT NULL,
        "notes" TEXT,
        "url" VARCHAR(255),
        "price" DECIMAL(10, 2),
        "quantity" INTEGER NOT NULL DEFAULT 1,
        "thumbnail_url" VARCHAR(255),
        "visible_to_group" BOOLEAN NOT NULL DEFAULT false,
        "allow_group_dibs" BOOLEAN NOT NULL DEFAULT false,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "updated_at" TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    // Step 2: Add gift_idea_id column back to dib table
    this.addSql(`
      ALTER TABLE "dib" ADD COLUMN "gift_idea_id" UUID REFERENCES "gift_idea"("id") ON DELETE CASCADE;
    `);

    // Step 3: Migrate GIFT_IDEA items back to gift_idea table
    this.addSql(`
      INSERT INTO "gift_idea" (
        "id", "wishlist_id", "added_by_user_id", "name", "notes", "url", "price", "quantity",
        "thumbnail_url", "visible_to_group", "allow_group_dibs", "created_at", "updated_at"
      )
      SELECT
        "id", "wishlist_id", "added_by_user_id", "name", "notes", "url", "price", "quantity",
        "thumbnail_url", "visible_to_group", "allow_group_dibs", "created_at", "updated_at"
      FROM "item"
      WHERE "type" = 'GIFT_IDEA' AND "added_by_user_id" IS NOT NULL;
    `);

    // Step 4: Update dibs to reference gift_idea instead of item for GIFT_IDEA items
    this.addSql(`
      UPDATE "dib" d
      SET "gift_idea_id" = d."item_id", "item_id" = NULL
      FROM "item" i
      WHERE d."item_id" = i."id" AND i."type" = 'GIFT_IDEA';
    `);

    // Step 5: Delete GIFT_IDEA items from item table
    this.addSql(`
      DELETE FROM "item" WHERE "type" = 'GIFT_IDEA';
    `);

    // Step 6: Drop the index
    this.addSql(`
      DROP INDEX IF EXISTS "item_wishlist_type_idx";
    `);

    // Step 7: Remove the new columns from item table
    this.addSql(`
      ALTER TABLE "item"
        DROP COLUMN IF EXISTS "type",
        DROP COLUMN IF EXISTS "visible_to_group";
    `);
  }
}
