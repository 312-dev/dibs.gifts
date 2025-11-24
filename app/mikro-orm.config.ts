import 'dotenv/config';
import { existsSync } from 'fs';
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

// Load metadata cache only in production and only if the file exists
// The cache is generated at build time via: npx mikro-orm cache:generate --combined
// Note: Use process.cwd() instead of __dirname because Turbopack bundles change __dirname
const metadataCachePath = join(process.cwd(), 'temp', 'metadata.json');
const useMetadataCache =
  process.env.NODE_ENV === 'production' && existsSync(metadataCachePath);

// Only load the metadata if the cache file exists (avoids error during cache generation)
// We use a function to defer the require() call until it's actually needed
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function loadMetadataCache(): any {
  if (useMetadataCache) {
    // Use absolute path since relative paths don't work from bundled chunk directories
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require(metadataCachePath);
  }
  return null;
}
const metadataCache = loadMetadataCache();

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
  metadataCache: useMetadataCache
    ? {
        enabled: true,
        adapter: GeneratedCacheAdapter,
        options: { data: metadataCache },
      }
    : { enabled: false },
});
