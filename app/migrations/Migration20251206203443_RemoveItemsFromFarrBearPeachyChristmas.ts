import { Migration } from '@mikro-orm/migrations';

export class Migration20251206203443_RemoveItemsFromFarrBearPeachyChristmas extends Migration {

  override async up(): Promise<void> {
    // Delete all items from the single shared list wishlist for "FarrBear & Peachy Christmas" event
    // Using TRIM to handle any trailing/leading whitespace in the event name

    // First, delete any dibs on these items (due to foreign key constraints)
    this.addSql(`
      DELETE FROM "dib"
      WHERE "item_id" IN (
        SELECT i.id FROM "item" i
        INNER JOIN "wishlist" w ON i."wishlist_id" = w.id
        INNER JOIN "event" e ON w."event_id" = e.id
        WHERE TRIM(e.name) = 'FarrBear & Peachy Christmas'
          AND e.list_mode = 'SINGLE_SHARED_LIST'
      );
    `);

    // Delete any comments on these items
    this.addSql(`
      DELETE FROM "comment"
      WHERE "item_id" IN (
        SELECT i.id FROM "item" i
        INNER JOIN "wishlist" w ON i."wishlist_id" = w.id
        INNER JOIN "event" e ON w."event_id" = e.id
        WHERE TRIM(e.name) = 'FarrBear & Peachy Christmas'
          AND e.list_mode = 'SINGLE_SHARED_LIST'
      );
    `);

    // Delete any reactions on these items
    this.addSql(`
      DELETE FROM "reaction"
      WHERE "item_id" IN (
        SELECT i.id FROM "item" i
        INNER JOIN "wishlist" w ON i."wishlist_id" = w.id
        INNER JOIN "event" e ON w."event_id" = e.id
        WHERE TRIM(e.name) = 'FarrBear & Peachy Christmas'
          AND e.list_mode = 'SINGLE_SHARED_LIST'
      );
    `);

    // Now delete the items themselves
    this.addSql(`
      DELETE FROM "item"
      WHERE "wishlist_id" IN (
        SELECT w.id FROM "wishlist" w
        INNER JOIN "event" e ON w."event_id" = e.id
        WHERE TRIM(e.name) = 'FarrBear & Peachy Christmas'
          AND e.list_mode = 'SINGLE_SHARED_LIST'
      );
    `);
  }

  override async down(): Promise<void> {
    // Cannot restore deleted items - this is a one-way migration
    // No-op for down migration
  }

}
