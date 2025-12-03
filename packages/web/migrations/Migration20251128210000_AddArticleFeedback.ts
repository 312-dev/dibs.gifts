import { Migration } from '@mikro-orm/migrations';

export class Migration20251128210000_AddArticleFeedback extends Migration {
  async up(): Promise<void> {
    this.addSql(`
      CREATE TABLE article_feedback (
        id UUID PRIMARY KEY,
        article_slug VARCHAR(255) NOT NULL,
        helpful BOOLEAN NOT NULL,
        feedback TEXT,
        user_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
        session_id VARCHAR(255),
        created_at TIMESTAMP DEFAULT NOW()
      );
    `);

    this.addSql('CREATE INDEX idx_article_feedback_slug ON article_feedback(article_slug);');
    this.addSql('CREATE INDEX idx_article_feedback_created ON article_feedback(created_at);');
  }

  async down(): Promise<void> {
    this.addSql('DROP TABLE IF EXISTS article_feedback;');
  }
}
