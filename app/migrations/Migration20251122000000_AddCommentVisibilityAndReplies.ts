import { Migration } from '@mikro-orm/migrations';

export class Migration20251122000000_AddCommentVisibilityAndReplies extends Migration {
  async up(): Promise<void> {
    // Add visible_to_owner column (default false)
    this.addSql(`
      ALTER TABLE "comment"
      ADD COLUMN IF NOT EXISTS "visible_to_owner" boolean NOT NULL DEFAULT false;
    `);

    // Add parent_comment_id for replies (nullable FK)
    this.addSql(`
      ALTER TABLE "comment"
      ADD COLUMN IF NOT EXISTS "parent_comment_id" uuid NULL
      REFERENCES "comment" ("id") ON DELETE CASCADE;
    `);

    // Add updated_at column
    this.addSql(`
      ALTER TABLE "comment"
      ADD COLUMN IF NOT EXISTS "updated_at" timestamptz NOT NULL DEFAULT now();
    `);

    // Set updated_at to created_at for existing comments
    this.addSql(`
      UPDATE "comment" SET "updated_at" = "created_at" WHERE "updated_at" = now();
    `);
  }

  async down(): Promise<void> {
    this.addSql(`
      ALTER TABLE "comment"
      DROP COLUMN IF EXISTS "visible_to_owner";
    `);

    this.addSql(`
      ALTER TABLE "comment"
      DROP COLUMN IF EXISTS "parent_comment_id";
    `);

    this.addSql(`
      ALTER TABLE "comment"
      DROP COLUMN IF EXISTS "updated_at";
    `);
  }
}
