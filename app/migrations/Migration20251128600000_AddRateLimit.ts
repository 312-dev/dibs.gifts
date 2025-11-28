import { Migration } from '@mikro-orm/migrations';

export class Migration20251128600000_AddRateLimit extends Migration {

  override async up(): Promise<void> {
    this.addSql(`
      create table "rate_limit" (
        "id" uuid not null,
        "key" varchar(255) not null,
        "action" varchar(50) not null,
        "count" int not null default 1,
        "window_start" timestamptz not null default now(),
        "expires_at" timestamptz not null,
        constraint "rate_limit_pkey" primary key ("id"),
        constraint "rate_limit_key_action_unique" unique ("key", "action")
      );
    `);

    this.addSql(`create index "rate_limit_key_action_idx" on "rate_limit" ("key", "action");`);
    this.addSql(`create index "rate_limit_expires_at_idx" on "rate_limit" ("expires_at");`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "rate_limit" cascade;`);
  }

}
