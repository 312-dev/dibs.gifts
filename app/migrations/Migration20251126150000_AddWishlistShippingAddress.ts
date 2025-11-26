import { Migration } from '@mikro-orm/migrations';

export class Migration20251126150000_AddWishlistShippingAddress extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      ALTER TABLE "wishlist"
      ADD COLUMN IF NOT EXISTS "shipping_address" jsonb;
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`
      ALTER TABLE "wishlist"
      DROP COLUMN IF EXISTS "shipping_address";
    `);
  }
}
