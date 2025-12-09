import { Migration } from '@mikro-orm/migrations';

export class Migration20251208000000_IncreaseItemNameLength extends Migration {

  override async up(): Promise<void> {
    // Increase item name column from varchar(255) to varchar(500)
    this.addSql(`alter table "item" alter column "name" type varchar(500) using "name"::varchar(500);`);
  }

  override async down(): Promise<void> {
    // Revert back to varchar(255) - note: this may truncate data
    this.addSql(`alter table "item" alter column "name" type varchar(255) using "name"::varchar(255);`);
  }

}
