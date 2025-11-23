import { Migration } from '@mikro-orm/migrations';

export class Migration20251123174135_InitialSchema extends Migration {

  override async up(): Promise<void> {
    this.addSql(`create table "user" ("id" uuid not null, "email" varchar(255) not null, "display_name" varchar(255) not null, "birth_date" date not null, "shipping_address" jsonb not null, "custom_avatar_url" varchar(255) null, "original_avatar_url" varchar(255) null, "generated_avatar_url" varchar(255) null, "avatar_style" varchar(255) not null default 'thumbs', "avatar_seed" varchar(255) null, "theme_preference" varchar(255) not null default 'system', "gift_preferences" text null, "allow_offlist_ideas" boolean not null default true, "has_completed_onboarding" boolean not null default false, "show_age" boolean not null default false, "notification_preferences" jsonb null, "spend_limits" jsonb null, "home_page_preference" jsonb null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "email_verified" timestamptz null, "password_hash" text null, "bookmarklet_token" varchar(255) null, "bookmarklet_token_created_at" timestamptz null, "privacy_consent_timestamp" timestamptz null, "email_consent_timestamp" timestamptz null, constraint "user_pkey" primary key ("id"));`);
    this.addSql(`alter table "user" add constraint "user_email_unique" unique ("email");`);

    this.addSql(`create table "session" ("id" serial primary key, "session_token" varchar(255) not null, "user_id" uuid not null, "expires" timestamptz not null);`);
    this.addSql(`alter table "session" add constraint "session_session_token_unique" unique ("session_token");`);

    this.addSql(`create table "password_reset_request" ("id" uuid not null, "user_id" uuid not null, "token" varchar(255) not null, "expires_at" timestamptz not null, "is_used" boolean not null default false, "created_at" timestamptz not null, constraint "password_reset_request_pkey" primary key ("id"));`);

    this.addSql(`create table "notification" ("id" uuid not null, "user_id" uuid not null, "type" text check ("type" in ('GROUP_INVITE', 'MAGIC_LINK', 'GROUP_DISBANDED', 'OFFLIST_IDEA_ADDED', 'ITEM_COMMENT', 'EVENT_STARTING', 'SUPER_ADMIN_ASSIGNED', 'GROUP_DIB_FILLED', 'GROUP_DIB_JOINED', 'NEW_MEMBER_JOINED', 'ITEM_CLAIMED', 'DIB_REVEALED')) not null, "priority" text check ("priority" in ('LOW', 'MEDIUM', 'HIGH')) not null default 'MEDIUM', "title" varchar(255) not null, "message" text not null, "metadata" jsonb null, "is_read" boolean not null default false, "email_sent" boolean not null default false, "push_sent" boolean not null default false, "created_at" timestamptz not null, "read_at" timestamptz null, constraint "notification_pkey" primary key ("id"));`);

    this.addSql(`create table "group" ("id" uuid not null, "name" varchar(255) not null, "description" text null, "avatar_url" varchar(255) null, "banner_url" varchar(255) null, "banner_original_url" varchar(255) null, "banner_position" jsonb null, "banner_height_percent" int null, "shipping_address" jsonb null, "settings" jsonb not null, "super_admin_id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, constraint "group_pkey" primary key ("id"));`);

    this.addSql(`create table "group_membership" ("id" uuid not null, "user_id" uuid not null, "group_id" uuid not null, "role" text check ("role" in ('ADMIN', 'MEMBER')) not null default 'MEMBER', "per_group_display_name" varchar(255) null, "per_group_avatar_url" varchar(255) null, "joined_at" timestamptz not null, constraint "group_membership_pkey" primary key ("id"));`);

    this.addSql(`create table "group_invite" ("id" uuid not null, "group_id" uuid not null, "token" varchar(255) not null, "type" text check ("type" in ('CODE', 'LINK', 'EMAIL')) not null, "created_by_id" uuid not null, "email_invited_user" varchar(255) null, "used_count" int not null default 0, "max_uses" int null, "expires_at" timestamptz not null, "is_active" boolean not null default true, "created_at" timestamptz not null, "last_used_at" timestamptz null, constraint "group_invite_pkey" primary key ("id"));`);

    this.addSql(`create table "group_block" ("id" uuid not null, "group_id" uuid not null, "blocked_user_id" uuid not null, "blocked_by_id" uuid not null, "created_at" timestamptz not null, constraint "group_block_pkey" primary key ("id"));`);

    this.addSql(`create table "event" ("id" uuid not null, "group_id" uuid not null, "name" varchar(255) not null, "description" varchar(255) null, "icon" varchar(255) null, "start_date" date not null, "end_date" date null, "banner_url" varchar(255) null, "banner_original_url" varchar(255) null, "banner_position" jsonb null, "membership_mode" text check ("membership_mode" in ('ALL_MEMBERS', 'SELECTED_USERS')) not null default 'ALL_MEMBERS', "is_active" boolean not null default true, "show_spending_ratio_bar" boolean not null default false, "confetti_style" text check ("confetti_style" in ('none', 'confetti-pink', 'confetti-blue', 'confetti-multi', 'snowfall', 'leaves')) not null default 'confetti-multi', "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, constraint "event_pkey" primary key ("id"));`);

    this.addSql(`create table "email_change_request" ("id" uuid not null, "user_id" uuid not null, "new_email" varchar(255) not null, "token" varchar(255) not null, "expires_at" timestamptz not null, "is_used" boolean not null default false, "created_at" timestamptz not null, constraint "email_change_request_pkey" primary key ("id"));`);

    this.addSql(`create table "account" ("id" serial primary key, "user_id" uuid not null, "type" varchar(255) not null, "provider" varchar(255) not null, "provider_account_id" varchar(255) not null, "refresh_token" text null, "access_token" text null, "expires_at" bigint null, "token_type" text null, "scope" text null, "id_token" text null, "session_state" text null);`);
    this.addSql(`alter table "account" add constraint "account_provider_provider_account_id_unique" unique ("provider", "provider_account_id");`);

    this.addSql(`create table "verification_token" ("identifier" varchar(255) not null, "token" varchar(255) not null, "expires" timestamptz not null, constraint "verification_token_pkey" primary key ("identifier", "token"));`);

    this.addSql(`create table "wishlist" ("id" uuid not null, "owner_id" uuid not null, "event_id" uuid null, "type" text check ("type" in ('BIRTHDAY', 'CUSTOM', 'EVENT')) not null, "name" varchar(255) not null, "description" text null, "visibility" text check ("visibility" in ('PRIVATE', 'PUBLIC', 'SPECIFIC_GROUPS', 'ALL_MY_GROUPS', 'GROUPS_AND_LINK')) not null default 'ALL_MY_GROUPS', "shared_with_group_ids" text[] null, "share_token" varchar(255) null, "status" text check ("status" in ('ACTIVE', 'ARCHIVED')) not null default 'ACTIVE', "settings" jsonb not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "archived_at" timestamptz null, constraint "wishlist_pkey" primary key ("id"));`);

    this.addSql(`create table "item" ("id" uuid not null, "wishlist_id" uuid not null, "added_by_user_id" uuid null, "assigned_to_id" uuid null, "name" varchar(255) not null, "notes" text null, "url" varchar(255) null, "price" numeric(10,2) null, "quantity" int not null default 1, "priority" text check ("priority" in ('LOW', 'MEDIUM', 'HIGH')) not null default 'MEDIUM', "thumbnail_url" varchar(255) null, "size" varchar(255) null, "color" varchar(255) null, "sort_order" int not null default 0, "allow_group_dibs" boolean not null default false, "ship_directly_to_owner" boolean not null default false, "view_count" int not null default 0, "created_at" timestamptz not null, "updated_at" timestamptz not null, constraint "item_pkey" primary key ("id"));`);

    this.addSql(`create table "reaction" ("id" uuid not null, "item_id" uuid not null, "user_id" uuid not null, "group_id" uuid not null, "emoji" varchar(255) not null, "created_at" timestamptz not null, constraint "reaction_pkey" primary key ("id"));`);

    this.addSql(`create table "comment_read" ("id" uuid not null, "item_id" uuid not null, "user_id" uuid not null, "group_id" uuid not null, "last_read_at" timestamptz not null, constraint "comment_read_pkey" primary key ("id"));`);
    this.addSql(`alter table "comment_read" add constraint "comment_read_item_id_user_id_group_id_unique" unique ("item_id", "user_id", "group_id");`);

    this.addSql(`create table "comment" ("id" uuid not null, "item_id" uuid not null, "user_id" uuid not null, "group_id" uuid not null, "content" text not null, "visible_to_owner" boolean not null default false, "parent_comment_id" uuid null, "created_at" timestamptz not null, "updated_at" timestamptz not null, constraint "comment_pkey" primary key ("id"));`);

    this.addSql(`create table "gift_idea" ("id" uuid not null, "wishlist_id" uuid not null, "added_by_user_id" uuid not null, "name" varchar(255) not null, "notes" text null, "url" varchar(255) null, "price" numeric(10,2) null, "quantity" int not null default 1, "thumbnail_url" varchar(255) null, "visible_to_group" boolean not null default false, "allow_group_dibs" boolean not null default false, "created_at" timestamptz not null, "updated_at" timestamptz not null, constraint "gift_idea_pkey" primary key ("id"));`);

    this.addSql(`create table "dib" ("id" uuid not null, "item_id" uuid null, "gift_idea_id" uuid null, "user_id" uuid not null, "group_id" uuid null, "type" text check ("type" in ('INDIVIDUAL', 'GROUP_INITIATOR', 'GROUP_PARTICIPANT')) not null default 'INDIVIDUAL', "group_dib_id" varchar(255) null, "target_participants" int null, "is_anonymous_to_outsiders" boolean not null default true, "quantity" int not null default 1, "created_at" timestamptz not null, "purchased" boolean not null default false, "purchased_at" timestamptz null, constraint "dib_pkey" primary key ("id"));`);

    this.addSql(`alter table "session" add constraint "session_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade;`);

    this.addSql(`alter table "password_reset_request" add constraint "password_reset_request_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade;`);

    this.addSql(`alter table "notification" add constraint "notification_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade;`);

    this.addSql(`alter table "group" add constraint "group_super_admin_id_foreign" foreign key ("super_admin_id") references "user" ("id") on update cascade;`);

    this.addSql(`alter table "group_membership" add constraint "group_membership_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade;`);
    this.addSql(`alter table "group_membership" add constraint "group_membership_group_id_foreign" foreign key ("group_id") references "group" ("id") on update cascade;`);

    this.addSql(`alter table "group_invite" add constraint "group_invite_group_id_foreign" foreign key ("group_id") references "group" ("id") on update cascade;`);
    this.addSql(`alter table "group_invite" add constraint "group_invite_created_by_id_foreign" foreign key ("created_by_id") references "user" ("id") on update cascade;`);

    this.addSql(`alter table "group_block" add constraint "group_block_group_id_foreign" foreign key ("group_id") references "group" ("id") on update cascade;`);
    this.addSql(`alter table "group_block" add constraint "group_block_blocked_user_id_foreign" foreign key ("blocked_user_id") references "user" ("id") on update cascade;`);
    this.addSql(`alter table "group_block" add constraint "group_block_blocked_by_id_foreign" foreign key ("blocked_by_id") references "user" ("id") on update cascade;`);

    this.addSql(`alter table "event" add constraint "event_group_id_foreign" foreign key ("group_id") references "group" ("id") on update cascade;`);

    this.addSql(`alter table "email_change_request" add constraint "email_change_request_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade;`);

    this.addSql(`alter table "account" add constraint "account_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade;`);

    this.addSql(`alter table "wishlist" add constraint "wishlist_owner_id_foreign" foreign key ("owner_id") references "user" ("id") on update cascade;`);
    this.addSql(`alter table "wishlist" add constraint "wishlist_event_id_foreign" foreign key ("event_id") references "event" ("id") on update cascade on delete set null;`);

    this.addSql(`alter table "item" add constraint "item_wishlist_id_foreign" foreign key ("wishlist_id") references "wishlist" ("id") on update cascade;`);
    this.addSql(`alter table "item" add constraint "item_added_by_user_id_foreign" foreign key ("added_by_user_id") references "user" ("id") on update cascade on delete set null;`);
    this.addSql(`alter table "item" add constraint "item_assigned_to_id_foreign" foreign key ("assigned_to_id") references "user" ("id") on update cascade on delete set null;`);

    this.addSql(`alter table "reaction" add constraint "reaction_item_id_foreign" foreign key ("item_id") references "item" ("id") on update cascade;`);
    this.addSql(`alter table "reaction" add constraint "reaction_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade;`);
    this.addSql(`alter table "reaction" add constraint "reaction_group_id_foreign" foreign key ("group_id") references "group" ("id") on update cascade;`);

    this.addSql(`alter table "comment_read" add constraint "comment_read_item_id_foreign" foreign key ("item_id") references "item" ("id") on update cascade;`);
    this.addSql(`alter table "comment_read" add constraint "comment_read_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade;`);
    this.addSql(`alter table "comment_read" add constraint "comment_read_group_id_foreign" foreign key ("group_id") references "group" ("id") on update cascade;`);

    this.addSql(`alter table "comment" add constraint "comment_item_id_foreign" foreign key ("item_id") references "item" ("id") on update cascade;`);
    this.addSql(`alter table "comment" add constraint "comment_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade;`);
    this.addSql(`alter table "comment" add constraint "comment_group_id_foreign" foreign key ("group_id") references "group" ("id") on update cascade;`);
    this.addSql(`alter table "comment" add constraint "comment_parent_comment_id_foreign" foreign key ("parent_comment_id") references "comment" ("id") on update cascade on delete set null;`);

    this.addSql(`alter table "gift_idea" add constraint "gift_idea_wishlist_id_foreign" foreign key ("wishlist_id") references "wishlist" ("id") on update cascade;`);
    this.addSql(`alter table "gift_idea" add constraint "gift_idea_added_by_user_id_foreign" foreign key ("added_by_user_id") references "user" ("id") on update cascade;`);

    this.addSql(`alter table "dib" add constraint "dib_item_id_foreign" foreign key ("item_id") references "item" ("id") on update cascade on delete set null;`);
    this.addSql(`alter table "dib" add constraint "dib_gift_idea_id_foreign" foreign key ("gift_idea_id") references "gift_idea" ("id") on update cascade on delete set null;`);
    this.addSql(`alter table "dib" add constraint "dib_user_id_foreign" foreign key ("user_id") references "user" ("id") on update cascade;`);
    this.addSql(`alter table "dib" add constraint "dib_group_id_foreign" foreign key ("group_id") references "group" ("id") on update cascade on delete set null;`);
  }

}
