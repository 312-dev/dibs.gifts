import { Migration } from '@mikro-orm/migrations';

export class Migration20251128300000_AddMissingIndexes extends Migration {
  override async up(): Promise<void> {
    // ============================================
    // Wishlist indexes
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "wishlist_owner_id_idx" ON "wishlist" ("owner_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "wishlist_status_idx" ON "wishlist" ("status")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "wishlist_event_id_idx" ON "wishlist" ("event_id")`);

    // ============================================
    // Event indexes
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "event_group_id_idx" ON "event" ("group_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "event_is_active_idx" ON "event" ("is_active")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "event_start_date_idx" ON "event" ("start_date")`);

    // ============================================
    // Comment indexes
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "comment_item_id_idx" ON "comment" ("item_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "comment_created_at_idx" ON "comment" ("created_at")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "comment_user_id_idx" ON "comment" ("user_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "comment_group_id_idx" ON "comment" ("group_id")`);

    // ============================================
    // Group indexes
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "group_super_admin_id_idx" ON "group" ("super_admin_id")`);

    // ============================================
    // Dib indexes (some already exist, adding missing ones)
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "dib_group_id_idx" ON "dib" ("group_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "dib_purchased_idx" ON "dib" ("purchased")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "dib_deadline_idx" ON "dib" ("deadline")`);

    // ============================================
    // GroupInvite indexes
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "group_invite_group_id_idx" ON "group_invite" ("group_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "group_invite_is_active_idx" ON "group_invite" ("is_active")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "group_invite_expires_at_idx" ON "group_invite" ("expires_at")`);
    // Token should be unique - clean up duplicates first (keep most recent)
    this.addSql(`
      DELETE FROM "group_invite" a USING "group_invite" b
      WHERE a.id < b.id AND a.token = b.token
    `);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "group_invite_token_unique_idx" ON "group_invite" ("token")`);

    // ============================================
    // PasswordResetRequest indexes
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "password_reset_request_user_id_idx" ON "password_reset_request" ("user_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "password_reset_request_is_used_idx" ON "password_reset_request" ("is_used")`);
    // Token should be unique - clean up duplicates first (keep most recent)
    this.addSql(`
      DELETE FROM "password_reset_request" a USING "password_reset_request" b
      WHERE a.id < b.id AND a.token = b.token
    `);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "password_reset_request_token_unique_idx" ON "password_reset_request" ("token")`);

    // ============================================
    // EmailChangeRequest indexes
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "email_change_request_user_id_idx" ON "email_change_request" ("user_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "email_change_request_is_used_idx" ON "email_change_request" ("is_used")`);
    // Token should be unique - clean up duplicates first (keep most recent)
    this.addSql(`
      DELETE FROM "email_change_request" a USING "email_change_request" b
      WHERE a.id < b.id AND a.token = b.token
    `);
    this.addSql(`CREATE UNIQUE INDEX IF NOT EXISTS "email_change_request_token_unique_idx" ON "email_change_request" ("token")`);
  }

  override async down(): Promise<void> {
    // Drop all indexes in reverse order
    this.addSql(`DROP INDEX IF EXISTS "email_change_request_token_unique_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "email_change_request_is_used_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "email_change_request_user_id_idx"`);

    this.addSql(`DROP INDEX IF EXISTS "password_reset_request_token_unique_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "password_reset_request_is_used_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "password_reset_request_user_id_idx"`);

    this.addSql(`DROP INDEX IF EXISTS "group_invite_token_unique_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "group_invite_expires_at_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "group_invite_is_active_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "group_invite_group_id_idx"`);

    this.addSql(`DROP INDEX IF EXISTS "dib_deadline_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "dib_purchased_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "dib_group_id_idx"`);

    this.addSql(`DROP INDEX IF EXISTS "group_super_admin_id_idx"`);

    this.addSql(`DROP INDEX IF EXISTS "comment_group_id_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "comment_user_id_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "comment_created_at_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "comment_item_id_idx"`);

    this.addSql(`DROP INDEX IF EXISTS "event_start_date_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "event_is_active_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "event_group_id_idx"`);

    this.addSql(`DROP INDEX IF EXISTS "wishlist_event_id_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "wishlist_status_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "wishlist_owner_id_idx"`);
  }
}
