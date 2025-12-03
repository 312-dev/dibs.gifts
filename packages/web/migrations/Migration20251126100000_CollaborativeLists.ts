import { Migration } from '@mikro-orm/migrations';

export class Migration20251126100000_CollaborativeLists extends Migration {
  override async up(): Promise<void> {
    // Add listMode and createdBy to event table
    this.addSql(`
      ALTER TABLE "event"
        ADD COLUMN "list_mode" VARCHAR(50) DEFAULT 'ONE_LIST_PER_MEMBER',
        ADD COLUMN "created_by_id" UUID REFERENCES "user"("id") ON DELETE SET NULL;
    `);

    // Add version field to item table
    this.addSql(`
      ALTER TABLE "item"
        ADD COLUMN "version" INTEGER DEFAULT 1;
    `);

    // Add itemsVersion field to wishlist table
    this.addSql(`
      ALTER TABLE "wishlist"
        ADD COLUMN "items_version" INTEGER DEFAULT 1;
    `);

    // Create wishlist_collaborator table
    this.addSql(`
      CREATE TABLE "wishlist_collaborator" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "wishlist_id" UUID NOT NULL REFERENCES "wishlist"("id") ON DELETE CASCADE,
        "user_id" UUID NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
        "added_by_id" UUID NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
        "added_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        CONSTRAINT "wishlist_collaborator_unique" UNIQUE ("wishlist_id", "user_id")
      );
    `);

    // Indexes for wishlist_collaborator
    this.addSql(`
      CREATE INDEX "wishlist_collaborator_wishlist_idx" ON "wishlist_collaborator" ("wishlist_id");
    `);
    this.addSql(`
      CREATE INDEX "wishlist_collaborator_user_idx" ON "wishlist_collaborator" ("user_id");
    `);

    // Create wishlist_invite table
    this.addSql(`
      CREATE TABLE "wishlist_invite" (
        "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        "wishlist_id" UUID NOT NULL REFERENCES "wishlist"("id") ON DELETE CASCADE,
        "invited_email" VARCHAR(255) NOT NULL,
        "invited_user_id" UUID REFERENCES "user"("id") ON DELETE SET NULL,
        "invited_by_id" UUID NOT NULL REFERENCES "user"("id") ON DELETE CASCADE,
        "token" VARCHAR(64) NOT NULL UNIQUE,
        "status" VARCHAR(50) NOT NULL DEFAULT 'PENDING',
        "expires_at" TIMESTAMPTZ NOT NULL,
        "created_at" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        "responded_at" TIMESTAMPTZ
      );
    `);

    // Indexes for wishlist_invite
    this.addSql(`
      CREATE INDEX "wishlist_invite_wishlist_idx" ON "wishlist_invite" ("wishlist_id");
    `);
    this.addSql(`
      CREATE INDEX "wishlist_invite_invited_user_idx" ON "wishlist_invite" ("invited_user_id");
    `);
    this.addSql(`
      CREATE INDEX "wishlist_invite_email_status_idx" ON "wishlist_invite" ("invited_email", "status");
    `);
    this.addSql(`
      CREATE INDEX "wishlist_invite_wishlist_status_idx" ON "wishlist_invite" ("wishlist_id", "status");
    `);
  }

  override async down(): Promise<void> {
    // Drop wishlist_invite table
    this.addSql(`DROP TABLE IF EXISTS "wishlist_invite";`);

    // Drop wishlist_collaborator table
    this.addSql(`DROP TABLE IF EXISTS "wishlist_collaborator";`);

    // Remove columns from wishlist table
    this.addSql(`
      ALTER TABLE "wishlist"
        DROP COLUMN IF EXISTS "items_version";
    `);

    // Remove columns from item table
    this.addSql(`
      ALTER TABLE "item"
        DROP COLUMN IF EXISTS "version";
    `);

    // Remove columns from event table
    this.addSql(`
      ALTER TABLE "event"
        DROP COLUMN IF EXISTS "list_mode",
        DROP COLUMN IF EXISTS "created_by_id";
    `);
  }
}
