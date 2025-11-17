import { Migration } from '@mikro-orm/migrations';

export class Migration20251113230000_AddAvatarFields extends Migration {
  async up(): Promise<void> {
    // Add remove_gravatar column
    this.addSql(`
      ALTER TABLE "user"
      ADD COLUMN "remove_gravatar" BOOLEAN NOT NULL DEFAULT false;
    `);

    // Add generated_avatar_url column
    this.addSql(`
      ALTER TABLE "user"
      ADD COLUMN "generated_avatar_url" VARCHAR(255);
    `);
  }

  async down(): Promise<void> {
    // Remove generated_avatar_url column
    this.addSql(`
      ALTER TABLE "user"
      DROP COLUMN "generated_avatar_url";
    `);

    // Remove remove_gravatar column
    this.addSql(`
      ALTER TABLE "user"
      DROP COLUMN "remove_gravatar";
    `);
  }
}
