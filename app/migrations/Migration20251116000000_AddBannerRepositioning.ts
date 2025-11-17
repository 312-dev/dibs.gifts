import { Migration } from '@mikro-orm/migrations';

export class Migration20251116000000_AddBannerRepositioning extends Migration {
  async up(): Promise<void> {
    // Add banner repositioning fields to User table
    this.addSql(`
      ALTER TABLE "user"
      ADD COLUMN "banner_image_original_url" VARCHAR(255),
      ADD COLUMN "banner_position" JSONB;
    `);

    // Add banner repositioning fields to Group table
    this.addSql(`
      ALTER TABLE "group"
      ADD COLUMN "banner_original_url" VARCHAR(255),
      ADD COLUMN "banner_position" JSONB;
    `);

    // Add banner fields to Event table (didn't have any before)
    this.addSql(`
      ALTER TABLE "event"
      ADD COLUMN "banner_url" VARCHAR(255),
      ADD COLUMN "banner_original_url" VARCHAR(255),
      ADD COLUMN "banner_position" JSONB;
    `);
  }

  async down(): Promise<void> {
    // Remove banner fields from User table
    this.addSql(`
      ALTER TABLE "user"
      DROP COLUMN "banner_image_original_url",
      DROP COLUMN "banner_position";
    `);

    // Remove banner fields from Group table
    this.addSql(`
      ALTER TABLE "group"
      DROP COLUMN "banner_original_url",
      DROP COLUMN "banner_position";
    `);

    // Remove banner fields from Event table
    this.addSql(`
      ALTER TABLE "event"
      DROP COLUMN "banner_url",
      DROP COLUMN "banner_original_url",
      DROP COLUMN "banner_position";
    `);
  }
}
