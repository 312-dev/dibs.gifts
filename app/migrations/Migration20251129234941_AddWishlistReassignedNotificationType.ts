import { Migration } from '@mikro-orm/migrations';

export class Migration20251129234941_AddWishlistReassignedNotificationType extends Migration {

  override async up(): Promise<void> {
    // Drop the old check constraint and add a new one with all notification types including WISHLIST types
    this.addSql(`alter table "notification" drop constraint if exists "notification_type_check";`);
    this.addSql(`alter table "notification" add constraint "notification_type_check" check ("type" in ('GROUP_INVITE', 'MAGIC_LINK', 'GROUP_DISBANDED', 'OFFLIST_IDEA_ADDED', 'ITEM_COMMENT', 'EVENT_STARTING', 'SUPER_ADMIN_ASSIGNED', 'GROUP_DIB_FILLED', 'GROUP_DIB_JOINED', 'GROUP_DIB_LEFT', 'GROUP_DIB_PROMOTED', 'GROUP_DIB_PURCHASED', 'GROUP_DIB_CONTRIBUTION_CHANGED', 'GROUP_DIB_DEADLINE', 'GROUP_DIB_PARTICIPANT_PAID', 'NEW_MEMBER_JOINED', 'ITEM_CLAIMED', 'DIB_REVEALED', 'ITEM_PRICE_CHANGED', 'WISHLIST_INVITE', 'WISHLIST_INVITE_ACCEPTED', 'WISHLIST_COLLABORATOR_ADDED', 'ITEM_EDITED', 'WISHLIST_REASSIGNED'));`);
  }

  override async down(): Promise<void> {
    // Revert to previous constraint (without WISHLIST_REASSIGNED)
    this.addSql(`alter table "notification" drop constraint if exists "notification_type_check";`);
    this.addSql(`alter table "notification" add constraint "notification_type_check" check ("type" in ('GROUP_INVITE', 'MAGIC_LINK', 'GROUP_DISBANDED', 'OFFLIST_IDEA_ADDED', 'ITEM_COMMENT', 'EVENT_STARTING', 'SUPER_ADMIN_ASSIGNED', 'GROUP_DIB_FILLED', 'GROUP_DIB_JOINED', 'GROUP_DIB_LEFT', 'GROUP_DIB_PROMOTED', 'GROUP_DIB_PURCHASED', 'GROUP_DIB_CONTRIBUTION_CHANGED', 'GROUP_DIB_DEADLINE', 'GROUP_DIB_PARTICIPANT_PAID', 'NEW_MEMBER_JOINED', 'ITEM_CLAIMED', 'DIB_REVEALED', 'ITEM_PRICE_CHANGED'));`);
  }

}
