import { Migration } from '@mikro-orm/migrations';

export class Migration20251126072700_AddCascadeDeleteToCommentRead extends Migration {

  override async up(): Promise<void> {
    // Drop the existing foreign key constraint
    this.addSql(`alter table "comment_read" drop constraint "comment_read_item_id_foreign";`);

    // Add it back with ON DELETE CASCADE
    this.addSql(`alter table "comment_read" add constraint "comment_read_item_id_foreign" foreign key ("item_id") references "item" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    // Drop the cascade delete constraint
    this.addSql(`alter table "comment_read" drop constraint "comment_read_item_id_foreign";`);

    // Add it back without ON DELETE CASCADE
    this.addSql(`alter table "comment_read" add constraint "comment_read_item_id_foreign" foreign key ("item_id") references "item" ("id") on update cascade;`);
  }

}
