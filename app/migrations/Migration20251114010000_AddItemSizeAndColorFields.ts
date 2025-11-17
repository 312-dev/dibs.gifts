import { Migration } from '@mikro-orm/migrations';

export class Migration20251114010000_AddItemSizeAndColorFields extends Migration {
  async up(): Promise<void> {
    // Add size column (nullable string)
    this.addSql('alter table "item" add column "size" varchar(255) null;');

    // Add color column (nullable string)
    this.addSql('alter table "item" add column "color" varchar(255) null;');
  }

  async down(): Promise<void> {
    // Remove size column
    this.addSql('alter table "item" drop column if exists "size";');

    // Remove color column
    this.addSql('alter table "item" drop column if exists "color";');
  }
}
