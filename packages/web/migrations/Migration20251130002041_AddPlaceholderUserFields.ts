import { Migration } from '@mikro-orm/migrations';

export class Migration20251130002041_AddPlaceholderUserFields extends Migration {

  override async up(): Promise<void> {
    // Add placeholder user fields to user table
    this.addSql(`alter table "user" add column "is_placeholder" boolean not null default false;`);
    this.addSql(`alter table "user" add column "placeholder_created_at" timestamptz null;`);

    // Create index on is_placeholder for efficient queries
    this.addSql(`create index "user_is_placeholder_index" on "user" ("is_placeholder");`);
  }

  override async down(): Promise<void> {
    // Drop index and columns
    this.addSql(`drop index if exists "user_is_placeholder_index";`);
    this.addSql(`alter table "user" drop column "is_placeholder";`);
    this.addSql(`alter table "user" drop column "placeholder_created_at";`);
  }

}
