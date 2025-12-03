import { Migration } from '@mikro-orm/migrations';

export class Migration20251129400000_AddSupportSessionToAdminSession extends Migration {

  override async up(): Promise<void> {
    // Add support session fields to admin_session table
    this.addSql(`
      alter table "admin_session"
      add column "active_support_group_id" uuid null,
      add column "active_support_permissions" jsonb null,
      add column "active_support_code_id" uuid null,
      add column "support_session_expires_at" timestamptz null;
    `);

    // Add foreign key for the support group
    this.addSql(`
      alter table "admin_session"
      add constraint "admin_session_active_support_group_id_foreign"
      foreign key ("active_support_group_id")
      references "group" ("id")
      on update cascade
      on delete set null;
    `);

    // Add index for finding active support sessions
    this.addSql(`create index "admin_session_support_session_expires_at_index" on "admin_session" ("support_session_expires_at");`);
  }

  override async down(): Promise<void> {
    // Remove foreign key constraint first
    this.addSql(`alter table "admin_session" drop constraint if exists "admin_session_active_support_group_id_foreign";`);

    // Remove index
    this.addSql(`drop index if exists "admin_session_support_session_expires_at_index";`);

    // Remove columns
    this.addSql(`
      alter table "admin_session"
      drop column if exists "active_support_group_id",
      drop column if exists "active_support_permissions",
      drop column if exists "active_support_code_id",
      drop column if exists "support_session_expires_at";
    `);
  }

}
