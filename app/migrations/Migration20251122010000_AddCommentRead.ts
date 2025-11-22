import { Migration } from '@mikro-orm/migrations';

export class Migration20251122010000_AddCommentRead extends Migration {
  async up(): Promise<void> {
    // Create comment_read table
    this.addSql(`
      CREATE TABLE IF NOT EXISTS "comment_read" (
        "id" uuid NOT NULL DEFAULT gen_random_uuid(),
        "item_id" uuid NOT NULL,
        "user_id" uuid NOT NULL,
        "group_id" uuid NOT NULL,
        "last_read_at" timestamptz NOT NULL DEFAULT now(),
        CONSTRAINT "comment_read_pkey" PRIMARY KEY ("id"),
        CONSTRAINT "comment_read_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "item" ("id") ON DELETE CASCADE,
        CONSTRAINT "comment_read_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "user" ("id") ON DELETE CASCADE,
        CONSTRAINT "comment_read_group_id_fkey" FOREIGN KEY ("group_id") REFERENCES "group" ("id") ON DELETE CASCADE
      );
    `);

    // Add unique constraint for item + user + group
    this.addSql(`
      CREATE UNIQUE INDEX IF NOT EXISTS "comment_read_item_user_group_unique"
      ON "comment_read" ("item_id", "user_id", "group_id");
    `);
  }

  async down(): Promise<void> {
    this.addSql(`DROP TABLE IF EXISTS "comment_read";`);
  }
}
