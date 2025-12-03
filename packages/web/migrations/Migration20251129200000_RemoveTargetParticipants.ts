import { Migration } from '@mikro-orm/migrations';

export class Migration20251129200000_RemoveTargetParticipants extends Migration {
  override async up(): Promise<void> {
    // Remove target_participants column - group dibs now have unlimited participants
    // The dynamic splits feature (isContributionLocked) replaces the fixed headcount model
    this.addSql(`ALTER TABLE "dib" DROP COLUMN IF EXISTS "target_participants";`);

    // Also remove allow_flexible_contributions - replaced by isContributionLocked
    this.addSql(`ALTER TABLE "dib" DROP COLUMN IF EXISTS "allow_flexible_contributions";`);
  }

  override async down(): Promise<void> {
    // Restore target_participants column
    this.addSql(`ALTER TABLE "dib" ADD COLUMN "target_participants" INTEGER;`);

    // Restore allow_flexible_contributions column
    this.addSql(`ALTER TABLE "dib" ADD COLUMN "allow_flexible_contributions" BOOLEAN NOT NULL DEFAULT false;`);
  }
}
