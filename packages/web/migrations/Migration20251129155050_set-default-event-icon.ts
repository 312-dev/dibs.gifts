import { Migration } from '@mikro-orm/migrations';

export class Migration20251129155050_set_default_event_icon extends Migration {

  override async up(): Promise<void> {
    // Set default event icon to 🎁 for events that don't have an icon
    this.addSql(`UPDATE "event" SET "icon" = '🎁' WHERE "icon" IS NULL;`);
  }

  override async down(): Promise<void> {
    // Revert back to NULL for events that have the default icon
    // Note: This will set ALL 🎁 icons to NULL, not just the ones we set in up()
    this.addSql(`UPDATE "event" SET "icon" = NULL WHERE "icon" = '🎁';`);
  }

}
