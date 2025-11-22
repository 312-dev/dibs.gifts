import { Migration } from '@mikro-orm/migrations';

export class Migration20251122090000_AddDibPurchased extends Migration {
  async up(): Promise<void> {
    this.addSql('ALTER TABLE "dib" ADD COLUMN "purchased" boolean NOT NULL DEFAULT false;');
    this.addSql('ALTER TABLE "dib" ADD COLUMN "purchased_at" timestamptz NULL;');
  }

  async down(): Promise<void> {
    this.addSql('ALTER TABLE "dib" DROP COLUMN "purchased";');
    this.addSql('ALTER TABLE "dib" DROP COLUMN "purchased_at";');
  }
}
