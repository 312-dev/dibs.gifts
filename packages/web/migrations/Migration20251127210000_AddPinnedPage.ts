import { Migration } from '@mikro-orm/migrations';

export class Migration20251127210000_AddPinnedPage extends Migration {
  async up(): Promise<void> {
    this.addSql(`
      CREATE TABLE pinned_page (
        id UUID PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
        path VARCHAR(500) NOT NULL,
        title VARCHAR(255) NOT NULL,
        sort_order INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, path)
      );
    `);

    this.addSql('CREATE INDEX idx_pinned_page_user_sort ON pinned_page(user_id, sort_order);');
  }

  async down(): Promise<void> {
    this.addSql('DROP TABLE IF EXISTS pinned_page;');
  }
}
