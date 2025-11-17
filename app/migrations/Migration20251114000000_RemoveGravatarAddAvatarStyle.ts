import { Migration } from '@mikro-orm/migrations';

export class Migration20251114000000_RemoveGravatarAddAvatarStyle extends Migration {
  async up(): Promise<void> {
    // Remove Gravatar-related columns
    this.addSql('alter table "user" drop column if exists "gravatar_url";');
    this.addSql('alter table "user" drop column if exists "remove_gravatar";');
    this.addSql('alter table "user" drop column if exists "random_avatar_url";');

    // Add avatar_style column with default value
    this.addSql(
      `alter table "user" add column "avatar_style" varchar(50) not null default 'thumbs';`
    );

    // Add check constraint for valid avatar styles
    this.addSql(
      `alter table "user" add constraint "user_avatar_style_check" check ("avatar_style" in ('thumbs', 'avataaars', 'bottts', 'lorelei'));`
    );
  }

  async down(): Promise<void> {
    // Restore Gravatar columns
    this.addSql('alter table "user" add column "gravatar_url" varchar(255);');
    this.addSql('alter table "user" add column "remove_gravatar" boolean not null default false;');
    this.addSql('alter table "user" add column "random_avatar_url" varchar(255);');

    // Remove avatar_style column and constraint
    this.addSql('alter table "user" drop constraint if exists "user_avatar_style_check";');
    this.addSql('alter table "user" drop column if exists "avatar_style";');
  }
}
