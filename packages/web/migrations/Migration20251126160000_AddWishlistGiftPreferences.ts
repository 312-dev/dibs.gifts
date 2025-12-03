import { Migration } from '@mikro-orm/migrations';

export class Migration20251126160000_AddWishlistGiftPreferences extends Migration {
  async up(): Promise<void> {
    // Add gift_preferences column to wishlist table for shared event lists
    this.addSql('ALTER TABLE "wishlist" ADD COLUMN IF NOT EXISTS "gift_preferences" TEXT;');
  }

  async down(): Promise<void> {
    this.addSql('ALTER TABLE "wishlist" DROP COLUMN IF EXISTS "gift_preferences";');
  }
}
