import 'dotenv/config';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { defineConfig, GeneratedCacheAdapter } from '@mikro-orm/core';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import { Migrator } from '@mikro-orm/migrations';
import { User } from './entities/user/User.entity';
import { Group } from './entities/group/Group.entity';
import { GroupMembership } from './entities/group/GroupMembership.entity';
import { GroupInvite } from './entities/group_invite/GroupInvite.entity';
import { GroupBlock } from './entities/group_block/GroupBlock.entity';
import { Event } from './entities/event/Event.entity';
import { Wishlist } from './entities/wishlist/Wishlist.entity';
import { Item } from './entities/item/Item.entity';
import { Dib } from './entities/dib/Dib.entity';
import { GiftIdea } from './entities/gift-idea/GiftIdea.entity';
import { Comment } from './entities/comment/Comment.entity';
import { CommentRead } from './entities/comment_read/CommentRead.entity';
import { Reaction } from './entities/reaction/Reaction.entity';
import { Notification } from './entities/notification/Notification.entity';
import { SentNotification } from './entities/notification/SentNotification.entity';
import { EmailChangeRequest } from './entities/email-change-request/EmailChangeRequest.entity';
import { PasswordResetRequest } from './entities/password-reset-request/PasswordResetRequest.entity';
import { Account } from './entities/auth/Account.entity';
import { Session } from './entities/auth/Session.entity';
import { VerificationToken } from './entities/auth/VerificationToken.entity';

// Enable SSL for production (D.O. managed databases require it)
// Check both NODE_ENV and if DATABASE_URL contains sslmode
const requireSSL =
  process.env.NODE_ENV === 'production' ||
  process.env.DATABASE_URL?.includes('sslmode=require');

// Load metadata cache configuration at runtime (not bundle time)
// This function is called when defineConfig() executes, ensuring proper runtime evaluation
// The cache is generated at build time via: npx mikro-orm cache:generate --combined
function getMetadataCacheConfig(): {
  enabled: boolean;
  adapter?: typeof GeneratedCacheAdapter;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  options?: { data: any };
} {
  const isProduction = process.env.NODE_ENV === 'production';
  const cachePath = join(process.cwd(), 'temp', 'metadata.json');

  // Debug logging for troubleshooting
  console.log('[MikroORM] Metadata cache config:', {
    NODE_ENV: process.env.NODE_ENV,
    isProduction,
    cachePath,
    cwd: process.cwd(),
  });

  if (!isProduction) {
    console.log('[MikroORM] Skipping cache - not in production');
    return { enabled: false };
  }

  if (!existsSync(cachePath)) {
    console.warn('[MikroORM] Cache file not found at:', cachePath);
    return { enabled: false };
  }

  try {
    const content = readFileSync(cachePath, 'utf-8');
    const data = JSON.parse(content);

    if (!data || typeof data !== 'object') {
      console.error('[MikroORM] Cache file is empty or invalid');
      return { enabled: false };
    }

    const entityCount = Object.keys(data).length;
    console.log('[MikroORM] Loaded metadata cache with', entityCount, 'entities:', Object.keys(data).join(', '));

    return {
      enabled: true,
      adapter: GeneratedCacheAdapter,
      options: { data },
    };
  } catch (err) {
    console.error('[MikroORM] Failed to load metadata cache:', err);
    return { enabled: false };
  }
}

export default defineConfig({
  driver: PostgreSqlDriver,
  clientUrl: process.env.DATABASE_URL,
  driverOptions: requireSSL
    ? {
        connection: {
          ssl: {
            rejectUnauthorized: false,
          },
        },
      }
    : undefined,
  entities: [
    User,
    Group,
    GroupMembership,
    GroupInvite,
    GroupBlock,
    Event,
    Wishlist,
    Item,
    Dib,
    GiftIdea,
    Comment,
    CommentRead,
    Reaction,
    Notification,
    SentNotification,
    EmailChangeRequest,
    PasswordResetRequest,
    Account,
    Session,
    VerificationToken,
  ],
  migrations: {
    path: './migrations',
    glob: '!(*.d).{js,ts}',
    disableForeignKeys: false, // Required for connection poolers
    snapshot: false, // Disable snapshot for pooler compatibility
  },
  schemaGenerator: {
    disableForeignKeys: false, // Required for connection poolers
    createForeignKeyConstraints: true,
  },
  extensions: [Migrator],
  debug: process.env.NODE_ENV === 'development',
  allowGlobalContext: true,
  // Only enable ensureDatabase in development (not compatible with D.O. connection pooler)
  ensureDatabase: process.env.NODE_ENV === 'development',
  // Use pre-generated metadata cache in production to avoid class name minification issues
  // The cache is generated at build time via: npx mikro-orm cache:generate --combined
  // Note: getMetadataCacheConfig() is called at runtime, not bundle time
  metadataCache: getMetadataCacheConfig(),
});
