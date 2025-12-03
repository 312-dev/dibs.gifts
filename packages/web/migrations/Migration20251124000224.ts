import { Migration } from '@mikro-orm/migrations';

export class Migration20251124000224 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "sent_notification" ("id" uuid not null, "actor_id" uuid not null, "type" text check ("type" in ('GROUP_INVITE', 'MAGIC_LINK', 'GROUP_DISBANDED', 'OFFLIST_IDEA_ADDED', 'ITEM_COMMENT', 'EVENT_STARTING', 'SUPER_ADMIN_ASSIGNED', 'GROUP_DIB_FILLED', 'GROUP_DIB_JOINED', 'GROUP_DIB_LEFT', 'GROUP_DIB_PROMOTED', 'GROUP_DIB_PURCHASED', 'GROUP_DIB_CONTRIBUTION_CHANGED', 'GROUP_DIB_DEADLINE', 'NEW_MEMBER_JOINED', 'ITEM_CLAIMED', 'DIB_REVEALED', 'ITEM_PRICE_CHANGED')) not null, "priority" text check ("priority" in ('LOW', 'MEDIUM', 'HIGH')) not null default 'MEDIUM', "title" varchar(255) not null, "message" text not null, "recipient_count" int not null default 0, "metadata" jsonb null, "created_at" timestamptz not null, constraint "sent_notification_pkey" primary key ("id"));`);

    this.addSql(`alter table "sent_notification" add constraint "sent_notification_actor_id_foreign" foreign key ("actor_id") references "user" ("id") on update cascade;`);
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "sent_notification" cascade;`);
  }

}
