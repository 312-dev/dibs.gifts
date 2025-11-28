import { Migration } from '@mikro-orm/migrations';

export class Migration20251128700000_AddBookmarkletTokenIndex extends Migration {
  override async up(): Promise<void> {
    // Add unique partial index on bookmarklet_token for fast token lookups
    // Using partial index (WHERE NOT NULL) since most users won't have a token
    this.addSql(
      `CREATE UNIQUE INDEX IF NOT EXISTS "user_bookmarklet_token_idx" ON "user" ("bookmarklet_token") WHERE "bookmarklet_token" IS NOT NULL`
    );
  }

  override async down(): Promise<void> {
    this.addSql(`DROP INDEX IF EXISTS "user_bookmarklet_token_idx"`);
  }
}
