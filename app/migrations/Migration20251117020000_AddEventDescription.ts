import { Migration } from '@mikro-orm/migrations';

export class Migration20251117020000_AddEventDescription extends Migration {
  async up(): Promise<void> {
    // Add description column to event table
    this.addSql(`
      ALTER TABLE "event"
      ADD COLUMN "description" text NULL;
    `);
  }

  async down(): Promise<void> {
    // Remove description column from event table
    this.addSql(`
      ALTER TABLE "event"
      DROP COLUMN "description";
    `);
  }
}
