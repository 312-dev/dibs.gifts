import { Migration } from '@mikro-orm/migrations';

export class Migration20251129232506_AddPendingWishlists extends Migration {

  override async up(): Promise<void> {
    // Create pending_wishlist table
    this.addSql(`
      create table "pending_wishlist" (
        "id" uuid not null,
        "invite_id" uuid not null,
        "type" text check ("type" in ('BIRTHDAY', 'CUSTOM', 'EVENT')) not null,
        "name" varchar(100) not null,
        "description" text null,
        "event_id" uuid null,
        "status" text check ("status" in ('PENDING', 'ORPHANED', 'CONVERTED', 'DELETED')) not null default 'PENDING',
        "created_by_id" uuid not null,
        "created_at" timestamptz not null,
        "orphaned_at" timestamptz null,
        "converted_at" timestamptz null,
        "converted_to_wishlist_id" uuid null,
        "deleted_at" timestamptz null,
        "deleted_by_id" uuid null,
        constraint "pending_wishlist_pkey" primary key ("id")
      );
    `);

    // Create indexes for pending_wishlist
    this.addSql(`create index "pending_wishlist_invite_id_index" on "pending_wishlist" ("invite_id");`);
    this.addSql(`create index "pending_wishlist_status_index" on "pending_wishlist" ("status");`);
    this.addSql(`create index "pending_wishlist_created_by_id_index" on "pending_wishlist" ("created_by_id");`);
    this.addSql(`create index "pending_wishlist_event_id_index" on "pending_wishlist" ("event_id");`);

    // Add foreign keys for pending_wishlist
    this.addSql(`
      alter table "pending_wishlist"
      add constraint "pending_wishlist_invite_id_foreign"
      foreign key ("invite_id") references "group_invite" ("id")
      on update cascade on delete cascade;
    `);

    this.addSql(`
      alter table "pending_wishlist"
      add constraint "pending_wishlist_event_id_foreign"
      foreign key ("event_id") references "event" ("id")
      on update cascade on delete set null;
    `);

    this.addSql(`
      alter table "pending_wishlist"
      add constraint "pending_wishlist_created_by_id_foreign"
      foreign key ("created_by_id") references "user" ("id")
      on update cascade;
    `);

    this.addSql(`
      alter table "pending_wishlist"
      add constraint "pending_wishlist_converted_to_wishlist_id_foreign"
      foreign key ("converted_to_wishlist_id") references "wishlist" ("id")
      on update cascade on delete set null;
    `);

    this.addSql(`
      alter table "pending_wishlist"
      add constraint "pending_wishlist_deleted_by_id_foreign"
      foreign key ("deleted_by_id") references "user" ("id")
      on update cascade on delete set null;
    `);

    // Add new columns to group_invite
    this.addSql(`
      alter table "group_invite"
      add column "suggested_display_name" varchar(50) null,
      add column "has_pending_wishlists" boolean not null default false;
    `);
  }

  override async down(): Promise<void> {
    // Drop new columns from group_invite
    this.addSql(`
      alter table "group_invite"
      drop column "suggested_display_name",
      drop column "has_pending_wishlists";
    `);

    // Drop pending_wishlist table (cascades will handle foreign keys)
    this.addSql(`drop table if exists "pending_wishlist" cascade;`);
  }

}
