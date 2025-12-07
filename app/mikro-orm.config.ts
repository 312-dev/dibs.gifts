import 'dotenv/config';
import { defineConfig } from '@mikro-orm/core';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import { Migrator } from '@mikro-orm/migrations';

// Import EntitySchema definitions (explicit names survive minification)
import { UserSchema } from './entities/user/User.entity';
import { GroupSchema } from './entities/group/Group.entity';
import { GroupMembershipSchema } from './entities/group/GroupMembership.entity';
import { GroupInviteSchema } from './entities/group_invite/GroupInvite.entity';
import { GroupBlockSchema } from './entities/group_block/GroupBlock.entity';
import { EventSchema } from './entities/event/Event.entity';
import { WishlistSchema } from './entities/wishlist/Wishlist.entity';
import { WishlistLinkSchema } from './entities/wishlist/WishlistLink.entity';
import { WishlistCollaboratorSchema } from './entities/wishlist/WishlistCollaborator.entity';
import { WishlistRecipientSchema } from './entities/wishlist/WishlistRecipient.entity';
import { WishlistFollowerSchema } from './entities/wishlist/WishlistFollower.entity';
import { WishlistInviteSchema } from './entities/wishlist/WishlistInvite.entity';
import { ItemSchema } from './entities/item/Item.entity';
import { DibSchema } from './entities/dib/Dib.entity';
import { CommentSchema } from './entities/comment/Comment.entity';
import { CommentReadSchema } from './entities/comment_read/CommentRead.entity';
import { ReactionSchema } from './entities/reaction/Reaction.entity';
import { NotificationSchema } from './entities/notification/Notification.entity';
import { SentNotificationSchema } from './entities/notification/SentNotification.entity';
import { EmailChangeRequestSchema } from './entities/email-change-request/EmailChangeRequest.entity';
import { PasswordResetRequestSchema } from './entities/password-reset-request/PasswordResetRequest.entity';
import { AccountSchema } from './entities/auth/Account.entity';
import { SessionSchema } from './entities/auth/Session.entity';
import { VerificationTokenSchema } from './entities/auth/VerificationToken.entity';
import { MagicLinkSessionSchema } from './entities/auth/MagicLinkSession.entity';
import { PushSubscriptionSchema } from './entities/push-subscription/PushSubscription.entity';
import { PinnedPageSchema } from './entities/pinned-page/PinnedPage.entity';
import { ArticleFeedbackSchema } from './entities/article-feedback/ArticleFeedback.entity';
// Admin entities
import { SupportCodeSchema } from './entities/admin/SupportCode.entity';
import { AuditLogSchema } from './entities/admin/AuditLog.entity';
import { AdminSessionSchema } from './entities/admin/AdminSession.entity';
import { AdminElevationRequestSchema } from './entities/admin/AdminElevationRequest.entity';
import { Admin2FAConfigSchema } from './entities/admin/Admin2FAConfig.entity';
import { LoginHistorySchema } from './entities/user/LoginHistory.entity';
import { RateLimitSchema } from './entities/rate-limit/RateLimit.entity';

// Enable SSL for production (D.O. managed databases require it)
// Check both NODE_ENV and if DATABASE_URL contains sslmode
const requireSSL =
  process.env.NODE_ENV === 'production' ||
  process.env.DATABASE_URL?.includes('sslmode=require');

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
    UserSchema,
    GroupSchema,
    GroupMembershipSchema,
    GroupInviteSchema,
    GroupBlockSchema,
    EventSchema,
    WishlistSchema,
    WishlistLinkSchema,
    WishlistCollaboratorSchema,
    WishlistRecipientSchema,
    WishlistFollowerSchema,
    WishlistInviteSchema,
    ItemSchema,
    DibSchema,
    CommentSchema,
    CommentReadSchema,
    ReactionSchema,
    NotificationSchema,
    SentNotificationSchema,
    EmailChangeRequestSchema,
    PasswordResetRequestSchema,
    AccountSchema,
    SessionSchema,
    VerificationTokenSchema,
    MagicLinkSessionSchema,
    PushSubscriptionSchema,
    PinnedPageSchema,
    ArticleFeedbackSchema,
    // Admin entities
    SupportCodeSchema,
    AuditLogSchema,
    AdminSessionSchema,
    AdminElevationRequestSchema,
    Admin2FAConfigSchema,
    LoginHistorySchema,
    RateLimitSchema,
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
});
