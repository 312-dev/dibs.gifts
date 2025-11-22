import { Migration } from '@mikro-orm/migrations';

export class Migration20251122130000_AddEventConfettiStyle extends Migration {
  async up(): Promise<void> {
    // Add confetti_style column to event table with default value 'confetti-multi'
    this.addSql(`
      ALTER TABLE "event"
      ADD COLUMN "confetti_style" text NOT NULL DEFAULT 'confetti-multi';
    `);
  }

  async down(): Promise<void> {
    // Remove confetti_style column from event table
    this.addSql(`
      ALTER TABLE "event"
      DROP COLUMN "confetti_style";
    `);
  }
}
