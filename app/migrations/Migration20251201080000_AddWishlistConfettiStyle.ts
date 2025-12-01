import { Migration } from '@mikro-orm/migrations';

export class Migration20251201080000_AddWishlistConfettiStyle extends Migration {
  async up(): Promise<void> {
    // Add confetti_style column to wishlist table for personal wishlists
    this.addSql('ALTER TABLE "wishlist" ADD COLUMN IF NOT EXISTS "confetti_style" TEXT;');
  }

  async down(): Promise<void> {
    this.addSql('ALTER TABLE "wishlist" DROP COLUMN IF EXISTS "confetti_style";');
  }
}
