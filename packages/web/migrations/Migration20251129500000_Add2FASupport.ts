import { Migration } from '@mikro-orm/migrations';

export class Migration20251129500000_Add2FASupport extends Migration {

  override async up(): Promise<void> {
    // Create admin_2fa_config table
    this.addSql(`
      create table "admin_2fa_config" (
        "id" uuid not null,
        "user_id" uuid not null,
        "totp_secret_encrypted" text not null,
        "setup_completed_at" timestamptz null,
        "last_used_counter" bigint null,
        "enabled" boolean not null default false,
        "failed_attempts" int not null default 0,
        "locked_until" timestamptz null,
        "created_at" timestamptz not null default now(),
        "updated_at" timestamptz not null default now(),
        constraint "admin_2fa_config_pkey" primary key ("id")
      );
    `);

    // Add foreign key constraint
    this.addSql(`alter table "admin_2fa_config" add constraint "admin_2fa_config_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade on delete cascade;`);

    // Add unique constraint on user_id (one 2FA config per user)
    this.addSql(`alter table "admin_2fa_config" add constraint "admin_2fa_config_user_id_unique" unique ("user_id");`);

    // Add indexes
    this.addSql(`create index "admin_2fa_config_user_id_index" on "admin_2fa_config" ("user_id");`);
    this.addSql(`create index "admin_2fa_config_locked_until_index" on "admin_2fa_config" ("locked_until");`);

    // Add twoFaVerifiedAt column to admin_session
    this.addSql(`alter table "admin_session" add column "two_fa_verified_at" timestamptz null;`);
  }

  override async down(): Promise<void> {
    // Remove twoFaVerifiedAt column from admin_session
    this.addSql(`alter table "admin_session" drop column if exists "two_fa_verified_at";`);

    // Drop admin_2fa_config table
    this.addSql(`drop table if exists "admin_2fa_config" cascade;`);
  }

}
