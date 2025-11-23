import { Migration } from '@mikro-orm/migrations';

export class Migration20251122140000_AddGdprConsentFields extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      ALTER TABLE "user"
      ADD COLUMN IF NOT EXISTS "privacy_consent_timestamp" timestamptz NULL,
      ADD COLUMN IF NOT EXISTS "email_consent_timestamp" timestamptz NULL;
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`
      ALTER TABLE "user"
      DROP COLUMN IF EXISTS "privacy_consent_timestamp",
      DROP COLUMN IF EXISTS "email_consent_timestamp";
    `);
  }
}
