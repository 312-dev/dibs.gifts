import { Migration } from '@mikro-orm/migrations';

export class Migration20251206000000_AddWishlistRecipient extends Migration {
  override async up(): Promise<void> {
    // Create the wishlist_recipient table
    this.addSql(`
      create table "wishlist_recipient" (
        "id" uuid not null,
        "wishlist_id" uuid not null,
        "user_id" uuid not null,
        "added_by_id" uuid not null,
        "added_at" timestamptz not null default now(),
        constraint "wishlist_recipient_pkey" primary key ("id"),
        constraint "wishlist_recipient_wishlist_id_user_id_unique" unique ("wishlist_id", "user_id")
      );
    `);

    // Add indexes
    this.addSql(`create index "wishlist_recipient_wishlist_id_index" on "wishlist_recipient" ("wishlist_id");`);
    this.addSql(`create index "wishlist_recipient_user_id_index" on "wishlist_recipient" ("user_id");`);

    // Add foreign key constraints
    this.addSql(`
      alter table "wishlist_recipient"
      add constraint "wishlist_recipient_wishlist_id_foreign"
      foreign key ("wishlist_id") references "wishlist" ("id")
      on update cascade on delete cascade;
    `);

    this.addSql(`
      alter table "wishlist_recipient"
      add constraint "wishlist_recipient_user_id_foreign"
      foreign key ("user_id") references "user" ("id")
      on update cascade on delete cascade;
    `);

    this.addSql(`
      alter table "wishlist_recipient"
      add constraint "wishlist_recipient_added_by_id_foreign"
      foreign key ("added_by_id") references "user" ("id")
      on update cascade on delete no action;
    `);

    // Data migration: For SINGLE_SHARED_LIST events, users who are NOT collaborators
    // should become recipients (since they're receiving gifts)
    // This inverts the old semantics where collaborators could see dibs
    this.addSql(`
      INSERT INTO "wishlist_recipient" ("id", "wishlist_id", "user_id", "added_by_id", "added_at")
      SELECT
        gen_random_uuid(),
        w.id,
        gm.user_id,
        e.created_by_id,
        NOW()
      FROM wishlist w
      INNER JOIN event e ON w.event_id = e.id AND e.list_mode = 'SINGLE_SHARED_LIST'
      INNER JOIN group_membership gm ON gm.group_id = e.group_id
      LEFT JOIN wishlist_collaborator wc ON wc.wishlist_id = w.id AND wc.user_id = gm.user_id
      WHERE wc.id IS NULL
        AND gm.user_id != w.owner_id
        AND e.created_by_id IS NOT NULL
      ON CONFLICT DO NOTHING;
    `);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "wishlist_recipient" cascade;`);
  }
}
