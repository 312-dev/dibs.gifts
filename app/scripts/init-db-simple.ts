/* eslint-disable no-console */
import { Client } from 'pg';

const SQL_SCHEMA = `
-- Drop existing tables if they exist (in reverse order of dependencies)
DROP TABLE IF EXISTS "notification" CASCADE;
DROP TABLE IF EXISTS "reaction" CASCADE;
DROP TABLE IF EXISTS "comment" CASCADE;
DROP TABLE IF EXISTS "dib" CASCADE;
DROP TABLE IF EXISTS "item" CASCADE;
DROP TABLE IF EXISTS "wishlist" CASCADE;
DROP TABLE IF EXISTS "event" CASCADE;
DROP TABLE IF EXISTS "group_membership" CASCADE;
DROP TABLE IF EXISTS "group" CASCADE;
DROP TABLE IF EXISTS "user" CASCADE;

-- Create User table
CREATE TABLE "user" (
  id UUID PRIMARY KEY,
  email VARCHAR(255) NOT NULL UNIQUE,
  display_name VARCHAR(255) NOT NULL,
  birth_date DATE NOT NULL,
  shipping_address JSONB NOT NULL,
  profile_color VARCHAR(50),
  custom_avatar_url VARCHAR(500),
  generated_avatar_url VARCHAR(500),
  avatar_style VARCHAR(50) NOT NULL DEFAULT 'thumbs' CHECK (avatar_style IN ('thumbs', 'avataaars', 'bottts', 'lorelei')),
  banner_image_url VARCHAR(500),
  gift_preferences TEXT,
  has_completed_onboarding BOOLEAN DEFAULT FALSE,
  spend_limits JSONB,
  is_profile_public BOOLEAN DEFAULT FALSE,
  allow_offlist_ideas BOOLEAN DEFAULT TRUE,
  notification_preferences JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  email_verified TIMESTAMP
);

-- Create Group table
CREATE TABLE "group" (
  id UUID PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  avatar_url VARCHAR(500),
  banner_url VARCHAR(500),
  theme_color VARCHAR(50),
  shipping_address JSONB,
  settings JSONB DEFAULT '{}',
  super_admin_id UUID NOT NULL REFERENCES "user"(id) ON DELETE RESTRICT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create GroupMembership table
CREATE TABLE "group_membership" (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES "group"(id) ON DELETE CASCADE,
  role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'MEMBER')),
  per_group_display_name VARCHAR(255),
  per_group_avatar_url VARCHAR(500),
  joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(user_id, group_id)
);

-- Create Event table
CREATE TABLE "event" (
  id UUID PRIMARY KEY,
  group_id UUID NOT NULL REFERENCES "group"(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  start_date DATE NOT NULL,
  end_date DATE,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP
);

-- Create Wishlist table
CREATE TABLE "wishlist" (
  id UUID PRIMARY KEY,
  owner_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  event_id UUID REFERENCES "event"(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL CHECK (type IN ('BIRTHDAY', 'CUSTOM', 'EVENT')),
  name VARCHAR(255) NOT NULL,
  visibility VARCHAR(20) DEFAULT 'PRIVATE' CHECK (visibility IN ('PRIVATE', 'PUBLIC', 'SPECIFIC_GROUPS', 'ALL_MY_GROUPS')),
  shared_with_group_ids TEXT[],
  status VARCHAR(20) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'ARCHIVED')),
  settings JSONB DEFAULT '{"allowOfflistIdeas": true, "allowGroupDibs": false}',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  archived_at TIMESTAMP
);

-- Create Item table
CREATE TABLE "item" (
  id UUID PRIMARY KEY,
  wishlist_id UUID NOT NULL REFERENCES "wishlist"(id) ON DELETE CASCADE,
  added_by_user_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  assigned_to_id UUID REFERENCES "user"(id) ON DELETE SET NULL,
  name VARCHAR(255) NOT NULL,
  notes TEXT,
  url VARCHAR(1000),
  price DECIMAL(10, 2),
  quantity INTEGER DEFAULT 1,
  priority VARCHAR(20) DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
  thumbnail_url VARCHAR(500),
  sort_order INTEGER DEFAULT 0,
  allow_group_dibs BOOLEAN DEFAULT FALSE,
  view_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Dib table
CREATE TABLE "dib" (
  id UUID PRIMARY KEY,
  item_id UUID NOT NULL REFERENCES "item"(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  group_id UUID REFERENCES "group"(id) ON DELETE CASCADE,
  type VARCHAR(30) DEFAULT 'INDIVIDUAL' CHECK (type IN ('INDIVIDUAL', 'GROUP_INITIATOR', 'GROUP_PARTICIPANT')),
  group_dib_id VARCHAR(100),
  target_participants INTEGER,
  is_anonymous_to_outsiders BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Comment table
CREATE TABLE "comment" (
  id UUID PRIMARY KEY,
  item_id UUID NOT NULL REFERENCES "item"(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES "group"(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create Reaction table
CREATE TABLE "reaction" (
  id UUID PRIMARY KEY,
  item_id UUID NOT NULL REFERENCES "item"(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  group_id UUID NOT NULL REFERENCES "group"(id) ON DELETE CASCADE,
  emoji VARCHAR(10) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(item_id, user_id, emoji)
);

-- Create Notification table
CREATE TABLE "notification" (
  id UUID PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  priority VARCHAR(20) DEFAULT 'MEDIUM' CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH')),
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB,
  is_read BOOLEAN DEFAULT FALSE,
  email_sent BOOLEAN DEFAULT FALSE,
  push_sent BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP
);

-- Create indexes for better query performance
CREATE INDEX idx_user_email ON "user"(email);
CREATE INDEX idx_group_membership_user ON "group_membership"(user_id);
CREATE INDEX idx_group_membership_group ON "group_membership"(group_id);
CREATE INDEX idx_event_group ON "event"(group_id);
CREATE INDEX idx_wishlist_owner ON "wishlist"(owner_id);
CREATE INDEX idx_wishlist_event ON "wishlist"(event_id);
CREATE INDEX idx_item_wishlist ON "item"(wishlist_id);
CREATE INDEX idx_dib_item ON "dib"(item_id);
CREATE INDEX idx_dib_user ON "dib"(user_id);
CREATE INDEX idx_comment_item ON "comment"(item_id);
CREATE INDEX idx_reaction_item ON "reaction"(item_id);
CREATE INDEX idx_notification_user ON "notification"(user_id);
`;

async function initDatabase() {
  const client = new Client({
    host: 'localhost',
    port: 5432,
    database: 'wishlist_db',
    user: 'wishlist',
    password: 'password',
  });

  try {
    console.log('🔌 Connecting to PostgreSQL...');
    await client.connect();
    console.log('✅ Connected successfully!');

    console.log('🏗️  Creating database schema...');
    await client.query(SQL_SCHEMA);
    console.log('✅ Schema created successfully!');

    // Verify tables were created
    const result = await client.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name;
    `);

    console.log('\n📊 Created tables:');
    result.rows.forEach((row: { table_name: string }) => console.log(`  - ${row.table_name}`));

    console.log('\n✨ Database initialization complete!');
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  } finally {
    await client.end();
  }
}

initDatabase()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
