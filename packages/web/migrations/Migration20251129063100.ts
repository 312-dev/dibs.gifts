import { Migration } from '@mikro-orm/migrations';

export class Migration20251129063100 extends Migration {
  override async up(): Promise<void> {
    // Drop the lastBirthdayCleanup column - no longer needed since birthday wishlist
    // cleanup is now handled by allowing users to delete dibbed items after the
    // event/birthday date has passed, rather than via a cron job.
    this.addSql(`alter table "wishlist" drop column if exists "last_birthday_cleanup";`);
  }

  override async down(): Promise<void> {
    // Re-add the column if we need to rollback
    this.addSql(`alter table "wishlist" add column "last_birthday_cleanup" timestamptz null;`);
  }
}
