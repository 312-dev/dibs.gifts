import { z } from 'zod';
import { router, publicProcedure, protectedProcedure } from '../init';
import { User } from '../../../entities/user/User.entity';
import { Wishlist } from '../../../entities/wishlist/Wishlist.entity';
import { Item } from '../../../entities/item/Item.entity';
import { Comment } from '../../../entities/comment/Comment.entity';
import { Reaction } from '../../../entities/reaction/Reaction.entity';
import { Dib } from '../../../entities/dib/Dib.entity';
import { GroupMembership, GroupRole } from '../../../entities/group/GroupMembership.entity';
import { Notification, NotificationType } from '../../../entities/notification/Notification.entity';
import { EmailChangeRequest } from '../../../entities/email-change-request/EmailChangeRequest.entity';
import { PasswordResetRequest } from '../../../entities/password-reset-request/PasswordResetRequest.entity';
import { CommentRead } from '../../../entities/comment_read/CommentRead.entity';
import { GroupInvite, InviteType } from '../../../entities/group_invite/GroupInvite.entity';
import { GroupBlock } from '../../../entities/group_block/GroupBlock.entity';
import { validateBirthDateAge } from '@/shared/lib/date-utils';
import {
  encryptAddress,
  decryptAddress,
  encryptPaymentMethods,
  decryptPaymentMethods,
  PaymentMethods,
} from '../../utils/encryption';
import { generateAvatar } from '../../utils/avatar';
import { uploadImage } from '../../storage';
import { parseBase64Image } from '../../utils/image';
import {
  sendEmailChangeVerificationEmail,
  sendEmailChangeNotificationEmail,
} from '../../email/templates/email-change-verification';
import { normalizeEmail } from '../../utils/email';
import { sendPasswordResetEmail } from '../../email/templates/password-reset-email';
import {
  sendAccountDeletionScheduledEmail,
  sendAccountDeletionCancelledEmail,
} from '../../email/templates/account-deletion-email';
import { TRPCError } from '@trpc/server';
import { randomUUID, randomBytes } from 'crypto';
import bcrypt from 'bcrypt';
import { enforceRateLimit, rateLimitConfigs } from '../middleware/rate-limit';

const EMAIL_CHANGE_EXPIRY_HOURS = 24;
const PASSWORD_RESET_EXPIRY_HOURS = 1;
const BCRYPT_ROUNDS = 12;
const MIN_PASSWORD_LENGTH = 8; // GDPR compliant: 8+ characters with complexity requirements
const BOOKMARKLET_TOKEN_EXPIRY_DAYS = 90;

/**
 * Get decrypted payment methods from user, handling gradual migration.
 * If payment methods are not encrypted, returns them as-is.
 * If encrypted, decrypts them.
 */
function getDecryptedPaymentMethods(user: User): PaymentMethods {
  if (!user.paymentMethods) {
    return {};
  }

  if (user.paymentMethodsEncrypted) {
    // Data is encrypted, decrypt it
    return decryptPaymentMethods(user.paymentMethods as unknown as { encrypted: string });
  }

  // Legacy plaintext data
  return user.paymentMethods;
}

/**
 * Set encrypted payment methods on user, migrating from plaintext if needed.
 * Always stores encrypted data.
 */
function setEncryptedPaymentMethods(user: User, methods: PaymentMethods): void {
  const encrypted = encryptPaymentMethods(methods);
  user.paymentMethods = encrypted as unknown as PaymentMethods;
  user.paymentMethodsEncrypted = true;
}

/**
 * Perform gradual migration: encrypt payment methods if they exist but aren't encrypted.
 * Returns true if migration was performed and user needs to be flushed.
 */
function migratePaymentMethodsIfNeeded(user: User): boolean {
  if (user.paymentMethods && !user.paymentMethodsEncrypted) {
    // Migrate legacy plaintext data to encrypted
    const plaintext = user.paymentMethods;
    setEncryptedPaymentMethods(user, plaintext);
    return true;
  }
  return false;
}

/**
 * Validate password complexity.
 * Requires: uppercase, number, special character, and minimum length.
 * GDPR compliant: 8+ characters with mixed character types.
 */
