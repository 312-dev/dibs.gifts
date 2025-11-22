import { Migration } from '@mikro-orm/migrations';

export class Migration20251122060000_AddHomePagePreference extends Migration {
  async up(): Promise<void> {
    this.addSql('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "home_page_preference" jsonb NULL;');
  }

  async down(): Promise<void> {
    this.addSql('ALTER TABLE "user" DROP COLUMN IF EXISTS "home_page_preference";');
  }
}
