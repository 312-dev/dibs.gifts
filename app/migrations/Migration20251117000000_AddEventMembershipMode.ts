import { Migration } from '@mikro-orm/migrations';

export class Migration20251117000000_AddEventMembershipMode extends Migration {
  async up(): Promise<void> {
    // Create enum type for event membership mode
    this.addSql(`
      CREATE TYPE "event_membership_mode" AS ENUM ('ALL_MEMBERS', 'SELECTED_USERS');
    `);

    // Add membership_mode column to event table with default ALL_MEMBERS
    this.addSql(`
      ALTER TABLE "event"
      ADD COLUMN "membership_mode" event_membership_mode NOT NULL DEFAULT 'ALL_MEMBERS';
    `);
  }

  async down(): Promise<void> {
    // Remove membership_mode column from event table
    this.addSql(`
      ALTER TABLE "event"
      DROP COLUMN "membership_mode";
    `);

    // Drop the enum type
    this.addSql(`
      DROP TYPE "event_membership_mode";
    `);
  }
}
