import { Migration } from '@mikro-orm/migrations';

export class Migration20251128200000_AddAdminSystem extends Migration {

  override async up(): Promise<void> {
    // Add system role and suspension fields to user table
    this.addSql(`
      alter table "user"
      add column "system_role" varchar(20) default 'USER',
      add column "system_role_assigned_at" timestamptz null,
      add column "system_role_assigned_by" varchar(255) null,
      add column "suspended_at" timestamptz null,
      add column "suspended_reason" text null,
      add column "suspended_by" varchar(255) null;
    `);

    // Add device tracking fields to session table
    this.addSql(`
      alter table "session"
      add column "ip_address" varchar(45) null,
      add column "user_agent" text null,
      add column "device_type" varchar(20) null,
      add column "browser" varchar(50) null,
      add column "os" varchar(50) null,
      add column "country" varchar(100) null,
      add column "city" varchar(100) null,
      add column "last_active_at" timestamptz null;
    `);

    // Create support_code table
    this.addSql(`
      create table "support_code" (
        "id" uuid not null,
        "code" varchar(20) not null,
        "group_id" uuid not null,
        "created_by_id" uuid not null,
        "used_by_id" uuid null,
        "expires_at" timestamptz not null,
        "revoked_at" timestamptz null,
        "permissions" jsonb not null,
        "created_at" timestamptz not null default now(),
        "used_at" timestamptz null,
        constraint "support_code_pkey" primary key ("id"),
        constraint "support_code_code_unique" unique ("code")
      );
    `);

    this.addSql(`alter table "support_code" add constraint "support_code_group_id_foreign" foreign key ("group_id") references "group" ("id") on update cascade on delete cascade;`);
    this.addSql(`alter table "support_code" add constraint "support_code_created_by_id_foreign" foreign key ("created_by_id") references "user" ("id") on update cascade;`);
    this.addSql(`alter table "support_code" add constraint "support_code_used_by_id_foreign" foreign key ("used_by_id") references "user" ("id") on update cascade on delete set null;`);

    this.addSql(`create index "support_code_group_id_index" on "support_code" ("group_id");`);
    this.addSql(`create index "support_code_created_by_id_index" on "support_code" ("created_by_id");`);
    this.addSql(`create index "support_code_expires_at_index" on "support_code" ("expires_at");`);

    // Create audit_log table
    this.addSql(`
      create table "audit_log" (
        "id" uuid not null,
        "actor_id" uuid not null,
        "action" varchar(50) not null,
        "target_type" varchar(50) not null,
        "target_id" varchar(255) null,
        "target_label" varchar(500) null,
        "affected_user_id" uuid null,
        "support_code_id" uuid null,
        "metadata" jsonb null,
        "ip_address" varchar(45) null,
        "user_agent" text null,
        "required_reauth" boolean not null default false,
        "created_at" timestamptz not null default now(),
        constraint "audit_log_pkey" primary key ("id")
      );
    `);

    this.addSql(`alter table "audit_log" add constraint "audit_log_actor_id_foreign" foreign key ("actor_id") references "user" ("id") on update cascade;`);
    this.addSql(`alter table "audit_log" add constraint "audit_log_affected_user_id_foreign" foreign key ("affected_user_id") references "user" ("id") on update cascade on delete set null;`);
    this.addSql(`alter table "audit_log" add constraint "audit_log_support_code_id_foreign" foreign key ("support_code_id") references "support_code" ("id") on update cascade on delete set null;`);

    this.addSql(`create index "audit_log_actor_id_index" on "audit_log" ("actor_id");`);
    this.addSql(`create index "audit_log_action_index" on "audit_log" ("action");`);
    this.addSql(`create index "audit_log_target_type_target_id_index" on "audit_log" ("target_type", "target_id");`);
    this.addSql(`create index "audit_log_created_at_index" on "audit_log" ("created_at");`);
    this.addSql(`create index "audit_log_support_code_id_index" on "audit_log" ("support_code_id");`);
    this.addSql(`create index "audit_log_affected_user_id_index" on "audit_log" ("affected_user_id");`);

    // Create admin_session table
    this.addSql(`
      create table "admin_session" (
        "id" uuid not null,
        "user_id" uuid not null,
        "elevated_until" timestamptz not null,
        "elevated_at" timestamptz not null default now(),
        "ip_address" varchar(45) null,
        "created_at" timestamptz not null default now(),
        constraint "admin_session_pkey" primary key ("id")
      );
    `);

    this.addSql(`alter table "admin_session" add constraint "admin_session_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade on delete cascade;`);

    this.addSql(`create index "admin_session_user_id_index" on "admin_session" ("user_id");`);
    this.addSql(`create index "admin_session_elevated_until_index" on "admin_session" ("elevated_until");`);

    // Create login_history table
    this.addSql(`
      create table "login_history" (
        "id" uuid not null,
        "user_id" uuid not null,
        "ip_address" varchar(45) not null,
        "user_agent" text not null,
        "device_type" varchar(20) null,
        "browser" varchar(50) null,
        "os" varchar(50) null,
        "country" varchar(100) null,
        "city" varchar(100) null,
        "login_method" varchar(20) not null,
        "success" boolean not null default true,
        "failure_reason" varchar(255) null,
        "session_id" varchar(255) null,
        "created_at" timestamptz not null default now(),
        constraint "login_history_pkey" primary key ("id")
      );
    `);

    this.addSql(`alter table "login_history" add constraint "login_history_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade on delete cascade;`);

    this.addSql(`create index "login_history_user_id_index" on "login_history" ("user_id");`);
    this.addSql(`create index "login_history_created_at_index" on "login_history" ("created_at");`);
    this.addSql(`create index "login_history_ip_address_index" on "login_history" ("ip_address");`);
    this.addSql(`create index "login_history_success_index" on "login_history" ("success");`);
    this.addSql(`create index "login_history_user_id_created_at_index" on "login_history" ("user_id", "created_at");`);
  }

  override async down(): Promise<void> {
    // Drop tables in reverse order
    this.addSql(`drop table if exists "login_history" cascade;`);
    this.addSql(`drop table if exists "admin_session" cascade;`);
    this.addSql(`drop table if exists "audit_log" cascade;`);
    this.addSql(`drop table if exists "support_code" cascade;`);

    // Remove session device tracking columns
    this.addSql(`
      alter table "session"
      drop column if exists "ip_address",
      drop column if exists "user_agent",
      drop column if exists "device_type",
      drop column if exists "browser",
      drop column if exists "os",
      drop column if exists "country",
      drop column if exists "city",
      drop column if exists "last_active_at";
    `);

    // Remove user admin columns
    this.addSql(`
      alter table "user"
      drop column if exists "system_role",
      drop column if exists "system_role_assigned_at",
      drop column if exists "system_role_assigned_by",
      drop column if exists "suspended_at",
      drop column if exists "suspended_reason",
      drop column if exists "suspended_by";
    `);
  }

}
