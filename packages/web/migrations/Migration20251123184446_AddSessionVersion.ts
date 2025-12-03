import { Migration } from '@mikro-orm/migrations';

export class Migration20251123184446_AddSessionVersion extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "user" add column "session_version" int not null default 0;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "user" drop column "session_version";`);
  }

}