function validatePasswordComplexity(password: string): { valid: boolean; message?: string } {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { valid: false, message: `Password must be at least ${MIN_PASSWORD_LENGTH} characters` };
  }

  if (!/[A-Z]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one uppercase letter' };
  }

  if (!/[0-9]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one number' };
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?`~]/.test(password)) {
    return { valid: false, message: 'Password must contain at least one special character' };
  }

  return { valid: true };
}
const ACCOUNT_DELETION_GRACE_PERIOD_DAYS = 7;

// All notification types that users can configure
const CONFIGURABLE_NOTIFICATION_TYPES = [
  NotificationType.GROUP_INVITE,
  NotificationType.NEW_MEMBER_JOINED,
  NotificationType.ITEM_CLAIMED,
  NotificationType.OFFLIST_IDEA_ADDED,
  NotificationType.ITEM_COMMENT,
  NotificationType.GROUP_DISBANDED,
  NotificationType.GROUP_DIB_FILLED,
  NotificationType.EVENT_STARTING,
  NotificationType.SUPER_ADMIN_ASSIGNED,
] as const;

// Default email preferences
const DEFAULT_EMAIL_ENABLED: NotificationType[] = [
  NotificationType.GROUP_INVITE,
  NotificationType.OFFLIST_IDEA_ADDED,
  NotificationType.GROUP_DISBANDED,
  NotificationType.EVENT_STARTING,
  NotificationType.SUPER_ADMIN_ASSIGNED,
];

// Notification types grouped by category
const NOTIFICATION_CATEGORIES: Record<string, NotificationType[]> = {
  Groups: [
    NotificationType.GROUP_INVITE,
    NotificationType.NEW_MEMBER_JOINED,
    NotificationType.GROUP_DISBANDED,
    NotificationType.SUPER_ADMIN_ASSIGNED,
  ],
  Wishlists: [
    NotificationType.OFFLIST_IDEA_ADDED,
    NotificationType.ITEM_CLAIMED,
    NotificationType.ITEM_COMMENT,
    NotificationType.GROUP_DIB_FILLED,
  ],
  Events: [
    NotificationType.EVENT_STARTING,
  ],
};

const addressSchema = z.object({
  street: z.string().max(200),
  city: z.string().max(100),
  state: z.string().max(100),
  zipCode: z.string().max(20),
  country: z.string().max(100),
  specialInstructions: z.string().max(500).optional(),
});

export const userRouter = router({
  me: protectedProcedure.query(async ({ ctx }) => {
    if (!ctx.user?.email) {
      throw new TRPCError({ code: 'UNAUTHORIZED', message: 'User email not found' });
    }
    const email = ctx.user.email;
    let user = await ctx.em.findOne(User, { email });

    if (!user) {
      // Auto-create user if they don't exist in MikroORM yet
      const displayName = ctx.user.name || email.split('@')[0];
      const birthDate = new Date('2000-01-01'); // Placeholder - user can update later

      user = new User(email, displayName, birthDate);

      // Generate default avatar with default style
      user.generatedAvatarUrl = generateAvatar(user.id, user.avatarStyle);
      user.shippingAddress = { encrypted: '' };

      await ctx.em.persistAndFlush(user);
    }

    return user;
  }),

  /**
   * Batch endpoint for account page - fetches all data needed in parallel
   * Reduces 5+ separate queries to 1 request with parallel DB queries
   */
  getAccountPageData: protectedProcedure.query(async ({ ctx }) => {
    const email = ctx.user.email;
    if (!email) {
      throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Email not found' });
    }

    const user = await ctx.em.findOne(User, { email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Parallel fetch all account-related data
    const [pendingEmailChange, deletionStatus] = await Promise.all([
      ctx.em.findOne(EmailChangeRequest, {
        user,
        isUsed: false,
        expiresAt: { $gt: new Date() },
      }),
      // Deletion status is computed from user fields, no extra query needed
      Promise.resolve(
        user.deletedAt && user.deletionScheduledFor
          ? {
              isScheduledForDeletion: true,
              deletedAt: user.deletedAt,
              deletionScheduledFor: user.deletionScheduledFor,
              daysRemaining: Math.ceil(
                (user.deletionScheduledFor.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
              ),
            }
          : { isScheduledForDeletion: false }
      ),
    ]);

    return {
      user,
      shippingAddress: decryptAddress(user.shippingAddress),
      homePagePreference: user.homePagePreference ?? { type: 'dashboard' as const },
      hasPassword: !!user.passwordHash,
      pendingEmailChange: pendingEmailChange
        ? {
            newEmail: pendingEmailChange.newEmail,
            expiresAt: pendingEmailChange.expiresAt,
            createdAt: pendingEmailChange.createdAt,
          }
        : null,
      deletionStatus,
    };
  }),

  /**
   * Aggregated endpoint for Navigation component - fetches all nav data in parallel
   * Reduces 4 separate polling queries (notifications, unread count, pending invites, active dibs)
   * to a single request, significantly reducing API calls
   */
  getNavigationData: protectedProcedure.query(async ({ ctx }) => {
    const email = ctx.user.email;
    if (!email) {
      throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Email not found' });
    }

    const user = await ctx.em.findOne(User, { email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Import required entities
    const { WishlistStatus, WishlistVisibility } = await import(
      '../../../entities/wishlist/Wishlist.entity'
    );
    const { Event } = await import('../../../entities/event/Event.entity');

    // Parallel fetch all navigation-related data
    const [
      unreadNotifications,
      unreadCount,
      pendingGroupInvites,
      activeDibsResult,
    ] = await Promise.all([
      // 1. All unread notifications (no limit - frontend will filter)
      ctx.em.find(
        Notification,
        { user, isRead: false },
        { orderBy: { createdAt: 'DESC' } }
      ),

      // 2. Unread notification count
      ctx.em.count(Notification, { user, isRead: false }),

      // 3. Pending group invites
      ctx.em.find(GroupInvite, {
        type: InviteType.EMAIL,
        emailInvitedUser: normalizeEmail(email),
        isActive: true,
        expiresAt: { $gt: new Date() },
      }, { populate: ['group', 'createdBy'], orderBy: { createdAt: 'DESC' } }),

      // 4. Active dibs count (unpurchased dibs on accessible wishlists)
      // This is more complex - need to check wishlist access
      (async () => {
        const dibs = await ctx.em.find(
          Dib,
          { user, purchased: false },
          {
            populate: [
              'item.wishlist',
              'item.wishlist.owner',
              'item.wishlist.event',
              'item.wishlist.event.group',
            ],
          }
        );

        // Get user's group memberships for access checks
        const userMemberships = await ctx.em.find(GroupMembership, { user }, { populate: ['group'] });
        const userGroupIds = new Set(userMemberships.map((m) => m.group.id));

        // Collect owner IDs for visibility checks
        const ownerIds = new Set<string>();
        dibs.forEach((dib) => {
          const wishlist = dib.item?.wishlist as { owner?: { id?: string } } | undefined;
          if (wishlist?.owner?.id) ownerIds.add(wishlist.owner.id);
        });

        // Get owner group memberships
        const ownerMemberships = ownerIds.size > 0
          ? await ctx.em.find(GroupMembership, { user: { id: { $in: Array.from(ownerIds) } } }, { populate: ['group', 'user'] })
          : [];

        const ownerGroupsMap = new Map<string, Set<string>>();
        ownerMemberships.forEach((m) => {
          const ownerId = (m.user as { id: string }).id;
          const groupId = (m.group as { id: string }).id;
          if (!ownerGroupsMap.has(ownerId)) {
            ownerGroupsMap.set(ownerId, new Set());
          }
          ownerGroupsMap.get(ownerId)!.add(groupId);
        });

        const sharesGroupWithOwner = (ownerId: string): boolean => {
          const ownerGroups = ownerGroupsMap.get(ownerId);
          if (!ownerGroups) return false;
          for (const groupId of userGroupIds) {
            if (ownerGroups.has(groupId)) return true;
          }
          return false;
        };

        // Count accessible dibs
        return dibs.filter((dib) => {
          type WishlistType = {
            id?: string;
            owner?: { id?: string };
            status?: string;
            visibility?: string;
            sharedWithGroupIds?: string[];
            event?: { id: string; group?: { id: string } };
          };
          const wishlist: WishlistType | undefined = dib.item?.wishlist as WishlistType | undefined;

          if (!wishlist?.id || !wishlist?.owner?.id) return false;
          if (wishlist.status === WishlistStatus.ARCHIVED) return false;

          const ownerId = wishlist.owner.id;
          const visibility = wishlist.visibility;

          switch (visibility) {
            case WishlistVisibility.PRIVATE:
              return false;
            case WishlistVisibility.PUBLIC:
              return true;
            case WishlistVisibility.SPECIFIC_GROUPS:
              return wishlist.sharedWithGroupIds?.some((groupId) => userGroupIds.has(groupId)) ?? false;
            default:
              if (!sharesGroupWithOwner(ownerId)) return false;
              if (wishlist.event?.group?.id && !userGroupIds.has(wishlist.event.group.id)) {
                return false;
              }
              return true;
          }
        }).length;
      })(),
    ]);

    return {
      notifications: unreadNotifications.map((n) => ({
        id: n.id,
        type: n.type,
        title: n.title,
        message: n.message,
        isRead: n.isRead,
        priority: n.priority,
        metadata: n.metadata,
        createdAt: n.createdAt,
        readAt: n.readAt,
      })),
      unreadCount,
      pendingGroupInvites: pendingGroupInvites.map((invite) => ({
        id: invite.id,
        groupId: invite.group.id,
        groupName: invite.group.name,
        invitedBy: invite.createdBy?.displayName ?? 'Someone',
        expiresAt: invite.expiresAt,
      })),
      activeDibsCount: activeDibsResult,
    };
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      // Exclude soft-deleted users from lookups
      const user = await ctx.em.findOne(User, { id: input.id, deletedAt: null });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // Get requesting user
      const requestingUser = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!requestingUser) {
        throw new TRPCError({ code: 'UNAUTHORIZED' });
      }

      // Check if users share a group (for access to more profile details)
      const requestingUserGroups = await ctx.em.find(GroupMembership, { user: requestingUser });
      const targetUserGroups = await ctx.em.find(GroupMembership, { user });

      const requestingGroupIds = new Set(requestingUserGroups.map((m) => m.group.id));
      const sharesGroup = targetUserGroups.some((m) => requestingGroupIds.has(m.group.id));

      // Self or shared group: return full profile
      // Otherwise: return minimal public info
      const isSelf = requestingUser.id === user.id;

      if (isSelf || sharesGroup) {
        return {
          id: user.id,
          displayName: user.displayName,
          customAvatarUrl: user.customAvatarUrl,
          generatedAvatarUrl: user.generatedAvatarUrl,
          avatarStyle: user.avatarStyle,
          avatarSeed: user.avatarSeed,
          giftPreferences: user.giftPreferences,
          birthDate: user.birthDate,
          showAge: user.showAge,
          createdAt: user.createdAt,
        };
      }

      // No relationship: return minimal public info only
      return {
        id: user.id,
        displayName: user.displayName,
        customAvatarUrl: user.customAvatarUrl,
        generatedAvatarUrl: user.generatedAvatarUrl,
        avatarStyle: user.avatarStyle,
        avatarSeed: user.avatarSeed,
        giftPreferences: null, // Hide gift preferences
        birthDate: null, // Hide birth date
        showAge: false,
        createdAt: user.createdAt,
      };
    }),

  updateProfile: protectedProcedure
    .input(
      z.object({
        displayName: z.string().min(1).max(100).optional(),
        birthDate: z.string().optional(), // ISO date string YYYY-MM-DD
        giftPreferences: z.string().max(2000).optional(),
        customAvatarUrl: z.string().url().max(500).optional().or(z.literal('')),
        avatarStyle: z.enum(['thumbs', 'avataaars', 'bottts', 'lorelei']).optional(),
        themePreference: z.enum(['light', 'dark', 'system']).optional(),
        showAge: z.boolean().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      if (input.displayName !== undefined) user.displayName = input.displayName;
      if (input.birthDate !== undefined) {
        const ageError = validateBirthDateAge(input.birthDate);
        if (ageError) {
          throw new TRPCError({ code: 'BAD_REQUEST', message: ageError });
        }
        user.birthDate = new Date(input.birthDate);
      }
      if (input.avatarStyle !== undefined) {
        user.avatarStyle = input.avatarStyle;
        // Regenerate avatar with new style
        user.generatedAvatarUrl = generateAvatar(
          user.id,
          input.avatarStyle,
          user.avatarSeed
        );
      }
      if (input.giftPreferences !== undefined) user.giftPreferences = input.giftPreferences;
      if (input.customAvatarUrl !== undefined) user.customAvatarUrl = input.customAvatarUrl;
      if (input.themePreference !== undefined) user.themePreference = input.themePreference;
      if (input.showAge !== undefined) user.showAge = input.showAge;

      await ctx.em.persistAndFlush(user);
      return user;
    }),

  updateShippingAddress: protectedProcedure
    .input(addressSchema)
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      user.shippingAddress = encryptAddress(input);
      await ctx.em.persistAndFlush(user);
      return { success: true };
    }),

  // Group dib preferences: payment methods and email notifications
  updateGroupDibPreferences: protectedProcedure
    .input(
      z.object({
        paymentMethods: z.object({
          venmo: z.string().max(100).optional(),
          paypal: z.string().max(100).optional(),
          zelle: z.string().max(100).optional(),
          cashapp: z.string().max(100).optional(),
        }).optional(),
        emailPreferences: z.object({
          groupDibJoined: z.boolean().optional(),
          groupDibLeft: z.boolean().optional(),
          groupDibPurchased: z.boolean().optional(),
          groupDibDeadline: z.boolean().optional(),
          contributionChanged: z.boolean().optional(),
          priceChanged: z.boolean().optional(),
        }).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      if (input.paymentMethods !== undefined) {
        // Get existing decrypted payment methods, merge with new values, and encrypt
        const existingMethods = getDecryptedPaymentMethods(user);
        const mergedMethods = {
          ...existingMethods,
          ...input.paymentMethods,
        };
        setEncryptedPaymentMethods(user, mergedMethods);
      }

      if (input.emailPreferences !== undefined) {
        user.emailPreferences = {
          ...user.emailPreferences,
          ...input.emailPreferences,
        };
      }

      await ctx.em.persistAndFlush(user);
      return { success: true };
    }),

  getGroupDibPreferences: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Gradual migration: encrypt payment methods if they exist but aren't encrypted
    const needsMigration = migratePaymentMethodsIfNeeded(user);
    if (needsMigration) {
      await ctx.em.persistAndFlush(user);
    }

    // Get decrypted payment methods
    const paymentMethods = getDecryptedPaymentMethods(user);

    return {
      paymentMethods: {
        venmo: paymentMethods.venmo,
        paypal: paymentMethods.paypal,
        zelle: paymentMethods.zelle,
        cashapp: paymentMethods.cashapp,
      },
      emailPreferences: user.emailPreferences ?? {
        groupDibJoined: true,
        groupDibLeft: true,
        groupDibPurchased: true,
        groupDibDeadline: true,
        contributionChanged: true,
        priceChanged: true,
      },
    };
  }),

  getShippingAddress: protectedProcedure.query(async ({ ctx }) => {
    const email = ctx.user.email;
    if (!email) throw new TRPCError({ code: 'UNAUTHORIZED', message: 'Email not found' });

    let user = await ctx.em.findOne(User, { email });

    if (!user) {
      // Auto-create user if they don't exist
      const displayName = ctx.user.name || email.split('@')[0];
      const birthDate = new Date('2000-01-01');

      user = new User(email, displayName, birthDate);

      // Generate default avatar
      user.generatedAvatarUrl = generateAvatar(user.id, user.avatarStyle);
      user.shippingAddress = { encrypted: '' };

      await ctx.em.persistAndFlush(user);
    }

    return decryptAddress(user.shippingAddress);
  }),

  // ============================================
  // Account Deletion (GDPR Compliant)
  // ============================================

  // Get deletion status for current user
  getAccountDeletionStatus: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    if (!user.deletedAt || !user.deletionScheduledFor) {
      return { isScheduledForDeletion: false };
    }

    return {
      isScheduledForDeletion: true,
      deletedAt: user.deletedAt,
      deletionScheduledFor: user.deletionScheduledFor,
      daysRemaining: Math.ceil(
        (user.deletionScheduledFor.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
      ),
    };
  }),

  // Request account deletion (soft delete with 7-day grace period)
  requestAccountDeletion: protectedProcedure
    .input(
      z.object({
        password: z.string().optional(), // Required if user has password set
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // If user has password, require password confirmation
      if (user.passwordHash) {
        if (!input.password) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Password is required to delete your account',
          });
        }

        const isValid = await bcrypt.compare(input.password, user.passwordHash);
        if (!isValid) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Incorrect password',
          });
        }
      }

      // Check if already scheduled for deletion
      if (user.deletedAt) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Account is already scheduled for deletion',
        });
      }

      // Check if user is sole Admin of any group
      const memberships = await ctx.em.find(
        GroupMembership,
        { user, role: GroupRole.ADMIN },
        { populate: ['group'] }
      );

      for (const membership of memberships) {
        const otherAdmins = await ctx.em.count(GroupMembership, {
          group: membership.group,
          role: GroupRole.ADMIN,
          user: { $ne: user.id },
        });

        if (otherAdmins === 0) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: `You are the sole Admin of group "${membership.group.name}". Please assign another Admin before deleting your account.`,
          });
        }
      }

      // Set soft delete timestamps
      const now = new Date();
      const deletionDate = new Date(now);
      deletionDate.setDate(deletionDate.getDate() + ACCOUNT_DELETION_GRACE_PERIOD_DAYS);

      user.deletedAt = now;
      user.deletionScheduledFor = deletionDate;
      await ctx.em.persistAndFlush(user);

      // Send confirmation email
      const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';
      await sendAccountDeletionScheduledEmail({
        to: user.email,
        userName: user.displayName,
        deletionDate,
        recoveryUrl: `${baseUrl}/account/settings`,
        gracePeriodDays: ACCOUNT_DELETION_GRACE_PERIOD_DAYS,
      });

      return {
        success: true,
        deletionScheduledFor: deletionDate,
        daysRemaining: ACCOUNT_DELETION_GRACE_PERIOD_DAYS,
      };
    }),

  // Cancel account deletion (within grace period)
  cancelAccountDeletion: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    if (!user.deletedAt || !user.deletionScheduledFor) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Account is not scheduled for deletion',
      });
    }

    // Check if grace period has passed
    if (user.deletionScheduledFor < new Date()) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Grace period has expired. Account cannot be recovered.',
      });
    }

    // Clear deletion timestamps
    user.deletedAt = undefined;
    user.deletionScheduledFor = undefined;
    await ctx.em.persistAndFlush(user);

    // Send confirmation email
    await sendAccountDeletionCancelledEmail({
      to: user.email,
      userName: user.displayName,
    });

    return { success: true };
  }),

  // Legacy deleteAccount - now an alias for requestAccountDeletion
  deleteAccount: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Check if already scheduled for deletion
    if (user.deletedAt) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Account is already scheduled for deletion',
      });
    }

    // Check if user is sole Admin of any group
    const memberships = await ctx.em.find(
      GroupMembership,
      { user, role: GroupRole.ADMIN },
      { populate: ['group'] }
    );

    for (const membership of memberships) {
      const otherAdmins = await ctx.em.count(GroupMembership, {
        group: membership.group,
        role: GroupRole.ADMIN,
        user: { $ne: user.id },
      });

      if (otherAdmins === 0) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: `You are the sole Admin of group "${membership.group.name}". Please assign another Admin before deleting your account.`,
        });
      }
    }

    // Set soft delete timestamps
    const now = new Date();
    const deletionDate = new Date(now);
    deletionDate.setDate(deletionDate.getDate() + ACCOUNT_DELETION_GRACE_PERIOD_DAYS);

    user.deletedAt = now;
    user.deletionScheduledFor = deletionDate;
    await ctx.em.persistAndFlush(user);

    // Send confirmation email
    const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';
    await sendAccountDeletionScheduledEmail({
      to: user.email,
      userName: user.displayName,
      deletionDate,
      recoveryUrl: `${baseUrl}/account/settings`,
      gracePeriodDays: ACCOUNT_DELETION_GRACE_PERIOD_DAYS,
    });

    return { success: true };
  }),

  // GDPR Data Export - Right to Data Portability (Article 20)
  exportMyData: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
    }

    // Import Notification entity for the export
    const { Notification } = await import('../../../entities/notification/Notification.entity');

    // Collect all user data

    // 1. User profile (excluding password hash)
    const profile = {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      birthDate: user.birthDate,
      avatarStyle: user.avatarStyle,
      customAvatarUrl: user.customAvatarUrl,
      generatedAvatarUrl: user.generatedAvatarUrl,
      themePreference: user.themePreference,
      giftPreferences: user.giftPreferences,
      allowOfflistIdeas: user.allowOfflistIdeas,
      showAge: user.showAge,
      hasCompletedOnboarding: user.hasCompletedOnboarding,
      homePagePreference: user.homePagePreference,
      notificationPreferences: user.notificationPreferences,
      spendLimits: user.spendLimits,
      emailVerified: user.emailVerified,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      privacyConsentTimestamp: user.privacyConsentTimestamp,
      emailConsentTimestamp: user.emailConsentTimestamp,
      bookmarkletTokenCreatedAt: user.bookmarkletTokenCreatedAt,
    };

    // 2. Shipping address (decrypted)
    let shippingAddress = null;
    if (user.shippingAddress?.encrypted) {
      try {
        shippingAddress = decryptAddress(user.shippingAddress);
      } catch {
        shippingAddress = { note: 'Unable to decrypt shipping address' };
      }
    }

    // 3. Group memberships
    const memberships = await ctx.em.find(
      GroupMembership,
      { user },
      { populate: ['group'] }
    );
    const groups = memberships.map((m) => ({
      groupId: m.group.id,
      groupName: m.group.name,
      role: m.role,
      joinedAt: m.joinedAt,
    }));

    // 4. Wishlists and items
    const wishlists = await ctx.em.find(Wishlist, { owner: user });
    const wishlistData = await Promise.all(
      wishlists.map(async (wishlist) => {
        const items = await ctx.em.find(Item, { wishlist });
        return {
          id: wishlist.id,
          name: wishlist.name,
          type: wishlist.type,
          visibility: wishlist.visibility,
          createdAt: wishlist.createdAt,
          items: items.map((item) => ({
            id: item.id,
            name: item.name,
            notes: item.notes,
            url: item.url,
            price: item.price,
            priority: item.priority,
            quantity: item.quantity,
            thumbnailUrl: item.thumbnailUrl,
            size: item.size,
            color: item.color,
            createdAt: item.createdAt,
          })),
        };
      })
    );

    // 5. Comments made by user
    const comments = await ctx.em.find(Comment, { user }, { populate: ['item'] });
    const commentData = comments.map((c) => ({
      id: c.id,
      content: c.content,
      itemId: c.item?.id,
      visibleToOwner: c.visibleToOwner,
      createdAt: c.createdAt,
    }));

    // 6. Dibs (items claimed by user)
    const dibs = await ctx.em.find(Dib, { user }, { populate: ['item'] });
    const dibData = dibs.map((d) => ({
      id: d.id,
      itemId: d.item?.id,
      quantity: d.quantity,
      purchased: d.purchased,
      isAnonymousToOutsiders: d.isAnonymousToOutsiders,
      createdAt: d.createdAt,
    }));

    // 7. Reactions
    const reactions = await ctx.em.find(Reaction, { user }, { populate: ['item'] });
    const reactionData = reactions.map((r) => ({
      id: r.id,
      itemId: r.item?.id,
      emoji: r.emoji,
      createdAt: r.createdAt,
    }));

    // 8. Notifications
    const notifications = await ctx.em.find(Notification, { user });
    const notificationData = notifications.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      message: n.message,
      isRead: n.isRead,
      createdAt: n.createdAt,
      readAt: n.readAt,
    }));

    // Compile the full export
    const exportData = {
      exportedAt: new Date().toISOString(),
      exportVersion: '1.0',
      dataController: 'Dibgifts',
      user: {
        profile,
        shippingAddress,
      },
      groups,
      wishlists: wishlistData,
      comments: commentData,
      dibs: dibData,
      reactions: reactionData,
      notifications: notificationData,
    };

    return exportData;
  }),

  uploadAvatar: protectedProcedure
    .input(
      z.object({
        imageData: z.string(), // base64 encoded image
        filename: z.string(),
        cropArea: z
          .object({
            x: z.number(),
            y: z.number(),
            width: z.number(),
            height: z.number(),
          })
          .optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // Convert base64 to buffer
      const base64Data = parseBase64Image(input.imageData);
      const buffer = Buffer.from(base64Data, 'base64');

      // Upload original (uncropped) version for re-cropping later
      const originalUploaded = await uploadImage(buffer, 'avatar-original', input.filename);

      // Upload cropped version if crop area provided
      const croppedUploaded = await uploadImage(buffer, 'avatar', input.filename, input.cropArea);

      // Update user's avatar URLs
      user.customAvatarUrl = croppedUploaded.url;
      user.originalAvatarUrl = originalUploaded.url;
      await ctx.em.persistAndFlush(user);

      return { url: croppedUploaded.url, originalUrl: originalUploaded.url };
    }),

  removeCustomAvatar: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Remove custom avatar and original, user will fall back to generated avatar
    user.customAvatarUrl = undefined;
    user.originalAvatarUrl = undefined;
    await ctx.em.persistAndFlush(user);

    return { success: true };
  }),

  regenerateAvatar: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Generate a new random seed
    user.avatarSeed = randomUUID();

    // Regenerate avatar URL with new seed
    user.generatedAvatarUrl = generateAvatar(
      user.id,
      user.avatarStyle,
      user.avatarSeed
    );

    await ctx.em.persistAndFlush(user);

    return user;
  }),

  // ============================================
  // Notification Preferences
  // ============================================

  getNotificationPreferences: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Return current preferences or defaults
    const prefs = user.notificationPreferences ?? {
      email: DEFAULT_EMAIL_ENABLED,
      push: [], // Push not implemented yet
    };

    return {
      preferences: prefs,
      availableTypes: CONFIGURABLE_NOTIFICATION_TYPES,
      defaults: {
        email: DEFAULT_EMAIL_ENABLED,
        push: [],
      },
    };
  }),

  updateNotificationPreferences: protectedProcedure
    .input(
      z.object({
        email: z.array(z.nativeEnum(NotificationType)),
        push: z.array(z.nativeEnum(NotificationType)).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      user.notificationPreferences = {
        email: input.email,
        push: input.push ?? [],
      };

      await ctx.em.persistAndFlush(user);

      return { success: true, preferences: user.notificationPreferences };
    }),

  toggleEmailNotification: protectedProcedure
    .input(
      z.object({
        type: z.nativeEnum(NotificationType),
        enabled: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // Initialize preferences if not set
      if (!user.notificationPreferences) {
        user.notificationPreferences = {
          email: [...DEFAULT_EMAIL_ENABLED],
          push: [],
        };
      }

      const currentEmail = user.notificationPreferences.email;

      if (input.enabled) {
        // Add type if not already present
        if (!currentEmail.includes(input.type)) {
          user.notificationPreferences.email = [...currentEmail, input.type];
        }
      } else {
        // Remove type
        user.notificationPreferences.email = currentEmail.filter((t) => t !== input.type);
      }

      await ctx.em.persistAndFlush(user);

      return { success: true, preferences: user.notificationPreferences };
    }),

  togglePushNotification: protectedProcedure
    .input(
      z.object({
        type: z.nativeEnum(NotificationType),
        enabled: z.boolean(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // Initialize preferences if not set
      if (!user.notificationPreferences) {
        user.notificationPreferences = {
          email: [...DEFAULT_EMAIL_ENABLED],
          push: [],
        };
      }

      const currentPush = user.notificationPreferences.push ?? [];

      if (input.enabled) {
        // Add type if not already present
        if (!currentPush.includes(input.type)) {
          user.notificationPreferences.push = [...currentPush, input.type];
        }
      } else {
        // Remove type
        user.notificationPreferences.push = currentPush.filter((t) => t !== input.type);
      }

      await ctx.em.persistAndFlush(user);

      return { success: true, preferences: user.notificationPreferences };
    }),

  disableAllEmailNotifications: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    user.notificationPreferences = {
      email: [],
      push: user.notificationPreferences?.push ?? [],
    };

    await ctx.em.persistAndFlush(user);

    return { success: true };
  }),

  resetNotificationPreferences: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    user.notificationPreferences = {
      email: [...DEFAULT_EMAIL_ENABLED],
      push: [],
    };

    await ctx.em.persistAndFlush(user);

    return { success: true, preferences: user.notificationPreferences };
  }),

  resetCategoryNotificationPreferences: protectedProcedure
    .input(z.object({ category: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      const categoryTypes = NOTIFICATION_CATEGORIES[input.category];
      if (!categoryTypes) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Invalid category' });
      }

      // Initialize preferences if not set
      if (!user.notificationPreferences) {
        user.notificationPreferences = {
          email: [...DEFAULT_EMAIL_ENABLED],
          push: [],
        };
      }

      // Get current enabled types, excluding those in this category
      const otherCategoryTypes = user.notificationPreferences.email.filter(
        (type) => !categoryTypes.includes(type as NotificationType)
      );

      // Get default types for this category
      const defaultCategoryTypes = categoryTypes.filter((type) =>
        DEFAULT_EMAIL_ENABLED.includes(type)
      );

      // Combine: keep other categories as-is, reset this category to defaults
      user.notificationPreferences.email = [...otherCategoryTypes, ...defaultCategoryTypes];

      await ctx.em.persistAndFlush(user);

      return { success: true, preferences: user.notificationPreferences };
    }),

  // Update email consent (GDPR opt-in/opt-out)
  updateEmailConsent: protectedProcedure
    .input(z.object({ consent: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      if (input.consent) {
        // User is opting in - set the consent timestamp
        user.emailConsentTimestamp = new Date();
      } else {
        // User is opting out - clear the consent timestamp
        user.emailConsentTimestamp = undefined;
      }

      await ctx.em.persistAndFlush(user);

      return { success: true, emailConsentTimestamp: user.emailConsentTimestamp };
    }),

  // Get email consent status
  getEmailConsent: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    return {
      hasConsent: !!user.emailConsentTimestamp,
      consentTimestamp: user.emailConsentTimestamp,
    };
  }),

  // ============================================
  // Email Change
  // ============================================

  initiateEmailChange: protectedProcedure
    .input(z.object({
      newEmail: z.string().email().max(320),
      currentPassword: z.string().optional(), // Required if user has password auth
    }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // SECURITY: If user has password auth, require current password for email change
      // This prevents account takeover if session is compromised
      if (user.passwordHash) {
        if (!input.currentPassword) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'Current password is required to change email',
          });
        }

        const isValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
        if (!isValid) {
          throw new TRPCError({
            code: 'UNAUTHORIZED',
            message: 'Current password is incorrect',
          });
        }
      }

      const newEmail = normalizeEmail(input.newEmail);

      // Check if new email is same as current
      if (user.email === newEmail) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'New email is the same as your current email',
        });
      }

      // Check if new email is already taken
      const existingUser = await ctx.em.findOne(User, { email: newEmail });
      if (existingUser) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'This email address is already in use',
        });
      }

      // Cancel any existing pending requests for this user
      const existingRequests = await ctx.em.find(EmailChangeRequest, {
        user,
        isUsed: false,
        expiresAt: { $gt: new Date() },
      });
      for (const request of existingRequests) {
        request.isUsed = true;
      }

      // Create new verification token
      const token = randomBytes(32).toString('hex');
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + EMAIL_CHANGE_EXPIRY_HOURS);

      const request = new EmailChangeRequest(user, newEmail, token, expiresAt);
      ctx.em.persist(request);
      await ctx.em.flush();

      // Send verification email to new address
      const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';
      const verificationUrl = `${baseUrl}/verify-email-change?token=${token}`;

      await sendEmailChangeVerificationEmail({
        to: newEmail,
        userName: user.displayName,
        verificationUrl,
        newEmail,
        expiresInHours: EMAIL_CHANGE_EXPIRY_HOURS,
      });

      return { success: true };
    }),

  verifyEmailChange: publicProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const request = await ctx.em.findOne(
        EmailChangeRequest,
        { token: input.token },
        { populate: ['user'] }
      );

      if (!request) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Invalid or expired verification link',
        });
      }

      if (request.isUsed) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This verification link has already been used',
        });
      }

      if (request.expiresAt < new Date()) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This verification link has expired',
        });
      }

      // Check if new email is still available
      const existingUser = await ctx.em.findOne(User, { email: request.newEmail });
      if (existingUser) {
        throw new TRPCError({
          code: 'CONFLICT',
          message: 'This email address is no longer available',
        });
      }

      const oldEmail = request.user.email;

      // Update user's email
      request.user.email = request.newEmail;
      request.user.emailVerified = new Date();
      request.isUsed = true;

      await ctx.em.flush();

      // Send notification to old email address
      await sendEmailChangeNotificationEmail({
        to: oldEmail,
        userName: request.user.displayName,
        newEmail: request.newEmail,
      });

      return { success: true, newEmail: request.newEmail };
    }),

  getPendingEmailChange: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    const pendingRequest = await ctx.em.findOne(EmailChangeRequest, {
      user,
      isUsed: false,
      expiresAt: { $gt: new Date() },
    });

    if (!pendingRequest) {
      return null;
    }

    return {
      newEmail: pendingRequest.newEmail,
      expiresAt: pendingRequest.expiresAt,
      createdAt: pendingRequest.createdAt,
    };
  }),

  cancelEmailChange: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    const pendingRequests = await ctx.em.find(EmailChangeRequest, {
      user,
      isUsed: false,
      expiresAt: { $gt: new Date() },
    });

    for (const request of pendingRequests) {
      request.isUsed = true;
    }

    await ctx.em.flush();

    return { success: true };
  }),

  // ============================================
  // Home Page Preference
  // ============================================

  getHomePagePreference: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    return user.homePagePreference ?? { type: 'dashboard' as const };
  }),

  updateHomePagePreference: protectedProcedure
    .input(
      z.object({
        type: z.enum(['dashboard', 'wishlists', 'groups', 'group']),
        groupId: z.string().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // If type is 'group', validate that groupId is provided and user is a member
      if (input.type === 'group') {
        if (!input.groupId) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'groupId is required when type is "group"',
          });
        }

        // Import GroupMembership to verify membership
        const { GroupMembership } = await import(
          '../../../entities/group/GroupMembership.entity'
        );
        const membership = await ctx.em.findOne(GroupMembership, {
          user,
          group: { id: input.groupId },
        });

        if (!membership) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'You are not a member of this group',
          });
        }
      }

      user.homePagePreference = {
        type: input.type,
        groupId: input.type === 'group' ? input.groupId : undefined,
      };

      await ctx.em.persistAndFlush(user);

      return { success: true, preference: user.homePagePreference };
    }),

  // ============================================
  // Password Authentication
  // ============================================

  hasPassword: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }
    return { hasPassword: !!user.passwordHash };
  }),

  setPassword: protectedProcedure
    .input(
      z.object({
        password: z.string().min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`),
        confirmPassword: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // Check if user already has a password
      if (user.passwordHash) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'You already have a password set. Use change password instead.',
        });
      }

      // Validate passwords match
      if (input.password !== input.confirmPassword) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Passwords do not match',
        });
      }

      // Validate password complexity
      const complexityCheck = validatePasswordComplexity(input.password);
      if (!complexityCheck.valid) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: complexityCheck.message,
        });
      }

      // Hash and save password
      user.passwordHash = await bcrypt.hash(input.password, BCRYPT_ROUNDS);
      await ctx.em.persistAndFlush(user);

      return { success: true };
    }),

  changePassword: protectedProcedure
    .input(
      z.object({
        currentPassword: z.string(),
        newPassword: z.string().min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`),
        confirmPassword: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // Check if user has a password
      if (!user.passwordHash) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'You do not have a password set. Use set password instead.',
        });
      }

      // Verify current password
      const isValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
      if (!isValid) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Current password is incorrect',
        });
      }

      // Validate new passwords match
      if (input.newPassword !== input.confirmPassword) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'New passwords do not match',
        });
      }

      // Validate password complexity
      const complexityCheck = validatePasswordComplexity(input.newPassword);
      if (!complexityCheck.valid) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: complexityCheck.message,
        });
      }

      // Hash and save new password
      user.passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);

      // SECURITY: Increment session version to invalidate all existing sessions
      // This ensures that stolen sessions are invalidated when password is changed
      user.sessionVersion = (user.sessionVersion ?? 0) + 1;
      await ctx.em.persistAndFlush(user);

      return { success: true };
    }),

  removePassword: protectedProcedure
    .input(
      z.object({
        currentPassword: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.em.findOne(User, { email: ctx.user.email });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND' });
      }

      // Check if user has a password
      if (!user.passwordHash) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'You do not have a password to remove',
        });
      }

      // Verify current password
      const isValid = await bcrypt.compare(input.currentPassword, user.passwordHash);
      if (!isValid) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Current password is incorrect',
        });
      }

      // Remove password - user will need to use magic link
      user.passwordHash = undefined;
      await ctx.em.persistAndFlush(user);

      return { success: true };
    }),

  initiatePasswordReset: publicProcedure
    .input(z.object({ email: z.string().email() }))
    .mutation(async ({ ctx, input }) => {
      // Rate limit: 5 requests per 15 minutes per IP
      await enforceRateLimit(
        ctx.em,
        ctx.clientIp,
        'passwordReset',
        rateLimitConfigs.passwordReset
      );

      const email = normalizeEmail(input.email);
      const user = await ctx.em.findOne(User, { email });

      // Always return success to prevent email enumeration
      if (!user) {
        return { success: true };
      }

      // Cancel any existing pending requests for this user
      const existingRequests = await ctx.em.find(PasswordResetRequest, {
        user,
        isUsed: false,
        expiresAt: { $gt: new Date() },
      });
      for (const request of existingRequests) {
        request.isUsed = true;
      }

      // Create new reset token
      const token = randomBytes(32).toString('hex');
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + PASSWORD_RESET_EXPIRY_HOURS);

      const request = new PasswordResetRequest(user, token, expiresAt);
      ctx.em.persist(request);
      await ctx.em.flush();

      // Send reset email
      const baseUrl = process.env.NEXTAUTH_URL || 'https://dib.gifts';
      const resetUrl = `${baseUrl}/auth/reset-password?token=${token}`;

      await sendPasswordResetEmail({
        to: email,
        userName: user.displayName,
        resetUrl,
        expiresInHours: PASSWORD_RESET_EXPIRY_HOURS,
      });

      return { success: true };
    }),

  verifyPasswordReset: publicProcedure
    .input(
      z.object({
        token: z.string(),
        newPassword: z.string().min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`),
        confirmPassword: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const request = await ctx.em.findOne(
        PasswordResetRequest,
        { token: input.token },
        { populate: ['user'] }
      );

      if (!request) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Invalid or expired reset link',
        });
      }

      if (request.isUsed) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This reset link has already been used',
        });
      }

      if (request.expiresAt < new Date()) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'This reset link has expired',
        });
      }

      // Validate passwords match
      if (input.newPassword !== input.confirmPassword) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Passwords do not match',
        });
      }

      // Validate password complexity
      const complexityCheck = validatePasswordComplexity(input.newPassword);
      if (!complexityCheck.valid) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: complexityCheck.message,
        });
      }

      // Hash and save new password
      request.user.passwordHash = await bcrypt.hash(input.newPassword, BCRYPT_ROUNDS);
      request.isUsed = true;

      // SECURITY: Increment session version to invalidate all existing sessions
      request.user.sessionVersion = (request.user.sessionVersion ?? 0) + 1;

      await ctx.em.flush();

      return { success: true };
    }),

  checkPasswordResetToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ ctx, input }) => {
      const request = await ctx.em.findOne(PasswordResetRequest, { token: input.token });

      if (!request) {
        return { valid: false, reason: 'Invalid reset link' };
      }

      if (request.isUsed) {
        return { valid: false, reason: 'This reset link has already been used' };
      }

      if (request.expiresAt < new Date()) {
        return { valid: false, reason: 'This reset link has expired' };
      }

      return { valid: true };
    }),

  // ============================================
  // Bookmarklet Token
  // ============================================

  getBookmarkletToken: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Auto-generate token if it doesn't exist
    if (!user.bookmarkletToken) {
      // Use randomBytes for stronger entropy (256-bit / 64 hex chars)
      user.bookmarkletToken = randomBytes(32).toString('hex');
      user.bookmarkletTokenCreatedAt = new Date();
      await ctx.em.persistAndFlush(user);
    }

    // Calculate expiration date
    let expiresAt: Date | null = null;
    if (user.bookmarkletTokenCreatedAt) {
      expiresAt = new Date(user.bookmarkletTokenCreatedAt);
      expiresAt.setDate(expiresAt.getDate() + BOOKMARKLET_TOKEN_EXPIRY_DAYS);
    }

    return {
      token: user.bookmarkletToken,
      createdAt: user.bookmarkletTokenCreatedAt,
      expiresAt,
    };
  }),

  regenerateBookmarkletToken: protectedProcedure.mutation(async ({ ctx }) => {
    const user = await ctx.em.findOne(User, { email: ctx.user.email });
    if (!user) {
      throw new TRPCError({ code: 'NOT_FOUND' });
    }

    // Generate new token with fresh timestamp using randomBytes for stronger entropy (256-bit / 64 hex chars)
    user.bookmarkletToken = randomBytes(32).toString('hex');
    user.bookmarkletTokenCreatedAt = new Date();
    await ctx.em.persistAndFlush(user);

    // Calculate expiration date
    const expiresAt = new Date(user.bookmarkletTokenCreatedAt);
    expiresAt.setDate(expiresAt.getDate() + BOOKMARKLET_TOKEN_EXPIRY_DAYS);

    return {
      token: user.bookmarkletToken,
      createdAt: user.bookmarkletTokenCreatedAt,
      expiresAt,
    };
  }),

  // Validate bookmarklet token and return user info (public endpoint)
  validateBookmarkletToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ ctx, input }) => {
      // Rate limit: 10 requests per minute per IP
      await enforceRateLimit(
        ctx.em,
        ctx.clientIp,
        'bookmarkletValidation',
        rateLimitConfigs.bookmarkletValidation
      );

      const user = await ctx.em.findOne(User, { bookmarkletToken: input.token });
      if (!user) {
        return { valid: false, expired: false, user: null };
      }

      // Check if token has expired (90 days)
      // If bookmarkletTokenCreatedAt is null, treat as expired for security
      if (!user.bookmarkletTokenCreatedAt) {
        return { valid: false, expired: true, user: null };
      }

      const expiresAt = new Date(user.bookmarkletTokenCreatedAt);
      expiresAt.setDate(expiresAt.getDate() + BOOKMARKLET_TOKEN_EXPIRY_DAYS);

      if (new Date() > expiresAt) {
        return { valid: false, expired: true, user: null };
      }

      return {
        valid: true,
        expired: false,
        user: {
          id: user.id,
          displayName: user.displayName,
          hasShippingAddress: !!user.shippingAddress?.encrypted,
        },
      };
    }),
});
