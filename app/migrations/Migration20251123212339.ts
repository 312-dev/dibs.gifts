import { Migration } from '@mikro-orm/migrations';

export class Migration20251123212339 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`alter table "user" add column "payment_methods" jsonb null, add column "email_preferences" jsonb null;`);

    this.addSql(`alter table "dib" add column "contribution_amount" numeric(10,2) null, add column "participant_purchased" boolean not null default false, add column "participant_purchased_at" timestamptz null, add column "participant_settled" boolean not null default false, add column "participant_settled_at" timestamptz null, add column "allow_flexible_contributions" boolean not null default false, add column "deadline" timestamptz null;`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "user" drop column "payment_methods", drop column "email_preferences";`);

    this.addSql(`alter table "dib" drop column "contribution_amount", drop column "participant_purchased", drop column "participant_purchased_at", drop column "participant_settled", drop column "participant_settled_at", drop column "allow_flexible_contributions", drop column "deadline";`);
  }

}
