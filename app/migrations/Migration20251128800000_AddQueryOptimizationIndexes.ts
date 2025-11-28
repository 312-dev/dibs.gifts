import { Migration } from '@mikro-orm/migrations';

export class Migration20251128800000_AddQueryOptimizationIndexes extends Migration {
  override async up(): Promise<void> {
    // ============================================
    // Session indexes - CRITICAL for auth performance
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "session_user_id_idx" ON "session" ("user_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "session_expires_idx" ON "session" ("expires")`);

    // ============================================
    // User indexes - for admin filtering and soft delete queries
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "user_deleted_at_idx" ON "user" ("deleted_at")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "user_system_role_idx" ON "user" ("system_role")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "user_suspended_at_idx" ON "user" ("suspended_at")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "user_created_at_idx" ON "user" ("created_at")`);

    // ============================================
    // Reaction indexes - entity had NO indexes
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "reaction_item_id_idx" ON "reaction" ("item_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "reaction_user_id_idx" ON "reaction" ("user_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "reaction_group_id_idx" ON "reaction" ("group_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "reaction_created_at_idx" ON "reaction" ("created_at")`);
    // Composite index for item+group queries (most common pattern)
    this.addSql(`CREATE INDEX IF NOT EXISTS "reaction_item_group_idx" ON "reaction" ("item_id", "group_id")`);

    // ============================================
    // Comment indexes - parentComment for thread loading
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "comment_parent_comment_id_idx" ON "comment" ("parent_comment_id")`);
    // Composite index for paginated comment lists
    this.addSql(`CREATE INDEX IF NOT EXISTS "comment_item_created_at_idx" ON "comment" ("item_id", "created_at")`);

    // ============================================
    // CommentRead indexes - read status queries
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "comment_read_item_id_idx" ON "comment_read" ("item_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "comment_read_user_id_idx" ON "comment_read" ("user_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "comment_read_group_id_idx" ON "comment_read" ("group_id")`);
    // Composite index for common item+user lookup
    this.addSql(`CREATE INDEX IF NOT EXISTS "comment_read_item_user_idx" ON "comment_read" ("item_id", "user_id")`);

    // ============================================
    // GroupBlock indexes - permission checks
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "group_block_group_id_idx" ON "group_block" ("group_id")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "group_block_blocked_user_id_idx" ON "group_block" ("blocked_user_id")`);
    // Composite index for block status check
    this.addSql(`CREATE INDEX IF NOT EXISTS "group_block_group_blocked_user_idx" ON "group_block" ("group_id", "blocked_user_id")`);

    // ============================================
    // Account indexes - user account listing
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "account_user_id_idx" ON "account" ("user_id")`);

    // ============================================
    // VerificationToken indexes - cleanup queries
    // ============================================
    this.addSql(`CREATE INDEX IF NOT EXISTS "verification_token_expires_idx" ON "verification_token" ("expires")`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "verification_token_identifier_idx" ON "verification_token" ("identifier")`);

    // ============================================
    // pg_trgm extension for admin text search optimization
    // ============================================
    this.addSql(`CREATE EXTENSION IF NOT EXISTS pg_trgm`);

    // GIN trigram indexes for ILIKE search performance
    this.addSql(`CREATE INDEX IF NOT EXISTS "user_display_name_trgm_idx" ON "user" USING GIN ("display_name" gin_trgm_ops)`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "user_email_trgm_idx" ON "user" USING GIN ("email" gin_trgm_ops)`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "group_name_trgm_idx" ON "group" USING GIN ("name" gin_trgm_ops)`);
    this.addSql(`CREATE INDEX IF NOT EXISTS "wishlist_name_trgm_idx" ON "wishlist" USING GIN ("name" gin_trgm_ops)`);
  }

  override async down(): Promise<void> {
    // Drop trigram indexes
    this.addSql(`DROP INDEX IF EXISTS "wishlist_name_trgm_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "group_name_trgm_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "user_email_trgm_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "user_display_name_trgm_idx"`);

    // Note: We don't drop the pg_trgm extension as other systems may rely on it

    // Drop VerificationToken indexes
    this.addSql(`DROP INDEX IF EXISTS "verification_token_identifier_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "verification_token_expires_idx"`);

    // Drop Account indexes
    this.addSql(`DROP INDEX IF EXISTS "account_user_id_idx"`);

    // Drop GroupBlock indexes
    this.addSql(`DROP INDEX IF EXISTS "group_block_group_blocked_user_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "group_block_blocked_user_id_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "group_block_group_id_idx"`);

    // Drop CommentRead indexes
    this.addSql(`DROP INDEX IF EXISTS "comment_read_item_user_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "comment_read_group_id_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "comment_read_user_id_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "comment_read_item_id_idx"`);

    // Drop Comment indexes
    this.addSql(`DROP INDEX IF EXISTS "comment_item_created_at_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "comment_parent_comment_id_idx"`);

    // Drop Reaction indexes
    this.addSql(`DROP INDEX IF EXISTS "reaction_item_group_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "reaction_created_at_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "reaction_group_id_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "reaction_user_id_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "reaction_item_id_idx"`);

    // Drop User indexes
    this.addSql(`DROP INDEX IF EXISTS "user_created_at_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "user_suspended_at_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "user_system_role_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "user_deleted_at_idx"`);

    // Drop Session indexes
    this.addSql(`DROP INDEX IF EXISTS "session_expires_idx"`);
    this.addSql(`DROP INDEX IF EXISTS "session_user_id_idx"`);
  }
}
