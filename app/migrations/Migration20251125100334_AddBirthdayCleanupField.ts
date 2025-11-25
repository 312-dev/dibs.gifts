import { Migration } from '@mikro-orm/migrations';

export class Migration20251125100334_AddBirthdayCleanupField extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "wishlist" add column "last_birthday_cleanup" timestamptz null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "wishlist" drop column "last_birthday_cleanup";`);
  }

}
