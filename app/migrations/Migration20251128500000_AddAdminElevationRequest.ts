import { Migration } from '@mikro-orm/migrations';

export class Migration20251128500000_AddAdminElevationRequest extends Migration {

  override async up(): Promise<void> {
    this.addSql(`
      create table "admin_elevation_request" (
        "id" uuid not null,
        "user_id" uuid not null,
        "code_hash" varchar(128) not null,
        "expires_at" timestamptz not null,
        "used_at" timestamptz null,
        "created_at" timestamptz not null default now(),
        constraint "admin_elevation_request_pkey" primary key ("id")
      );
    `);

    this.addSql(`alter table "admin_elevation_request" add constraint "admin_elevation_request_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade on delete cascade;`);

    this.addSql(`create index "admin_elevation_request_user_id_index" on "admin_elevation_request" ("user_id");`);
    this.addSql(`create index "admin_elevation_request_expires_at_index" on "admin_elevation_request" ("expires_at");`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "admin_elevation_request" cascade;`);
  }

}
