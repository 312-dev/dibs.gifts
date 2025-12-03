import { Migration } from '@mikro-orm/migrations';

export class Migration20251123180449_AddAccountDeletionFields extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "user" add column "deleted_at" timestamptz null, add column "deletion_scheduled_for" timestamptz null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "user" drop column "deleted_at", drop column "deletion_scheduled_for";`);
  }

}
