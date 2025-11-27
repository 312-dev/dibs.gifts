import { Migration } from '@mikro-orm/migrations';

export class Migration20251127152331_add_magic_link_session extends Migration {
  override async up(): Promise<void> {
    this.addSql(`
      create table "magic_link_session" (
        "id" uuid not null,
        "email" varchar(255) not null,
        "status" varchar(255) not null default 'pending',
        "user_id" uuid null,
        "expires" timestamptz not null,
        "created_at" timestamptz not null default now(),
        constraint "magic_link_session_pkey" primary key ("id")
      );
    `);
    this.addSql(`create index "magic_link_session_email_index" on "magic_link_session" ("email");`);
    this.addSql(`create index "magic_link_session_expires_index" on "magic_link_session" ("expires");`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "magic_link_session" cascade;`);
  }
}
