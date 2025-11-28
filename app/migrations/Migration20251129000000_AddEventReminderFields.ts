import { Migration } from '@mikro-orm/migrations';

export class Migration20251129000000_AddEventReminderFields extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "event" add column "reminder_sent7days" boolean not null default false;`);
    this.addSql(`alter table "event" add column "reminder_sent1day" boolean not null default false;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "event" drop column "reminder_sent7days";`);
    this.addSql(`alter table "event" drop column "reminder_sent1day";`);
  }

}
