import { Migration } from '@mikro-orm/migrations';

export class Migration20251122070000_AddPasswordAuth extends Migration {
  async up(): Promise<void> {
    // Add passwordHash field to user table
    this.addSql(`
      ALTER TABLE "user"
      ADD COLUMN IF NOT EXISTS "password_hash" text NULL;
    `);

    // Create password_reset_request table
    this.addSql(`
      CREATE TABLE IF NOT EXISTS "password_reset_request" (
        "id" uuid NOT NULL PRIMARY KEY,
        "user_id" uuid NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
        "token" varchar(255) NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "is_used" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    this.addSql('CREATE INDEX IF NOT EXISTS "password_reset_request_token_idx" ON "password_reset_request" ("token");');
    this.addSql('CREATE INDEX IF NOT EXISTS "password_reset_request_user_id_idx" ON "password_reset_request" ("user_id");');
  }

  async down(): Promise<void> {
    this.addSql('DROP TABLE IF EXISTS "password_reset_request";');
    this.addSql('ALTER TABLE "user" DROP COLUMN IF EXISTS "password_hash";');
  }
}
