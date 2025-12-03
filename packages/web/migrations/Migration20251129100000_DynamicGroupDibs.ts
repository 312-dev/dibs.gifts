import { Migration } from '@mikro-orm/migrations';

export class Migration20251129100000_DynamicGroupDibs extends Migration {
  override async up(): Promise<void> {
    // Add isContributionLocked field to dib table
    // This replaces the fixed headcount model with dynamic splits
    // - When false: participant gets dynamic equal split (recalculates as people join)
    // - When true: participant's contributionAmount is locked at their chosen value
    this.addSql(`
      ALTER TABLE "dib"
        ADD COLUMN "is_contribution_locked" BOOLEAN NOT NULL DEFAULT false;
    `);

    // Migrate existing group dibs:
    // Existing contributionAmount values represent committed amounts,
    // so mark them as locked to preserve behavior
    this.addSql(`
      UPDATE "dib"
      SET "is_contribution_locked" = true
      WHERE "type" IN ('GROUP_INITIATOR', 'GROUP_PARTICIPANT')
        AND "contribution_amount" IS NOT NULL;
    `);

    // Add index on groupDibId for faster group dib participant lookups
    this.addSql(`
      CREATE INDEX IF NOT EXISTS "dib_group_dib_id_idx"
      ON "dib" ("group_dib_id")
      WHERE "group_dib_id" IS NOT NULL;
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`DROP INDEX IF EXISTS "dib_group_dib_id_idx";`);
    this.addSql(`ALTER TABLE "dib" DROP COLUMN IF EXISTS "is_contribution_locked";`);
  }
}
