import { Migration } from '@mikro-orm/migrations';

export class Migration20251113221200_AddUserOnboardingFields extends Migration {
  async up(): Promise<void> {
    // Add has_completed_onboarding column
    this.addSql(`
      ALTER TABLE "user"
      ADD COLUMN "has_completed_onboarding" BOOLEAN NOT NULL DEFAULT false;
    `);

    // Add spend_limits column
    this.addSql(`
      ALTER TABLE "user"
      ADD COLUMN "spend_limits" JSONB;
    `);
  }

  async down(): Promise<void> {
    // Remove spend_limits column
    this.addSql(`
      ALTER TABLE "user"
      DROP COLUMN "spend_limits";
    `);

    // Remove has_completed_onboarding column
    this.addSql(`
      ALTER TABLE "user"
      DROP COLUMN "has_completed_onboarding";
    `);
  }
}
