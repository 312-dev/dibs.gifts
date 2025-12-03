import { Migration } from '@mikro-orm/migrations';

/**
 * Migration to pin Groups, Wishlists, and Profile pages to the front of all users' pinned pages.
 * These become the default pinned navigation shortcuts, positioned at the beginning.
 */
export class Migration20251201100000_PinDefaultNavPages extends Migration {

  override async up(): Promise<void> {
    // Default pins to add for all users (in order: Groups, Wishlists, Profile)
    const defaultPins = [
      { path: '/groups', title: 'My Groups', sortOrder: -3 },
      { path: '/wishlists', title: 'My Wishlists', sortOrder: -2 },
      { path: '/account', title: 'My Profile', sortOrder: -1 },
    ];

    // Get all users
    const users = await this.execute(`SELECT id FROM "user"`);

    for (const user of users) {
      for (const pin of defaultPins) {
        // Check if this pin already exists for the user
        const existing = await this.execute(
          `SELECT id FROM pinned_page WHERE user_id = ? AND path = ?`,
          [user.id, pin.path]
        );

        if (existing.length > 0) {
          // Update existing pin to have negative sort order (moves to front)
          await this.execute(
            `UPDATE pinned_page SET sort_order = ? WHERE user_id = ? AND path = ?`,
            [pin.sortOrder, user.id, pin.path]
          );
        } else {
          // Insert new pin with negative sort order
          await this.execute(
            `INSERT INTO pinned_page (id, user_id, path, title, sort_order, created_at) VALUES (gen_random_uuid(), ?, ?, ?, ?, NOW())`,
            [user.id, pin.path, pin.title, pin.sortOrder]
          );
        }
      }
    }

    // Normalize sort orders for all users so they start from 0
    // This shifts all pins so Groups=0, Wishlists=1, Profile=2, then existing pins follow
    const allUsers = await this.execute(`SELECT DISTINCT user_id FROM pinned_page`);
    for (const userRow of allUsers) {
      const pins = await this.execute(
        `SELECT id FROM pinned_page WHERE user_id = ? ORDER BY sort_order ASC, created_at ASC`,
        [userRow.user_id]
      );
      for (let i = 0; i < pins.length; i++) {
        await this.execute(
          `UPDATE pinned_page SET sort_order = ? WHERE id = ?`,
          [i, pins[i].id]
        );
      }
    }
  }

  override async down(): Promise<void> {
    // Remove the default pins that were auto-added
    // Only remove if they were added by this migration (sortOrder was -3, -2, -1 before normalization)
    // Since we normalized, we'll remove the pins at paths /groups, /wishlists, /account
    // that have sortOrder 0, 1, 2 respectively

    // This is a best-effort rollback - if user manually reordered, this may remove user-added pins
    const defaultPaths = ['/groups', '/wishlists', '/account'];

    for (const path of defaultPaths) {
      await this.execute(
        `DELETE FROM pinned_page WHERE path = ? AND sort_order < 3`,
        [path]
      );
    }
  }

}
