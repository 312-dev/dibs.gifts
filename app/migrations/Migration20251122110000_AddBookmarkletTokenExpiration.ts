import { Migration } from '@mikro-orm/migrations';

export class Migration20251122110000_AddBookmarkletTokenExpiration extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      ALTER TABLE "user"
      ADD COLUMN IF NOT EXISTS "bookmarklet_token_created_at" timestamptz NULL;
    `);

    // Set the created_at to now for existing tokens so they don't immediately expire
    this.addSql(`
      UPDATE "user"
      SET "bookmarklet_token_created_at" = NOW()
      WHERE "bookmarklet_token" IS NOT NULL
      AND "bookmarklet_token_created_at" IS NULL;
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`
      ALTER TABLE "user"
      DROP COLUMN IF EXISTS "bookmarklet_token_created_at";
    `);
  }
}
