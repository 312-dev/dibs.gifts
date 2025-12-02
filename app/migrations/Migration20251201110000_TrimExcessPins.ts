import { Migration } from '@mikro-orm/migrations';

export class Migration20251201110000_TrimExcessPins extends Migration {

  override async up(): Promise<void> {
    // Delete pinned pages beyond the 4th for each user (keeping the first 4 by sort_order)
    // This uses a CTE to identify pins to delete
    this.addSql(`
      DELETE FROM pinned_page
      WHERE id IN (
        SELECT id FROM (
          SELECT id, ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY sort_order ASC, created_at ASC) as rn
          FROM pinned_page
        ) ranked
        WHERE rn > 4
      );
    `);
  }

  override async down(): Promise<void> {
    // Cannot restore deleted pins
  }

}
