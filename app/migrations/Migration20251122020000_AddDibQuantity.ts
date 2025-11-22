import { Migration } from '@mikro-orm/migrations';

export class Migration20251122020000_AddDibQuantity extends Migration {
  async up(): Promise<void> {
    this.addSql('ALTER TABLE "dib" ADD COLUMN IF NOT EXISTS "quantity" integer NOT NULL DEFAULT 1;');
  }

  async down(): Promise<void> {
    this.addSql('ALTER TABLE "dib" DROP COLUMN IF EXISTS "quantity";');
  }
}
