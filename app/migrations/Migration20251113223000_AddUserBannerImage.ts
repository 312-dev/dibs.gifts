import { Migration } from '@mikro-orm/migrations';

export class Migration20251113223000_AddUserBannerImage extends Migration {
  async up(): Promise<void> {
    // Add banner_image_url column
    this.addSql(`
      ALTER TABLE "user"
      ADD COLUMN "banner_image_url" VARCHAR(255);
    `);
  }

  async down(): Promise<void> {
    // Remove banner_image_url column
    this.addSql(`
      ALTER TABLE "user"
      DROP COLUMN "banner_image_url";
    `);
  }
}
