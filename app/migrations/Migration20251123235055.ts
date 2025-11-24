import { Migration } from '@mikro-orm/migrations';

export class Migration20251123235055 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "comment" add column "reply_to_user_id" uuid null;`);
    this.addSql(`alter table "comment" add constraint "comment_reply_to_user_id_foreign" foreign key ("reply_to_user_id") references "user" ("id") on update cascade on delete set null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "comment" drop constraint "comment_reply_to_user_id_foreign";`);

    this.addSql(`alter table "comment" drop column "reply_to_user_id";`);
  }

}
