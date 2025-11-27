import { Migration } from '@mikro-orm/migrations';

export class Migration20251127100000_AddPushSubscription extends Migration {
  async up(): Promise<void> {
    this.addSql(`
      CREATE TABLE push_subscription (
        id UUID PRIMARY KEY,
        user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
        endpoint TEXT NOT NULL,
        p256dh TEXT NOT NULL,
        auth TEXT NOT NULL,
        user_agent TEXT,
        device_name VARCHAR(255),
        is_active BOOLEAN DEFAULT true,
        last_used_at TIMESTAMP DEFAULT NOW(),
        created_at TIMESTAMP DEFAULT NOW(),
        UNIQUE(user_id, endpoint)
      );
    `);

    this.addSql('CREATE INDEX idx_push_subscription_user_active ON push_subscription(user_id, is_active);');
  }

  async down(): Promise<void> {
    this.addSql('DROP TABLE IF EXISTS push_subscription;');
  }
}
