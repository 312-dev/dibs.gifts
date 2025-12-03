import { Migration } from '@mikro-orm/migrations';

export class Migration20251127150000_AddInviteLastSentAt extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `alter table "group_invite" add column if not exists "last_sent_at" timestamptz null;`
    );

    // Set lastSentAt to createdAt for existing email invites
    this.addSql(
      `update "group_invite" set "last_sent_at" = "created_at" where "type" = 'EMAIL' and "last_sent_at" is null;`
    );
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "group_invite" drop column if exists "last_sent_at";`);
  }
}
