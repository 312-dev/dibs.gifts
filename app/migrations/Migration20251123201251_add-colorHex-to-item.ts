import { Migration } from '@mikro-orm/migrations';

export class Migration20251123201251 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "item" add column "color_hex" varchar(255) null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "item" drop column "color_hex";`);
  }

}
