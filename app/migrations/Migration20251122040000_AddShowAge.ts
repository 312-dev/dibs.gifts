import { Migration } from '@mikro-orm/migrations';

export class Migration20251122040000_AddShowAge extends Migration {
  async up(): Promise<void> {
    this.addSql('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "show_age" boolean NOT NULL DEFAULT false;');
  }

  async down(): Promise<void> {
    this.addSql('ALTER TABLE "user" DROP COLUMN IF EXISTS "show_age";');
  }
}
