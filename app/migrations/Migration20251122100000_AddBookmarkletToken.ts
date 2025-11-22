import { Migration } from '@mikro-orm/migrations';

export class Migration20251122100000_AddBookmarkletToken extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      ALTER TABLE "user"
      ADD COLUMN IF NOT EXISTS "bookmarklet_token" varchar(255) NULL;
    `);

    this.addSql(`
      CREATE INDEX IF NOT EXISTS "user_bookmarklet_token_idx" ON "user" ("bookmarklet_token");
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`
      DROP INDEX IF EXISTS "user_bookmarklet_token_idx";
    `);

    this.addSql(`
      ALTER TABLE "user"
      DROP COLUMN IF EXISTS "bookmarklet_token";
    `);
  }
}
