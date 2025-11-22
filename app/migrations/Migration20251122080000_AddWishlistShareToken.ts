import { Migration } from '@mikro-orm/migrations';

export class Migration20251122080000_AddWishlistShareToken extends Migration {
  async up(): Promise<void> {
    // Add shareToken field to wishlist table for shareable links
    this.addSql(`
      ALTER TABLE "wishlist"
      ADD COLUMN IF NOT EXISTS "share_token" varchar(255) NULL;
    `);

    // Create index for efficient token lookups
    this.addSql('CREATE INDEX IF NOT EXISTS "wishlist_share_token_idx" ON "wishlist" ("share_token");');
  }

  async down(): Promise<void> {
    this.addSql('DROP INDEX IF EXISTS "wishlist_share_token_idx";');
    this.addSql('ALTER TABLE "wishlist" DROP COLUMN IF EXISTS "share_token";');
  }
}
