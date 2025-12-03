import { Migration } from '@mikro-orm/migrations';

export class Migration20251124161500_IncreaseUrlColumnLength extends Migration {

  override async up(): Promise<void> {
    // Change url and thumbnailUrl columns from varchar(255) to text to support long URLs
    this.addSql(`alter table "item" alter column "url" type text using "url"::text;`);
    this.addSql(`alter table "item" alter column "thumbnail_url" type text using "thumbnail_url"::text;`);
  }

  override async down(): Promise<void> {
    // Revert back to varchar(255) - note: this may truncate data
    this.addSql(`alter table "item" alter column "url" type varchar(255) using "url"::varchar(255);`);
    this.addSql(`alter table "item" alter column "thumbnail_url" type varchar(255) using "thumbnail_url"::varchar(255);`);
  }

}
