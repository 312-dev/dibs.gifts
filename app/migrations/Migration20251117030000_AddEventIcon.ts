import { Migration } from '@mikro-orm/migrations';

export class Migration20251117030000_AddEventIcon extends Migration {
  async up(): Promise<void> {
    // Add icon column to event table
    this.addSql(`
      ALTER TABLE "event"
      ADD COLUMN "icon" text NULL;
    `);
  }

  async down(): Promise<void> {
    // Remove icon column from event table
    this.addSql(`
      ALTER TABLE "event"
      DROP COLUMN "icon";
    `);
  }
}
