import { Migration } from '@mikro-orm/migrations';

export class Migration20251122050000_AddEmailChangeRequest extends Migration {
  async up(): Promise<void> {
    this.addSql(`
      CREATE TABLE IF NOT EXISTS "email_change_request" (
        "id" uuid NOT NULL PRIMARY KEY,
        "user_id" uuid NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
        "new_email" varchar(255) NOT NULL,
        "token" varchar(255) NOT NULL,
        "expires_at" timestamptz NOT NULL,
        "is_used" boolean NOT NULL DEFAULT false,
        "created_at" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    this.addSql('CREATE INDEX IF NOT EXISTS "email_change_request_token_idx" ON "email_change_request" ("token");');
    this.addSql('CREATE INDEX IF NOT EXISTS "email_change_request_user_id_idx" ON "email_change_request" ("user_id");');
  }

  async down(): Promise<void> {
    this.addSql('DROP TABLE IF EXISTS "email_change_request";');
  }
}
