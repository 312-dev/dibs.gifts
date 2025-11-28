import { Migration } from '@mikro-orm/migrations';

/**
 * Clean up orphaned ITEM_CLAIMED notifications and audit logs.
 *
 * Previously, when a dib was undone or a group dib was disbanded, the notifications
 * were not removed. This migration cleans up notifications where:
 * 1. The notification is of type ITEM_CLAIMED
 * 2. The referenced item no longer has a dib from the actor (actorId in metadata)
 *
 * This is a data cleanup migration - it removes stale notification data.
 */
export class Migration20251128900000_CleanupOrphanedDibNotifications extends Migration {
  override async up(): Promise<void> {
    // Delete ITEM_CLAIMED notifications where the dib no longer exists
    // The notification metadata contains itemId and actorId
    // We check if there's still a dib for that item by that user
    this.addSql(`
      DELETE FROM notification n
      WHERE n.type = 'ITEM_CLAIMED'
        AND n.metadata IS NOT NULL
        AND n.metadata->>'itemId' IS NOT NULL
        AND n.metadata->>'actorId' IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM dib d
          WHERE d.item_id::text = n.metadata->>'itemId'
            AND d.user_id::text = n.metadata->>'actorId'
        )
    `);

    // Delete ITEM_CLAIMED audit log entries (sent_notification) where the dib no longer exists
    this.addSql(`
      DELETE FROM sent_notification sn
      WHERE sn.type = 'ITEM_CLAIMED'
        AND sn.metadata IS NOT NULL
        AND sn.metadata->>'itemId' IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM dib d
          WHERE d.item_id::text = sn.metadata->>'itemId'
            AND d.user_id::text = sn.actor_id::text
        )
    `);
  }

  override async down(): Promise<void> {
    // This is a data cleanup migration - we cannot restore deleted notifications
    // The down migration is intentionally empty
  }
}
