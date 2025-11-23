import { Migration } from '@mikro-orm/migrations';

export class Migration20251123000000_AddGiftIdeas extends Migration {
  override async up(): Promise<void> {
    // Create gift_idea table
    this.addSql(`
      CREATE TABLE "gift_idea" (
        "id" uuid NOT NULL,
        "wishlist_id" uuid NOT NULL,
        "added_by_user_id" uuid NOT NULL,
        "name" varchar(255) NOT NULL,
        "notes" text NULL,
        "url" varchar(255) NULL,
        "price" numeric(10, 2) NULL,
        "quantity" int NOT NULL DEFAULT 1,
        "thumbnail_url" varchar(255) NULL,
        "visible_to_group" boolean NOT NULL DEFAULT false,
        "allow_group_dibs" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT now(),
        "updated_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "gift_idea_pkey" PRIMARY KEY ("id"),
        CONSTRAINT "gift_idea_wishlist_id_fkey" FOREIGN KEY ("wishlist_id") REFERENCES "wishlist" ("id") ON DELETE CASCADE,
        CONSTRAINT "gift_idea_added_by_user_id_fkey" FOREIGN KEY ("added_by_user_id") REFERENCES "user" ("id") ON DELETE CASCADE
      );
    `);

    // Make dib.item_id nullable and add gift_idea_id
    this.addSql(`
      ALTER TABLE "dib"
      ALTER COLUMN "item_id" DROP NOT NULL,
      ADD COLUMN "gift_idea_id" uuid NULL,
      ADD CONSTRAINT "dib_gift_idea_id_fkey" FOREIGN KEY ("gift_idea_id") REFERENCES "gift_idea" ("id") ON DELETE CASCADE;
    `);

    // Add check constraint to ensure dib has either item OR gift_idea (not both, not neither)
    this.addSql(`
      ALTER TABLE "dib"
      ADD CONSTRAINT "dib_item_or_gift_idea_check" CHECK (
        (item_id IS NOT NULL AND gift_idea_id IS NULL) OR
        (item_id IS NULL AND gift_idea_id IS NOT NULL)
      );
    `);

    // Create indexes for performance
    this.addSql(`
      CREATE INDEX "gift_idea_wishlist_id_idx" ON "gift_idea" ("wishlist_id");
      CREATE INDEX "gift_idea_added_by_user_id_idx" ON "gift_idea" ("added_by_user_id");
      CREATE INDEX "dib_gift_idea_id_idx" ON "dib" ("gift_idea_id");
    `);
  }

  override async down(): Promise<void> {
    // Drop indexes
    this.addSql(`
      DROP INDEX IF EXISTS "dib_gift_idea_id_idx";
      DROP INDEX IF EXISTS "gift_idea_added_by_user_id_idx";
      DROP INDEX IF EXISTS "gift_idea_wishlist_id_idx";
    `);

    // Remove check constraint
    this.addSql(`
      ALTER TABLE "dib"
      DROP CONSTRAINT IF EXISTS "dib_item_or_gift_idea_check";
    `);

    // Remove gift_idea_id from dib and make item_id required again
    this.addSql(`
      ALTER TABLE "dib"
      DROP CONSTRAINT IF EXISTS "dib_gift_idea_id_fkey",
      DROP COLUMN IF EXISTS "gift_idea_id",
      ALTER COLUMN "item_id" SET NOT NULL;
    `);

    // Drop gift_idea table
    this.addSql(`DROP TABLE IF EXISTS "gift_idea";`);
  }
}
