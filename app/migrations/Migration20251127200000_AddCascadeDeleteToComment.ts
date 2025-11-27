import { Migration } from '@mikro-orm/migrations';

export class Migration20251127200000_AddCascadeDeleteToComment extends Migration {

  override async up(): Promise<void> {
    // Drop the existing foreign key constraint on comment.item_id
    this.addSql(`alter table "comment" drop constraint "comment_item_id_foreign";`);

    // Add it back with ON DELETE CASCADE
    this.addSql(`alter table "comment" add constraint "comment_item_id_foreign" foreign key ("item_id") references "item" ("id") on update cascade on delete cascade;`);
  }

  override async down(): Promise<void> {
    // Drop the cascade delete constraint
    this.addSql(`alter table "comment" drop constraint "comment_item_id_foreign";`);

    // Add it back without ON DELETE CASCADE
    this.addSql(`alter table "comment" add constraint "comment_item_id_foreign" foreign key ("item_id") references "item" ("id") on update cascade;`);
  }

}
