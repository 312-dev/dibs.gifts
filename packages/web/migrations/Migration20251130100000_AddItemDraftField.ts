import { Migration } from '@mikro-orm/migrations';

export class Migration20251130100000_AddItemDraftField extends Migration {

  override async up(): Promise<void> {
    // Add isDraft field to item table
    this.addSql(`alter table "item" add column "is_draft" boolean not null default false;`);

    // Create index on is_draft for efficient queries
    this.addSql(`create index "item_is_draft_index" on "item" ("is_draft");`);
  }

  override async down(): Promise<void> {
    // Drop index and column
    this.addSql(`drop index if exists "item_is_draft_index";`);
    this.addSql(`alter table "item" drop column "is_draft";`);
  }

}
