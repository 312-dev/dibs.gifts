import { Migration } from '@mikro-orm/migrations';

export class Migration20251207000000_ConvertSharedListGiftIdeasToItems extends Migration {

  override async up(): Promise<void> {
    // For SINGLE_SHARED_LIST events, GIFT_IDEA items should be regular ITEM items
    // since non-recipients can add items like owners, not as off-list ideas.
    //
    // This migration:
    // 1. Deletes the auto-created dibs on GIFT_IDEA items in shared event lists
    // 2. Converts the items from GIFT_IDEA to ITEM type
    // 3. Resets the gift idea specific fields

    // First, delete the auto-created dibs on these GIFT_IDEA items
    // (When someone adds an off-list idea, a dib is auto-created for them)
    this.addSql(`
      DELETE FROM "dib"
      WHERE "item_id" IN (
        SELECT i.id FROM "item" i
        INNER JOIN "wishlist" w ON i."wishlist_id" = w.id
        INNER JOIN "event" e ON w."event_id" = e.id
        WHERE i.type = 'GIFT_IDEA'
          AND e.list_mode = 'SINGLE_SHARED_LIST'
      );
    `);

    // Now convert the items from GIFT_IDEA to regular ITEM
    // and reset the gift idea specific fields
    this.addSql(`
      UPDATE "item"
      SET
        type = 'ITEM',
        visible_to_group = true,
        allow_group_dibs = false
      WHERE id IN (
        SELECT i.id FROM "item" i
        INNER JOIN "wishlist" w ON i."wishlist_id" = w.id
        INNER JOIN "event" e ON w."event_id" = e.id
        WHERE i.type = 'GIFT_IDEA'
          AND e.list_mode = 'SINGLE_SHARED_LIST'
      );
    `);
  }

  override async down(): Promise<void> {
    // This migration cannot be fully reversed since dibs were deleted
    // and we don't know which items were originally GIFT_IDEAs.
    // No-op for down migration.
  }

}
