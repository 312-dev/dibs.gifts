import { Migration } from '@mikro-orm/migrations';

export class Migration20251122030000_RemoveProfileColorAndBanner extends Migration {
  async up(): Promise<void> {
    // Remove profileColor column (now handled by avatar seed/color palette)
    this.addSql('ALTER TABLE "user" DROP COLUMN IF EXISTS "profile_color";');

    // Remove banner-related columns from user (user profiles removed)
    this.addSql('ALTER TABLE "user" DROP COLUMN IF EXISTS "banner_image_url";');
    this.addSql('ALTER TABLE "user" DROP COLUMN IF EXISTS "banner_image_original_url";');
    this.addSql('ALTER TABLE "user" DROP COLUMN IF EXISTS "banner_position";');

    // Remove isProfilePublic column (profiles no longer exist)
    this.addSql('ALTER TABLE "user" DROP COLUMN IF EXISTS "is_profile_public";');
  }

  async down(): Promise<void> {
    // Re-add columns if needed
    this.addSql('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "profile_color" varchar(255);');
    this.addSql('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "banner_image_url" varchar(255);');
    this.addSql('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "banner_image_original_url" varchar(255);');
    this.addSql('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "banner_position" jsonb;');
    this.addSql('ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "is_profile_public" boolean DEFAULT false;');
  }
}
