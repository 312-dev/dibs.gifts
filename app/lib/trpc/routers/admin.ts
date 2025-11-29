import { z } from 'zod';
import bcrypt from 'bcrypt';
import { router } from '../init';
import {
  supportProcedure,
  adminProcedure,
  superAdminProcedure,
  sensitiveAdminProcedure,
  sensitiveSuperAdminProcedure,
  getActiveSupportSessionForGroup,
} from '../middleware/admin';
import { User, SystemRole } from '@/entities/user/User.entity';
import { Group } from '@/entities/group/Group.entity';
import { Wishlist, WishlistStatus } from '@/entities/wishlist/Wishlist.entity';
import { Item } from '@/entities/item/Item.entity';
import { Dib, DibType } from '@/entities/dib/Dib.entity';
import { Comment } from '@/entities/comment/Comment.entity';
import { Event } from '@/entities/event/Event.entity';
import { SupportCode, SupportPermission } from '@/entities/admin/SupportCode.entity';
import { AuditLog, AuditAction } from '@/entities/admin/AuditLog.entity';
import { AdminSession } from '@/entities/admin/AdminSession.entity';
import { LoginHistory } from '@/entities/user/LoginHistory.entity';
import { maskEmail, userToAdminView, generateSupportCode, groupToAdminView, eventToAdminView } from '@/lib/utils/privacy';
import { GroupMembership } from '@/entities/group/GroupMembership.entity';
import { TRPCError } from '@trpc/server';
import { decryptPaymentMethods, PaymentMethods } from '@/lib/utils/encryption';
import { AdminElevationRequest } from '@/entities/admin/AdminElevationRequest.entity';
import { Admin2FAConfig } from '@/entities/admin/Admin2FAConfig.entity';
import { sendAdminElevationEmail } from '@/lib/email/templates/admin-elevation-email';
import {
  send2FaSetupCompleteEmail,
  send2FaResetEmail,
  sendFailed2FaAttemptsEmail,
} from '@/lib/email/templates/two-fa-email';
import { randomBytes } from 'crypto';
import { enforceRateLimit, rateLimitConfigs, getClientIp } from '../middleware/rate-limit';
import {
  generateTotpSecret,
  generateTotpQrCode,
  validateTotpCode,
  encryptTotpSecret,
  decryptTotpSecret,
  formatSecretForDisplay,
} from '@/lib/utils/totp';

/**
 * Get decrypted payment methods from a user, handling both encrypted and legacy plaintext data.
 */
function getDecryptedPaymentMethods(user: User): PaymentMethods {
  if (!user.paymentMethods) {
    return {};
  }

  if (user.paymentMethodsEncrypted) {
    return decryptPaymentMethods(user.paymentMethods as unknown as { encrypted: string });
  }

  // Legacy plaintext data
  return user.paymentMethods;
}

// Elevation duration in minutes
const ELEVATION_DURATION_MINUTES = 15;
const ELEVATION_CODE_EXPIRY_MINUTES = 10;
const BCRYPT_ROUNDS = 12;

/**
 * Admin router for site-wide administration
 * All routes require at least SUPPORT role
 */
export const adminRouter = router({
  /**
   * Get aggregate statistics for the dashboard
   * No personal data exposed - just counts
   */
  getStats: supportProcedure.query(async ({ ctx }) => {
    const em = ctx.em;

    // Get current date ranges
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    // Total counts
    const [
      totalUsers,
      totalGroups,
      totalWishlists,
      totalItems,
    ] = await Promise.all([
      em.count(User, { deletedAt: null }),
      em.count(Group, {}),
      em.count(Wishlist, {}),
      em.count(Item, {}),
    ]);

    // 24h activity
    const [
      newUsersToday,
      newGroupsToday,
      newItemsToday,
      newDibsToday,
    ] = await Promise.all([
      em.count(User, { createdAt: { $gte: oneDayAgo }, deletedAt: null }),
      em.count(Group, { createdAt: { $gte: oneDayAgo } }),
      em.count(Item, { createdAt: { $gte: oneDayAgo } }),
      em.count(Dib, { createdAt: { $gte: oneDayAgo } }),
    ]);

    // Week activity (users with any session update)
    const activeUsersWeek = await em.count(User, {
      updatedAt: { $gte: oneWeekAgo },
      deletedAt: null,
    });

    // Trend calculations (compare last 30 days to previous 30 days)
    const [
      usersLast30Days,
      usersPrev30Days,
      groupsLast30Days,
      groupsPrev30Days,
    ] = await Promise.all([
      em.count(User, { createdAt: { $gte: thirtyDaysAgo }, deletedAt: null }),
      em.count(User, { createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo }, deletedAt: null }),
      em.count(Group, { createdAt: { $gte: thirtyDaysAgo } }),
      em.count(Group, { createdAt: { $gte: sixtyDaysAgo, $lt: thirtyDaysAgo } }),
    ]);

    // Calculate trends
    const usersTrend = usersPrev30Days > 0
      ? { value: Math.round(((usersLast30Days - usersPrev30Days) / usersPrev30Days) * 100), label: 'vs last month' }
      : undefined;

    const groupsTrend = groupsPrev30Days > 0
      ? { value: Math.round(((groupsLast30Days - groupsPrev30Days) / groupsPrev30Days) * 100), label: 'vs last month' }
      : undefined;

    // System status
    const [
      pendingDeletions,
      suspendedUsers,
      activeSupportCodes,
      upcomingEvents,
    ] = await Promise.all([
      em.count(User, { deletedAt: { $ne: null }, deletionScheduledFor: { $gt: now } }),
      em.count(User, { suspendedAt: { $ne: null } }),
      em.count(SupportCode, { expiresAt: { $gt: now }, revokedAt: null, usedAt: null }),
      em.count(Event, { startDate: { $gte: now, $lte: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000) } }),
    ]);

    // Log admin dashboard view
    await em.persistAndFlush(
      new AuditLog(
        (ctx as { adminUser: User }).adminUser,
        AuditAction.ADMIN_LOGIN,
        'admin_dashboard',
        undefined,
        { action: 'viewed_dashboard' }
      )
    );

    return {
      totalUsers,
      totalGroups,
      totalWishlists,
      totalItems,
      newUsersToday,
      newGroupsToday,
      newItemsToday,
      newDibsToday,
      activeUsersWeek,
      usersTrend,
      groupsTrend,
      pendingDeletions,
      suspendedUsers,
      activeSupportCodes,
      upcomingEvents,
    };
  }),

  /**
   * List users with privacy masking
   * Personal data is masked unless accessed via support code
   */
  listUsers: supportProcedure
    .input(
      z.object({
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
        search: z.string().optional(),
        sortBy: z.enum(['createdAt', 'displayName', 'email']).default('createdAt'),
        sortOrder: z.enum(['asc', 'desc']).default('desc'),
        filter: z
          .object({
            suspended: z.boolean().optional(),
            pendingDeletion: z.boolean().optional(),
            role: z.nativeEnum(SystemRole).optional(),
          })
          .optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { cursor = 0, limit, search, sortBy, sortOrder, filter } = input;

      // Build query conditions
      const where: Record<string, unknown> = {};

      if (search) {
        // Search by masked email pattern or display name
        // Note: This is a simple search - in production you might want fuzzy search
        where.$or = [
          { displayName: { $ilike: `%${search}%` } },
          { email: { $ilike: `%${search}%` } },
        ];
      }

      if (filter?.suspended !== undefined) {
        if (filter.suspended) {
          where.suspendedAt = { $ne: null };
        } else {
          where.suspendedAt = null;
        }
      }

      if (filter?.pendingDeletion !== undefined) {
        if (filter.pendingDeletion) {
          where.deletedAt = { $ne: null };
        } else {
          where.deletedAt = null;
        }
      }

      if (filter?.role) {
        where.systemRole = filter.role;
      }

      const [users, total] = await Promise.all([
        em.find(User, where, {
          orderBy: { [sortBy]: sortOrder },
          offset: cursor,
          limit: limit + 1,
        }),
        em.count(User, where),
      ]);

      const hasMore = users.length > limit;
      const items = users.slice(0, limit);

      // Transform users to admin view (with masking)
      const maskedUsers = items.map((user) => userToAdminView(user));

      return {
        items: maskedUsers,
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Get user details (admin view with masking)
   */
  getUser: supportProcedure
    .input(z.object({ userId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      // Log the view
      await em.persistAndFlush(
        new AuditLog(
          (ctx as { adminUser: User }).adminUser,
          AuditAction.USER_VIEWED,
          'user',
          user.id,
          { maskedEmail: maskEmail(user.email) }
        )
      );

      return userToAdminView(user);
    }),

  /**
   * Suspend a user (ADMIN+ required, elevation required)
   */
  suspendUser: sensitiveAdminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      // Cannot suspend super admins
      if (user.systemRole === SystemRole.SUPER_ADMIN) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Cannot suspend a Super Admin',
        });
      }

      // Cannot suspend yourself
      if (user.id === adminUser.id) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot suspend yourself',
        });
      }

      user.suspendedAt = new Date();
      user.suspendedReason = input.reason;
      user.suspendedBy = adminUser.id;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.USER_SUSPENDED,
        'user',
        user.id,
        { reason: input.reason, maskedEmail: maskEmail(user.email) }
      );
      auditLog.affectedUser = user;

      await em.persistAndFlush([user, auditLog]);

      return { success: true };
    }),

  /**
   * Unsuspend a user (ADMIN+ required, elevation required)
   */
  unsuspendUser: sensitiveAdminProcedure
    .input(z.object({ userId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      if (!user.suspendedAt) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'User is not suspended',
        });
      }

      const previousReason = user.suspendedReason;
      user.suspendedAt = undefined;
      user.suspendedReason = undefined;
      user.suspendedBy = undefined;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.USER_UNSUSPENDED,
        'user',
        user.id,
        { previousReason, maskedEmail: maskEmail(user.email) }
      );
      auditLog.affectedUser = user;

      await em.persistAndFlush([user, auditLog]);

      return { success: true };
    }),

  /**
   * Change user's system role (SUPER_ADMIN only, elevation required)
   */
  changeUserRole: sensitiveSuperAdminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        newRole: z.nativeEnum(SystemRole),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      // Cannot change your own role
      if (user.id === adminUser.id) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot change your own role',
        });
      }

      const previousRole = user.systemRole;
      user.systemRole = input.newRole;
      user.systemRoleAssignedAt = new Date();
      user.systemRoleAssignedBy = adminUser.id;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.USER_ROLE_CHANGED,
        'user',
        user.id,
        {
          previousRole,
          newRole: input.newRole,
          maskedEmail: maskEmail(user.email),
        }
      );
      auditLog.affectedUser = user;

      await em.persistAndFlush([user, auditLog]);

      return { success: true };
    }),

  /**
   * Get audit logs (ADMIN+ required)
   */
  getAuditLogs: adminProcedure
    .input(
      z.object({
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
        action: z.nativeEnum(AuditAction).optional(),
        actorId: z.string().uuid().optional(),
        targetType: z.string().optional(),
        targetId: z.string().optional(),
        startDate: z.date().optional(),
        endDate: z.date().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { cursor = 0, limit, action, actorId, targetType, targetId, startDate, endDate } = input;

      const where: Record<string, unknown> = {};

      if (action) where.action = action;
      if (actorId) where.actor = actorId;
      if (targetType) where.targetType = targetType;
      if (targetId) where.targetId = targetId;

      if (startDate || endDate) {
        where.createdAt = {};
        if (startDate) (where.createdAt as Record<string, Date>).$gte = startDate;
        if (endDate) (where.createdAt as Record<string, Date>).$lte = endDate;
      }

      const [logs, total] = await Promise.all([
        em.find(AuditLog, where, {
          orderBy: { createdAt: 'desc' },
          offset: cursor,
          limit: limit + 1,
          populate: ['actor', 'affectedUser'],
        }),
        em.count(AuditLog, where),
      ]);

      const hasMore = logs.length > limit;
      const items = logs.slice(0, limit);

      return {
        items: items.map((log) => ({
          id: log.id,
          action: log.action,
          targetType: log.targetType,
          targetId: log.targetId,
          metadata: log.metadata,
          ipAddress: log.ipAddress,
          userAgent: log.userAgent,
          createdAt: log.createdAt,
          actor: log.actor
            ? {
                id: log.actor.id,
                displayName: log.actor.displayName,
                maskedEmail: maskEmail(log.actor.email),
              }
            : null,
          affectedUser: log.affectedUser
            ? {
                id: log.affectedUser.id,
                displayName: log.affectedUser.displayName,
                maskedEmail: maskEmail(log.affectedUser.email),
              }
            : null,
        })),
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Redeem a support code (SUPPORT+ required)
   * Grants temporary admin access to a specific group
   */
  redeemSupportCode: supportProcedure
    .input(z.object({ code: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;

      const supportCode = await em.findOne(
        SupportCode,
        { code: input.code.toUpperCase().trim() },
        { populate: ['group', 'createdBy'] }
      );

      if (!supportCode) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Invalid support code' });
      }

      // Check if expired
      if (supportCode.expiresAt < new Date()) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Support code has expired' });
      }

      // Check if revoked
      if (supportCode.revokedAt) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Support code has been revoked' });
      }

      // Check if already used
      if (supportCode.usedAt) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Support code has already been used' });
      }

      // Mark as used
      supportCode.usedAt = new Date();
      supportCode.usedBy = adminUser;

      // Find or create admin session and activate support code session
      let adminSession = await em.findOne(AdminSession, { user: adminUser });
      if (!adminSession) {
        // Create a minimal admin session for support code tracking
        adminSession = new AdminSession(adminUser, new Date());
        em.persist(adminSession);
      }

      // Activate the support session
      adminSession.activeSupportGroup = supportCode.group;
      adminSession.activeSupportPermissions = supportCode.permissions;
      adminSession.activeSupportCodeId = supportCode.id;
      adminSession.supportSessionExpiresAt = supportCode.expiresAt;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.SUPPORT_CODE_REDEEMED,
        'group',
        supportCode.group.id,
        {
          supportCodeId: supportCode.id,
          groupName: supportCode.group.name,
          permissions: supportCode.permissions,
          createdByMaskedEmail: maskEmail(supportCode.createdBy.email),
        }
      );
      auditLog.supportCode = supportCode;

      await em.persistAndFlush([supportCode, auditLog]);

      return {
        success: true,
        group: {
          id: supportCode.group.id,
          name: supportCode.group.name,
        },
        permissions: supportCode.permissions,
        expiresAt: supportCode.expiresAt,
        sessionActivated: true,
      };
    }),

  /**
   * List support codes (for admins - shows all; for support - shows redeemed by them)
   */
  listSupportCodes: supportProcedure
    .input(
      z.object({
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
        status: z.enum(['active', 'used', 'expired', 'revoked', 'all']).default('all'),
        groupId: z.string().uuid().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const { cursor = 0, limit, status, groupId } = input;

      const where: Record<string, unknown> = {};
      const now = new Date();

      // For SUPPORT role, only show codes they've redeemed
      // For ADMIN+, show all codes
      if (adminUser.systemRole === SystemRole.SUPPORT) {
        where.usedBy = adminUser.id;
      }

      if (groupId) {
        where.group = groupId;
      }

      switch (status) {
        case 'active':
          where.expiresAt = { $gt: now };
          where.revokedAt = null;
          where.usedAt = null;
          break;
        case 'used':
          where.usedAt = { $ne: null };
          break;
        case 'expired':
          where.expiresAt = { $lte: now };
          where.usedAt = null;
          break;
        case 'revoked':
          where.revokedAt = { $ne: null };
          break;
      }

      const [codes, total, adminSession] = await Promise.all([
        em.find(SupportCode, where, {
          orderBy: { createdAt: 'desc' },
          offset: cursor,
          limit: limit + 1,
          populate: ['group', 'createdBy', 'usedBy'],
        }),
        em.count(SupportCode, where),
        em.findOne(AdminSession, {
          user: adminUser,
          supportSessionExpiresAt: { $gt: now },
        }),
      ]);

      const hasMore = codes.length > limit;
      const items = codes.slice(0, limit);

      return {
        items: items.map((code) => {
          // Check if this specific code has an active session for the current admin
          const hasActiveSession =
            code.usedBy?.id === adminUser.id &&
            adminSession?.activeSupportCodeId === code.id &&
            !code.revokedAt &&
            code.expiresAt > now;

          return {
            id: code.id,
            code: code.code,
            group: { id: code.group.id, name: code.group.name },
            createdBy: {
              id: code.createdBy.id,
              displayName: code.createdBy.displayName,
              maskedEmail: maskEmail(code.createdBy.email),
            },
            usedBy: code.usedBy
              ? {
                  id: code.usedBy.id,
                  displayName: code.usedBy.displayName,
                  maskedEmail: maskEmail(code.usedBy.email),
                }
              : null,
            permissions: code.permissions,
            expiresAt: code.expiresAt,
            revokedAt: code.revokedAt,
            usedAt: code.usedAt,
            createdAt: code.createdAt,
            status: code.revokedAt
              ? 'revoked'
              : code.usedAt
                ? 'used'
                : code.expiresAt < now
                  ? 'expired'
                  : 'active',
            sessionActive: hasActiveSession,
          };
        }),
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Get active support code for a group (the one redeemed by current admin)
   */
  getActiveSupportAccess: supportProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const now = new Date();

      const activeCode = await em.findOne(
        SupportCode,
        {
          group: input.groupId,
          usedBy: adminUser.id,
          expiresAt: { $gt: now },
          revokedAt: null,
        },
        { populate: ['group'] }
      );

      if (!activeCode) {
        return null;
      }

      return {
        id: activeCode.id,
        group: { id: activeCode.group.id, name: activeCode.group.name },
        permissions: activeCode.permissions,
        expiresAt: activeCode.expiresAt,
        usedAt: activeCode.usedAt,
      };
    }),

  /**
   * Revoke a support code (ADMIN+ required)
   */
  revokeSupportCode: adminProcedure
    .input(z.object({ codeId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;

      const supportCode = await em.findOne(SupportCode, { id: input.codeId }, { populate: ['group'] });

      if (!supportCode) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Support code not found' });
      }

      if (supportCode.revokedAt) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Support code already revoked' });
      }

      supportCode.revokedAt = new Date();

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.SUPPORT_CODE_REVOKED,
        'support_code',
        supportCode.id,
        {
          groupId: supportCode.group.id,
          groupName: supportCode.group.name,
          code: supportCode.code,
        }
      );
      auditLog.supportCode = supportCode;

      await em.persistAndFlush([supportCode, auditLog]);

      return { success: true };
    }),

  // ============================================
  // ELEVATION / RE-AUTHENTICATION ENDPOINTS
  // ============================================

  /**
   * Check if the current admin has an elevated session
   */
  checkElevation: supportProcedure.query(async ({ ctx }) => {
    const adminUser = (ctx as { adminUser: User }).adminUser;
    const em = ctx.em;

    const session = await em.findOne(AdminSession, {
      user: adminUser,
      elevatedUntil: { $gt: new Date() },
    });

    return {
      isElevated: !!session,
      elevatedUntil: session?.elevatedUntil || null,
    };
  }),

  /**
   * Request elevation - returns whether password verification is needed
   * Admins with passwords must verify, those using magic link only get auto-elevated
   */
  requestElevation: supportProcedure.mutation(async ({ ctx }) => {
    const adminUser = (ctx as { adminUser: User }).adminUser;

    // Check if user has a password set
    const hasPassword = !!adminUser.passwordHash;

    return {
      requiresPassword: hasPassword,
      // If no password, they'll need to use another verification method
      // (For now, we auto-elevate magic link users but this could be extended)
    };
  }),

  /**
   * Confirm elevation with password
   * Creates an elevated admin session that lasts for ELEVATION_DURATION_MINUTES
   */
  confirmElevation: supportProcedure
    .input(
      z.object({
        password: z.string().min(1),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const em = ctx.em;

      // Verify password
      if (!adminUser.passwordHash) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Account does not have password authentication enabled',
        });
      }

      const isValid = await bcrypt.compare(input.password, adminUser.passwordHash);
      if (!isValid) {
        // Log failed elevation attempt
        const auditLog = new AuditLog(
          adminUser,
          AuditAction.ADMIN_ELEVATED,
          'admin_session',
          undefined,
          { success: false, reason: 'Invalid password' }
        );
        await em.persistAndFlush(auditLog);

        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid password',
        });
      }

      // Create or update elevated session
      const elevatedUntil = new Date(Date.now() + ELEVATION_DURATION_MINUTES * 60 * 1000);

      // Remove any existing sessions for this user
      await em.nativeDelete(AdminSession, { user: adminUser });

      // Create new elevated session
      const session = new AdminSession(adminUser, elevatedUntil);
      // Note: IP address would be set via middleware if available

      // Log successful elevation
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.ADMIN_ELEVATED,
        'admin_session',
        session.id,
        { success: true, elevatedUntil: elevatedUntil.toISOString() }
      );
      auditLog.requiredReauth = true;

      await em.persistAndFlush([session, auditLog]);

      return {
        success: true,
        elevatedUntil,
      };
    }),

  /**
   * Request elevation code for magic link users.
   * Sends a 6-digit verification code to the admin's email.
   */
  requestElevationCode: supportProcedure.mutation(async ({ ctx }) => {
    const adminUser = (ctx as { adminUser: User }).adminUser;
    const em = ctx.em;

    // Rate limit: 3 requests per 15 minutes per user
    await enforceRateLimit(
      em,
      adminUser.id,
      'adminElevationRequest',
      rateLimitConfigs.adminElevationRequest
    );

    // Only allow for users without password
    if (adminUser.passwordHash) {
      throw new TRPCError({
        code: 'BAD_REQUEST',
        message: 'Password verification required - use confirmElevation instead',
      });
    }

    // Generate 6-digit code
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const codeHash = await bcrypt.hash(code, BCRYPT_ROUNDS);
    const expiresAt = new Date(Date.now() + ELEVATION_CODE_EXPIRY_MINUTES * 60 * 1000);

    // Invalidate any existing elevation requests for this user
    await em.nativeDelete(AdminElevationRequest, { user: adminUser });

    // Create new elevation request
    const elevationRequest = new AdminElevationRequest(adminUser, codeHash, expiresAt);
    await em.persistAndFlush(elevationRequest);

    // Send email with code
    await sendAdminElevationEmail({
      to: adminUser.email,
      userName: adminUser.displayName,
      code,
      expiresInMinutes: ELEVATION_CODE_EXPIRY_MINUTES,
    });

    // Log the request (without the code)
    const auditLog = new AuditLog(
      adminUser,
      AuditAction.ADMIN_ELEVATION_REQUESTED,
      'admin_elevation_request',
      elevationRequest.id,
      { maskedEmail: maskEmail(adminUser.email) }
    );
    await em.persistAndFlush(auditLog);

    return {
      success: true,
      expiresAt,
    };
  }),

  /**
   * Confirm elevation with code (for magic link users).
   * Validates the 6-digit code and creates an elevated session.
   */
  confirmElevationCode: supportProcedure
    .input(z.object({ code: z.string().length(6) }))
    .mutation(async ({ ctx, input }) => {
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const em = ctx.em;

      // Rate limit: 5 attempts per 15 minutes per user
      await enforceRateLimit(
        em,
        adminUser.id,
        'adminElevationConfirm',
        rateLimitConfigs.adminElevationConfirm
      );

      // Only allow for users without password
      if (adminUser.passwordHash) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Password verification required - use confirmElevation instead',
        });
      }

      // Find active elevation request
      const elevationRequest = await em.findOne(AdminElevationRequest, {
        user: adminUser,
        usedAt: null,
        expiresAt: { $gt: new Date() },
      });

      if (!elevationRequest) {
        // Log failed attempt
        const auditLog = new AuditLog(
          adminUser,
          AuditAction.ADMIN_ELEVATION_FAILED,
          'admin_elevation_request',
          undefined,
          { reason: 'no_valid_request', maskedEmail: maskEmail(adminUser.email) }
        );
        await em.persistAndFlush(auditLog);

        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'No valid elevation request found. Please request a new code.',
        });
      }

      // Verify the code
      const isValid = await bcrypt.compare(input.code, elevationRequest.codeHash);

      if (!isValid) {
        // Log failed attempt
        const auditLog = new AuditLog(
          adminUser,
          AuditAction.ADMIN_ELEVATION_FAILED,
          'admin_elevation_request',
          elevationRequest.id,
          { reason: 'invalid_code', maskedEmail: maskEmail(adminUser.email) }
        );
        await em.persistAndFlush(auditLog);

        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid verification code',
        });
      }

      // Mark request as used
      elevationRequest.usedAt = new Date();

      // Create elevated session
      const elevatedUntil = new Date(Date.now() + ELEVATION_DURATION_MINUTES * 60 * 1000);

      // Remove any existing sessions for this user
      await em.nativeDelete(AdminSession, { user: adminUser });

      // Create new elevated session
      const session = new AdminSession(adminUser, elevatedUntil);

      // Log elevation
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.ADMIN_ELEVATED,
        'admin_session',
        session.id,
        { success: true, method: 'email_code', elevatedUntil: elevatedUntil.toISOString() }
      );

      await em.persistAndFlush([elevationRequest, session, auditLog]);

      return {
        success: true,
        elevatedUntil,
      };
    }),

  /**
   * End elevated session
   */
  endElevation: supportProcedure.mutation(async ({ ctx }) => {
    const adminUser = (ctx as { adminUser: User }).adminUser;
    const em = ctx.em;

    await em.nativeDelete(AdminSession, { user: adminUser });

    return { success: true };
  }),

  // ============================================
  // LOGIN HISTORY
  // ============================================

  /**
   * Get login history for a user (ADMIN+ required)
   */
  getUserLoginHistory: adminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { userId, cursor = 0, limit } = input;

      const user = await em.findOne(User, { id: userId });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      const [history, total] = await Promise.all([
        em.find(
          LoginHistory,
          { user: userId },
          {
            orderBy: { createdAt: 'desc' },
            offset: cursor,
            limit: limit + 1,
          }
        ),
        em.count(LoginHistory, { user: userId }),
      ]);

      const hasMore = history.length > limit;
      const items = history.slice(0, limit);

      return {
        items: items.map((h) => ({
          id: h.id,
          ipAddress: h.ipAddress,
          deviceType: h.deviceType,
          browser: h.browser,
          os: h.os,
          loginMethod: h.loginMethod,
          success: h.success,
          failureReason: h.failureReason,
          createdAt: h.createdAt,
        })),
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Get own login history (for any admin)
   */
  getMyLoginHistory: supportProcedure
    .input(
      z.object({
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(20),
      })
    )
    .query(async ({ ctx, input }) => {
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const em = ctx.em;
      const { cursor = 0, limit } = input;

      const [history, total] = await Promise.all([
        em.find(
          LoginHistory,
          { user: adminUser },
          {
            orderBy: { createdAt: 'desc' },
            offset: cursor,
            limit: limit + 1,
          }
        ),
        em.count(LoginHistory, { user: adminUser }),
      ]);

      const hasMore = history.length > limit;
      const items = history.slice(0, limit);

      return {
        items: items.map((h) => ({
          id: h.id,
          ipAddress: h.ipAddress,
          deviceType: h.deviceType,
          browser: h.browser,
          os: h.os,
          loginMethod: h.loginMethod,
          success: h.success,
          failureReason: h.failureReason,
          createdAt: h.createdAt,
        })),
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  // ============================================
  // USER FIELD MANAGEMENT (GDPR-compliant)
  // ============================================

  /**
   * Get extended user details (admin view)
   * Includes additional metadata but still masks sensitive data
   */
  getUserDetails: adminProcedure
    .input(z.object({ userId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      // Log the view
      await em.persistAndFlush(
        new AuditLog(
          adminUser,
          AuditAction.USER_VIEWED,
          'user',
          user.id,
          { maskedEmail: maskEmail(user.email), action: 'viewed_details' }
        )
      );

      // Return extended view with masked sensitive data
      const decryptedPaymentMethods = getDecryptedPaymentMethods(user);
      const hasPaymentMethods = !!(
        decryptedPaymentMethods.venmo ||
        decryptedPaymentMethods.paypal ||
        decryptedPaymentMethods.zelle ||
        decryptedPaymentMethods.cashapp
      );

      let status: 'active' | 'suspended' | 'pending_deletion' = 'active';
      if (user.deletedAt || user.deletionScheduledFor) {
        status = 'pending_deletion';
      } else if (user.suspendedAt) {
        status = 'suspended';
      }

      return {
        id: user.id,
        displayName: user.displayName,
        maskedEmail: maskEmail(user.email),
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        status,
        hasPassword: !!user.passwordHash,
        hasAddress: !!user.shippingAddress?.encrypted,
        hasPaymentMethods,
        emailVerified: !!user.emailVerified,
        systemRole: user.systemRole || SystemRole.USER,
        suspendedAt: user.suspendedAt,
        suspendedReason: user.suspendedReason,
        // Extended fields
        birthDate: user.birthDate,
        showAge: user.showAge,
        themePreference: user.themePreference,
        hasCompletedOnboarding: user.hasCompletedOnboarding,
        privacyConsentTimestamp: user.privacyConsentTimestamp,
        emailConsentTimestamp: user.emailConsentTimestamp,
        deletionScheduledFor: user.deletionScheduledFor,
        systemRoleAssignedAt: user.systemRoleAssignedAt,
        avatarStyle: user.avatarStyle,
        allowOfflistIdeas: user.allowOfflistIdeas,
        sessionVersion: user.sessionVersion,
        // Statistics
        stats: {
          paymentMethodsCount: [
            decryptedPaymentMethods.venmo,
            decryptedPaymentMethods.paypal,
            decryptedPaymentMethods.zelle,
            decryptedPaymentMethods.cashapp,
          ].filter(Boolean).length,
        },
      };
    }),

  /**
   * Clear user password (requires elevation)
   * User will need to use magic link or reset password
   */
  clearUserPassword: sensitiveAdminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      if (!user.passwordHash) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'User does not have a password set',
        });
      }

      // Cannot clear super admin password unless you're super admin
      if (user.systemRole === SystemRole.SUPER_ADMIN && adminUser.systemRole !== SystemRole.SUPER_ADMIN) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Cannot clear Super Admin password',
        });
      }

      user.passwordHash = undefined;
      user.sessionVersion = (user.sessionVersion || 0) + 1; // Invalidate all sessions

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.USER_PASSWORD_REMOVED,
        'user',
        user.id,
        { reason: input.reason, maskedEmail: maskEmail(user.email) }
      );
      auditLog.affectedUser = user;

      await em.persistAndFlush([user, auditLog]);

      return { success: true };
    }),

  /**
   * Clear user shipping address (requires elevation)
   */
  clearUserAddress: sensitiveAdminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      if (!user.shippingAddress?.encrypted) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'User does not have an address set',
        });
      }

      user.shippingAddress = { encrypted: '' };

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.USER_ADDRESS_CLEARED,
        'user',
        user.id,
        { reason: input.reason, maskedEmail: maskEmail(user.email) }
      );
      auditLog.affectedUser = user;

      await em.persistAndFlush([user, auditLog]);

      return { success: true };
    }),

  /**
   * Clear user payment methods (requires elevation)
   */
  clearUserPaymentMethods: sensitiveAdminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      const decryptedPaymentMethods = getDecryptedPaymentMethods(user);
      const hasPaymentMethods = !!(
        decryptedPaymentMethods.venmo ||
        decryptedPaymentMethods.paypal ||
        decryptedPaymentMethods.zelle ||
        decryptedPaymentMethods.cashapp
      );

      if (!hasPaymentMethods) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'User does not have payment methods set',
        });
      }

      // Clear payment methods by setting empty object and marking as encrypted
      user.paymentMethods = {};
      user.paymentMethodsEncrypted = false;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.USER_PAYMENT_METHODS_CLEARED,
        'user',
        user.id,
        { reason: input.reason, maskedEmail: maskEmail(user.email) }
      );
      auditLog.affectedUser = user;

      await em.persistAndFlush([user, auditLog]);

      return { success: true };
    }),

  /**
   * Terminate all user sessions (requires elevation)
   * Increments session version to invalidate all existing sessions
   */
  terminateUserSessions: sensitiveAdminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      // Cannot terminate super admin sessions unless you're super admin
      if (user.systemRole === SystemRole.SUPER_ADMIN && adminUser.systemRole !== SystemRole.SUPER_ADMIN) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Cannot terminate Super Admin sessions',
        });
      }

      user.sessionVersion = (user.sessionVersion || 0) + 1;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.USER_ALL_SESSIONS_TERMINATED,
        'user',
        user.id,
        { reason: input.reason, maskedEmail: maskEmail(user.email) }
      );
      auditLog.affectedUser = user;

      await em.persistAndFlush([user, auditLog]);

      return { success: true };
    }),

  /**
   * Cancel scheduled deletion (GDPR recovery)
   * Allows admin to cancel a user's pending deletion before it's processed
   */
  cancelUserDeletion: sensitiveAdminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      if (!user.deletionScheduledFor && !user.deletedAt) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'User does not have a pending deletion',
        });
      }

      // If already past the deletion date, we can't recover
      if (user.deletedAt && new Date() > user.deletedAt) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'User deletion has already been processed and cannot be recovered',
        });
      }

      const previousDeletionDate = user.deletionScheduledFor || user.deletedAt;
      user.deletedAt = undefined;
      user.deletionScheduledFor = undefined;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.USER_UNSUSPENDED, // Using unsuspend action for recovery
        'user',
        user.id,
        {
          action: 'deletion_cancelled',
          reason: input.reason,
          previousDeletionDate: previousDeletionDate?.toISOString(),
          maskedEmail: maskEmail(user.email),
        }
      );
      auditLog.affectedUser = user;

      await em.persistAndFlush([user, auditLog]);

      return { success: true };
    }),

  /**
   * Update user display name (admin edit capability)
   */
  updateUserDisplayName: sensitiveAdminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        displayName: z.string().min(1).max(100),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      const previousName = user.displayName;
      user.displayName = input.displayName;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.USER_CONTACTED, // Using contacted for profile edits
        'user',
        user.id,
        {
          action: 'display_name_changed',
          previousName,
          newName: input.displayName,
          reason: input.reason,
          maskedEmail: maskEmail(user.email),
        }
      );
      auditLog.affectedUser = user;

      await em.persistAndFlush([user, auditLog]);

      return { success: true };
    }),

  // ============================================
  // ANALYTICS (GDPR-compliant aggregate data)
  // ============================================

  /**
   * Get analytics data (aggregate only, no personal data)
   */
  getAnalytics: supportProcedure
    .input(
      z.object({
        period: z.enum(['7d', '30d', '90d', '1y']).default('30d'),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const now = new Date();

      const periodDays: Record<string, number> = {
        '7d': 7,
        '30d': 30,
        '90d': 90,
        '1y': 365,
      };

      const days = periodDays[input.period];
      const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

      // Get daily signups for the period (aggregate counts only)
      const users = await em.find(User, {
        createdAt: { $gte: startDate },
        deletedAt: null,
      }, {
        fields: ['createdAt'],
        orderBy: { createdAt: 'asc' },
      });

      // Group by day
      const signupsByDay: Record<string, number> = {};
      users.forEach((user) => {
        const day = user.createdAt.toISOString().split('T')[0];
        signupsByDay[day] = (signupsByDay[day] || 0) + 1;
      });

      // Get group creation stats
      const groups = await em.find(Group, {
        createdAt: { $gte: startDate },
      }, {
        fields: ['createdAt'],
        orderBy: { createdAt: 'asc' },
      });

      const groupsByDay: Record<string, number> = {};
      groups.forEach((group) => {
        const day = group.createdAt.toISOString().split('T')[0];
        groupsByDay[day] = (groupsByDay[day] || 0) + 1;
      });

      // Get wishlist creation stats
      const wishlists = await em.find(Wishlist, {
        createdAt: { $gte: startDate },
      }, {
        fields: ['createdAt'],
        orderBy: { createdAt: 'asc' },
      });

      const wishlistsByDay: Record<string, number> = {};
      wishlists.forEach((wishlist) => {
        const day = wishlist.createdAt.toISOString().split('T')[0];
        wishlistsByDay[day] = (wishlistsByDay[day] || 0) + 1;
      });

      // Get item creation stats
      const items = await em.find(Item, {
        createdAt: { $gte: startDate },
      }, {
        fields: ['createdAt'],
        orderBy: { createdAt: 'asc' },
      });

      const itemsByDay: Record<string, number> = {};
      items.forEach((item) => {
        const day = item.createdAt.toISOString().split('T')[0];
        itemsByDay[day] = (itemsByDay[day] || 0) + 1;
      });

      // Get dib stats
      const dibs = await em.find(Dib, {
        createdAt: { $gte: startDate },
      }, {
        fields: ['createdAt'],
        orderBy: { createdAt: 'asc' },
      });

      const dibsByDay: Record<string, number> = {};
      dibs.forEach((dib) => {
        const day = dib.createdAt.toISOString().split('T')[0];
        dibsByDay[day] = (dibsByDay[day] || 0) + 1;
      });

      // Generate all days in the period
      const allDays: string[] = [];
      for (let i = 0; i < days; i++) {
        const d = new Date(startDate.getTime() + i * 24 * 60 * 60 * 1000);
        allDays.push(d.toISOString().split('T')[0]);
      }

      // Build timeline data
      const timeline = allDays.map((day) => ({
        date: day,
        signups: signupsByDay[day] || 0,
        groups: groupsByDay[day] || 0,
        wishlists: wishlistsByDay[day] || 0,
        items: itemsByDay[day] || 0,
        dibs: dibsByDay[day] || 0,
      }));

      // Summary totals
      const totals = {
        signups: users.length,
        groups: groups.length,
        wishlists: wishlists.length,
        items: items.length,
        dibs: dibs.length,
      };

      return {
        period: input.period,
        startDate,
        endDate: now,
        timeline,
        totals,
      };
    }),

  /**
   * Get user distribution by role (aggregate)
   */
  getRoleDistribution: adminProcedure.query(async ({ ctx }) => {
    const em = ctx.em;

    const [userCount, supportCount, adminCount, superAdminCount] = await Promise.all([
      em.count(User, { systemRole: SystemRole.USER, deletedAt: null }),
      em.count(User, { systemRole: SystemRole.SUPPORT, deletedAt: null }),
      em.count(User, { systemRole: SystemRole.ADMIN, deletedAt: null }),
      em.count(User, { systemRole: SystemRole.SUPER_ADMIN, deletedAt: null }),
    ]);

    return {
      [SystemRole.USER]: userCount,
      [SystemRole.SUPPORT]: supportCount,
      [SystemRole.ADMIN]: adminCount,
      [SystemRole.SUPER_ADMIN]: superAdminCount,
    };
  }),

  // ============================================
  // ROLE MANAGEMENT (SUPER_ADMIN only)
  // ============================================

  /**
   * List all admin users (SUPER_ADMIN only)
   */
  listAdminUsers: superAdminProcedure.query(async ({ ctx }) => {
    const em = ctx.em;

    const admins = await em.find(
      User,
      {
        systemRole: { $in: [SystemRole.SUPPORT, SystemRole.ADMIN, SystemRole.SUPER_ADMIN] },
        deletedAt: null,
      },
      {
        orderBy: { systemRoleAssignedAt: 'desc' },
      }
    );

    return admins.map((user) => ({
      id: user.id,
      displayName: user.displayName,
      maskedEmail: maskEmail(user.email),
      systemRole: user.systemRole,
      systemRoleAssignedAt: user.systemRoleAssignedAt,
      suspendedAt: user.suspendedAt,
      createdAt: user.createdAt,
    }));
  }),

  /**
   * Promote user to admin role (SUPER_ADMIN only, elevated)
   */
  promoteUser: sensitiveSuperAdminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        newRole: z.enum([SystemRole.SUPPORT, SystemRole.ADMIN]),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      if (user.suspendedAt) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot promote a suspended user',
        });
      }

      const previousRole = user.systemRole;
      user.systemRole = input.newRole;
      user.systemRoleAssignedAt = new Date();
      user.systemRoleAssignedBy = adminUser.id;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.USER_ROLE_CHANGED,
        'user',
        user.id,
        {
          previousRole,
          newRole: input.newRole,
          reason: input.reason,
          maskedEmail: maskEmail(user.email),
        }
      );
      auditLog.affectedUser = user;

      await em.persistAndFlush([user, auditLog]);

      return { success: true };
    }),

  /**
   * Demote admin to regular user (SUPER_ADMIN only, elevated)
   */
  demoteUser: sensitiveSuperAdminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      if (user.id === adminUser.id) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot demote yourself',
        });
      }

      if (user.systemRole === SystemRole.SUPER_ADMIN) {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Cannot demote a Super Admin',
        });
      }

      if (user.systemRole === SystemRole.USER) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'User is already a regular user',
        });
      }

      const previousRole = user.systemRole;
      user.systemRole = SystemRole.USER;
      user.systemRoleAssignedAt = new Date();
      user.systemRoleAssignedBy = adminUser.id;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.USER_ROLE_CHANGED,
        'user',
        user.id,
        {
          previousRole,
          newRole: SystemRole.USER,
          reason: input.reason,
          maskedEmail: maskEmail(user.email),
        }
      );
      auditLog.affectedUser = user;

      await em.persistAndFlush([user, auditLog]);

      return { success: true };
    }),

  // ============================================
  // GROUP MANAGEMENT (Admin view with masking)
  // ============================================

  /**
   * List groups with privacy masking
   */
  listGroups: supportProcedure
    .input(
      z.object({
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
        search: z.string().optional(),
        sortBy: z.enum(['createdAt', 'name', 'memberCount']).default('createdAt'),
        sortOrder: z.enum(['asc', 'desc']).default('desc'),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { cursor = 0, limit, search, sortBy, sortOrder } = input;

      // Build query conditions
      const where: Record<string, unknown> = {};

      if (search) {
        where.$or = [
          { name: { $ilike: `%${search}%` } },
          { description: { $ilike: `%${search}%` } },
        ];
      }

      const [groups, total] = await Promise.all([
        em.find(Group, where, {
          orderBy: sortBy === 'memberCount' ? { createdAt: sortOrder } : { [sortBy]: sortOrder },
          offset: cursor,
          limit: limit + 1,
          populate: ['superAdmin'],
        }),
        em.count(Group, where),
      ]);

      const hasMore = groups.length > limit;
      const items = groups.slice(0, limit);

      // Get counts for each group
      const groupsWithCounts = await Promise.all(
        items.map(async (group) => {
          const [memberCount, eventCount, wishlistCount] = await Promise.all([
            em.count(GroupMembership, { group: group.id }),
            em.count(Event, { group: group.id }),
            em.count(Wishlist, {
              $or: [
                { sharedWithGroupIds: { $contains: [group.id] } },
                { event: { group: group.id } },
              ],
            }),
          ]);
          return groupToAdminView(group, memberCount, eventCount, wishlistCount);
        })
      );

      // Sort by member count if needed
      if (sortBy === 'memberCount') {
        groupsWithCounts.sort((a, b) =>
          sortOrder === 'asc'
            ? a.memberCount - b.memberCount
            : b.memberCount - a.memberCount
        );
      }

      return {
        items: groupsWithCounts,
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Get group details (admin view with masking)
   */
  getGroup: supportProcedure
    .input(z.object({ groupId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const group = await em.findOne(Group, { id: input.groupId }, { populate: ['superAdmin'] });

      if (!group) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });
      }

      // Get counts
      const [memberCount, eventCount, wishlistCount] = await Promise.all([
        em.count(GroupMembership, { group: group.id }),
        em.count(Event, { group: group.id }),
        em.count(Wishlist, {
          $or: [
            { sharedWithGroupIds: { $contains: [group.id] } },
            { event: { group: group.id } },
          ],
        }),
      ]);

      // Log the view
      await em.persistAndFlush(
        new AuditLog(
          adminUser,
          AuditAction.GROUP_VIEWED,
          'group',
          group.id,
          { groupName: group.name }
        )
      );

      return groupToAdminView(group, memberCount, eventCount, wishlistCount);
    }),

  /**
   * Get group members (admin view)
   */
  getGroupMembers: supportProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { groupId, cursor = 0, limit } = input;

      const group = await em.findOne(Group, { id: groupId });
      if (!group) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });
      }

      const [memberships, total] = await Promise.all([
        em.find(
          GroupMembership,
          { group: groupId },
          {
            orderBy: { joinedAt: 'desc' },
            offset: cursor,
            limit: limit + 1,
            populate: ['user'],
          }
        ),
        em.count(GroupMembership, { group: groupId }),
      ]);

      const hasMore = memberships.length > limit;
      const items = memberships.slice(0, limit);

      return {
        items: items.map((m) => ({
          id: m.id,
          role: m.role,
          joinedAt: m.joinedAt,
          user: {
            id: m.user.id,
            displayName: m.perGroupDisplayName || m.user.displayName,
            maskedEmail: maskEmail(m.user.email),
          },
        })),
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Get group events (admin view)
   */
  getGroupEvents: supportProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
        includeDeleted: z.boolean().default(false),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { groupId, cursor = 0, limit, includeDeleted } = input;

      const group = await em.findOne(Group, { id: groupId });
      if (!group) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });
      }

      const where: Record<string, unknown> = { group: groupId };
      if (!includeDeleted) {
        where.deletedAt = null;
      }

      const [events, total] = await Promise.all([
        em.find(Event, where, {
          orderBy: { startDate: 'desc' },
          offset: cursor,
          limit: limit + 1,
          populate: ['createdBy', 'group'],
        }),
        em.count(Event, where),
      ]);

      const hasMore = events.length > limit;
      const items = events.slice(0, limit);

      // Get counts for each event
      const eventsWithCounts = await Promise.all(
        items.map(async (event) => {
          const [wishlistCount, participantCount] = await Promise.all([
            em.count(Wishlist, { event: event.id }),
            em.count(Wishlist, { event: event.id }).then((count) => count), // Participants = unique wishlist owners
          ]);
          return eventToAdminView(event, wishlistCount, participantCount);
        })
      );

      return {
        items: eventsWithCounts,
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Clear group shipping address (requires elevation)
   */
  clearGroupAddress: sensitiveAdminProcedure
    .input(
      z.object({
        groupId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const group = await em.findOne(Group, { id: input.groupId });

      if (!group) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Group not found' });
      }

      if (!group.shippingAddress?.encrypted) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Group does not have a shipping address set',
        });
      }

      group.shippingAddress = { encrypted: '' };

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.GROUP_ADDRESS_CLEARED,
        'group',
        group.id,
        { reason: input.reason, groupName: group.name }
      );

      await em.persistAndFlush([group, auditLog]);

      return { success: true };
    }),

  // ============================================
  // EVENT MANAGEMENT (Admin view with masking)
  // ============================================

  /**
   * List events with privacy masking
   */
  listEvents: supportProcedure
    .input(
      z.object({
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
        search: z.string().optional(),
        sortBy: z.enum(['createdAt', 'startDate', 'name']).default('startDate'),
        sortOrder: z.enum(['asc', 'desc']).default('desc'),
        filter: z
          .object({
            active: z.boolean().optional(),
            upcoming: z.boolean().optional(),
            groupId: z.string().uuid().optional(),
          })
          .optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { cursor = 0, limit, search, sortBy, sortOrder, filter } = input;

      // Build query conditions
      const where: Record<string, unknown> = { deletedAt: null };

      if (search) {
        where.$or = [
          { name: { $ilike: `%${search}%` } },
          { description: { $ilike: `%${search}%` } },
        ];
      }

      if (filter?.active !== undefined) {
        where.isActive = filter.active;
      }

      if (filter?.upcoming) {
        where.startDate = { $gte: new Date() };
      }

      if (filter?.groupId) {
        where.group = filter.groupId;
      }

      const [events, total] = await Promise.all([
        em.find(Event, where, {
          orderBy: { [sortBy]: sortOrder },
          offset: cursor,
          limit: limit + 1,
          populate: ['group', 'createdBy'],
        }),
        em.count(Event, where),
      ]);

      const hasMore = events.length > limit;
      const items = events.slice(0, limit);

      // Get counts for each event
      const eventsWithCounts = await Promise.all(
        items.map(async (event) => {
          const wishlistCount = await em.count(Wishlist, { event: event.id });
          // Count unique participants (wishlist owners)
          const wishlists = await em.find(Wishlist, { event: event.id }, { fields: ['owner'] });
          const uniqueOwners = new Set(wishlists.map((w) => w.owner.id));
          return eventToAdminView(event, wishlistCount, uniqueOwners.size);
        })
      );

      return {
        items: eventsWithCounts,
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Get event details (admin view with masking)
   */
  getEvent: supportProcedure
    .input(z.object({ eventId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const event = await em.findOne(
        Event,
        { id: input.eventId },
        { populate: ['group', 'createdBy'] }
      );

      if (!event) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
      }

      // Get counts
      const wishlistCount = await em.count(Wishlist, { event: event.id });
      const wishlists = await em.find(Wishlist, { event: event.id }, { fields: ['owner'] });
      const uniqueOwners = new Set(wishlists.map((w) => w.owner.id));

      // Log the view
      await em.persistAndFlush(
        new AuditLog(
          adminUser,
          AuditAction.EVENT_VIEWED,
          'event',
          event.id,
          { eventName: event.name, groupId: event.group.id, groupName: event.group.name }
        )
      );

      return eventToAdminView(event, wishlistCount, uniqueOwners.size);
    }),

  /**
   * Get event wishlists (admin view)
   */
  getEventWishlists: supportProcedure
    .input(
      z.object({
        eventId: z.string().uuid(),
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { eventId, cursor = 0, limit } = input;

      const event = await em.findOne(Event, { id: eventId });
      if (!event) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
      }

      const [wishlists, total] = await Promise.all([
        em.find(
          Wishlist,
          { event: eventId },
          {
            orderBy: { createdAt: 'desc' },
            offset: cursor,
            limit: limit + 1,
            populate: ['owner'],
          }
        ),
        em.count(Wishlist, { event: eventId }),
      ]);

      const hasMore = wishlists.length > limit;
      const items = wishlists.slice(0, limit);

      // Get item counts for each wishlist
      const wishlistsWithCounts = await Promise.all(
        items.map(async (wishlist) => {
          const itemCount = await em.count(Item, { wishlist: wishlist.id });
          return {
            id: wishlist.id,
            name: wishlist.name,
            type: wishlist.type,
            status: wishlist.status,
            itemCount,
            owner: {
              id: wishlist.owner.id,
              displayName: wishlist.owner.displayName,
              maskedEmail: maskEmail(wishlist.owner.email),
            },
            createdAt: wishlist.createdAt,
          };
        })
      );

      return {
        items: wishlistsWithCounts,
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Get wishlist details for admin view
   * Requires VIEW_WISHLISTS permission if accessing via support session
   */
  getWishlist: supportProcedure
    .input(z.object({ wishlistId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const em = ctx.em;

      const wishlist = await em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner', 'event', 'event.group'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      // Get support session for the wishlist's group
      const wishlistGroupId = wishlist.event?.group?.id;
      const supportSession = wishlistGroupId
        ? await getActiveSupportSessionForGroup(ctx, wishlistGroupId)
        : null;

      // Check support session permissions if accessing via support code
      if (supportSession) {
        if (!supportSession.permissions.includes(SupportPermission.VIEW_WISHLISTS)) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Support session does not have VIEW_WISHLISTS permission',
          });
        }
      }

      const itemCount = await em.count(Item, { wishlist: wishlist.id });

      return {
        id: wishlist.id,
        name: wishlist.name,
        type: wishlist.type,
        status: wishlist.status,
        itemCount,
        owner: {
          id: wishlist.owner.id,
          displayName: wishlist.owner.displayName,
          maskedEmail: maskEmail(wishlist.owner.email),
        },
        event: wishlist.event ? {
          id: wishlist.event.id,
          name: wishlist.event.name,
          icon: wishlist.event.icon,
        } : null,
        group: wishlist.event?.group ? {
          id: wishlist.event.group.id,
          name: wishlist.event.group.name,
        } : null,
        createdAt: wishlist.createdAt,
        updatedAt: wishlist.updatedAt,
        canEditItems: supportSession?.permissions.includes(SupportPermission.EDIT_ITEMS) ?? false,
      };
    }),

  /**
   * Get wishlist items for admin view
   * Requires VIEW_WISHLISTS permission if accessing via support session
   */
  getWishlistItems: supportProcedure
    .input(
      z.object({
        wishlistId: z.string().uuid(),
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { wishlistId, cursor = 0, limit } = input;

      const wishlist = await em.findOne(
        Wishlist,
        { id: wishlistId },
        { populate: ['event', 'event.group'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      // Get support session for the wishlist's group
      const wishlistGroupId = wishlist.event?.group?.id;
      const supportSession = wishlistGroupId
        ? await getActiveSupportSessionForGroup(ctx, wishlistGroupId)
        : null;

      // Check support session permissions if accessing via support code
      if (supportSession) {
        if (!supportSession.permissions.includes(SupportPermission.VIEW_WISHLISTS)) {
          throw new TRPCError({
            code: 'FORBIDDEN',
            message: 'Support session does not have VIEW_WISHLISTS permission',
          });
        }
      }

      const [items, total] = await Promise.all([
        em.find(
          Item,
          { wishlist: wishlistId },
          {
            orderBy: { sortOrder: 'asc', createdAt: 'desc' },
            offset: cursor,
            limit: limit + 1,
          }
        ),
        em.count(Item, { wishlist: wishlistId }),
      ]);

      const hasMore = items.length > limit;
      const itemsSlice = items.slice(0, limit);

      // Get dib counts for each item
      const itemsWithDibs = await Promise.all(
        itemsSlice.map(async (item) => {
          const dibs = await em.find(Dib, { item: item.id }, { populate: ['user'] });
          const hasPurchasedDib = dibs.some((d) => d.purchased || d.participantPurchased);

          return {
            id: item.id,
            name: item.name,
            notes: item.notes,
            url: item.url,
            price: item.price,
            quantity: item.quantity,
            priority: item.priority,
            thumbnailUrl: item.thumbnailUrl,
            type: item.type,
            dibCount: dibs.length,
            hasPurchasedDib,
            dibberNames: dibs.map((d) => d.user.displayName),
            createdAt: item.createdAt,
          };
        })
      );

      return {
        items: itemsWithDibs,
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
        canEditItems: supportSession?.permissions.includes(SupportPermission.EDIT_ITEMS) ?? false,
      };
    }),

  /**
   * Deactivate event (requires elevation)
   */
  deactivateEvent: sensitiveAdminProcedure
    .input(
      z.object({
        eventId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const event = await em.findOne(Event, { id: input.eventId }, { populate: ['group'] });

      if (!event) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
      }

      if (!event.isActive) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Event is already deactivated',
        });
      }

      event.isActive = false;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.EVENT_DEACTIVATED,
        'event',
        event.id,
        { reason: input.reason, eventName: event.name, groupId: event.group.id }
      );

      await em.persistAndFlush([event, auditLog]);

      return { success: true };
    }),

  /**
   * Reactivate event (requires elevation)
   */
  reactivateEvent: sensitiveAdminProcedure
    .input(
      z.object({
        eventId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const event = await em.findOne(Event, { id: input.eventId }, { populate: ['group'] });

      if (!event) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
      }

      if (event.isActive) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Event is already active',
        });
      }

      if (event.deletedAt) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Cannot reactivate a deleted event',
        });
      }

      event.isActive = true;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.EVENT_REACTIVATED,
        'event',
        event.id,
        { reason: input.reason, eventName: event.name, groupId: event.group.id }
      );

      await em.persistAndFlush([event, auditLog]);

      return { success: true };
    }),

  /**
   * Soft delete event (requires elevation)
   */
  deleteEvent: sensitiveAdminProcedure
    .input(
      z.object({
        eventId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const event = await em.findOne(Event, { id: input.eventId }, { populate: ['group'] });

      if (!event) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
      }

      if (event.deletedAt) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Event is already deleted',
        });
      }

      event.deletedAt = new Date();
      event.isActive = false;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.EVENT_DELETED,
        'event',
        event.id,
        { reason: input.reason, eventName: event.name, groupId: event.group.id }
      );

      await em.persistAndFlush([event, auditLog]);

      return { success: true };
    }),

  // ============================================
  // EXTENDED DASHBOARD STATISTICS
  // ============================================

  /**
   * Get engagement metrics (purchase rates, completion rates, etc.)
   * All aggregate data - no personal information
   */
  getEngagementMetrics: supportProcedure.query(async ({ ctx }) => {
    const em = ctx.em;
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    // Total dibs and purchased dibs
    const [totalDibs, purchasedDibs, totalDibsThisMonth, purchasedDibsThisMonth] =
      await Promise.all([
        em.count(Dib, {}),
        em.count(Dib, { purchased: true }),
        em.count(Dib, { createdAt: { $gte: thirtyDaysAgo } }),
        em.count(Dib, { purchased: true, purchasedAt: { $gte: thirtyDaysAgo } }),
      ]);

    // Total items for ratio
    const totalItems = await em.count(Item, {});

    // Group dibs statistics
    const [groupDibs, completedGroupDibs] = await Promise.all([
      em.count(Dib, { type: DibType.GROUP_INITIATOR }),
      em.count(Dib, { type: DibType.GROUP_INITIATOR, purchased: true }),
    ]);

    // Users who have completed onboarding
    const [totalActiveUsers, onboardedUsers] = await Promise.all([
      em.count(User, { deletedAt: null }),
      em.count(User, { deletedAt: null, hasCompletedOnboarding: true }),
    ]);

    // Calculate rates
    const purchaseRate = totalDibs > 0 ? Math.round((purchasedDibs / totalDibs) * 100) : 0;
    const purchaseRateThisMonth =
      totalDibsThisMonth > 0
        ? Math.round((purchasedDibsThisMonth / totalDibsThisMonth) * 100)
        : 0;
    const groupDibCompletionRate =
      groupDibs > 0 ? Math.round((completedGroupDibs / groupDibs) * 100) : 0;
    const onboardingCompletionRate =
      totalActiveUsers > 0 ? Math.round((onboardedUsers / totalActiveUsers) * 100) : 0;

    return {
      purchaseRate,
      purchaseRateThisMonth,
      groupDibCompletionRate,
      onboardingCompletionRate,
      totals: {
        totalDibs,
        purchasedDibs,
        groupDibs,
        completedGroupDibs,
        totalItems,
        totalActiveUsers,
        onboardedUsers,
      },
    };
  }),

  /**
   * Get user retention by cohort (weekly cohorts)
   * Returns aggregate data only
   */
  getUserRetention: supportProcedure
    .input(z.object({ weeks: z.number().min(4).max(12).default(8) }))
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const now = new Date();
      const { weeks } = input;

      const cohorts: Array<{
        cohortStart: string;
        cohortEnd: string;
        totalUsers: number;
        retainedWeek1: number;
        retainedWeek2: number;
        retainedWeek4: number;
      }> = [];

      // Calculate cohorts for the past N weeks
      for (let i = weeks - 1; i >= 0; i--) {
        const cohortStart = new Date(now.getTime() - (i + 1) * 7 * 24 * 60 * 60 * 1000);
        const cohortEnd = new Date(now.getTime() - i * 7 * 24 * 60 * 60 * 1000);

        // Users who signed up during this week
        const cohortUsers = await em.find(
          User,
          {
            createdAt: { $gte: cohortStart, $lt: cohortEnd },
            deletedAt: null,
          },
          { fields: ['id', 'updatedAt', 'createdAt'] }
        );

        const totalUsers = cohortUsers.length;

        if (totalUsers === 0) {
          cohorts.push({
            cohortStart: cohortStart.toISOString().split('T')[0],
            cohortEnd: cohortEnd.toISOString().split('T')[0],
            totalUsers: 0,
            retainedWeek1: 0,
            retainedWeek2: 0,
            retainedWeek4: 0,
          });
          continue;
        }

        // Check how many users were active in subsequent weeks
        const week1Start = new Date(cohortEnd.getTime());
        const week1End = new Date(cohortEnd.getTime() + 7 * 24 * 60 * 60 * 1000);
        const week2Start = week1End;
        const week2End = new Date(week1End.getTime() + 7 * 24 * 60 * 60 * 1000);
        const week4Start = new Date(week1End.getTime() + 3 * 7 * 24 * 60 * 60 * 1000);
        const week4End = new Date(week4Start.getTime() + 7 * 24 * 60 * 60 * 1000);

        // Count users active in each period (using updatedAt as proxy for activity)
        let retainedWeek1 = 0;
        let retainedWeek2 = 0;
        let retainedWeek4 = 0;

        cohortUsers.forEach((user) => {
          if (user.updatedAt >= week1Start && user.updatedAt < week1End) {
            retainedWeek1++;
          }
          if (user.updatedAt >= week2Start && user.updatedAt < week2End) {
            retainedWeek2++;
          }
          if (user.updatedAt >= week4Start && user.updatedAt < week4End) {
            retainedWeek4++;
          }
        });

        cohorts.push({
          cohortStart: cohortStart.toISOString().split('T')[0],
          cohortEnd: cohortEnd.toISOString().split('T')[0],
          totalUsers,
          retainedWeek1:
            totalUsers > 0 ? Math.round((retainedWeek1 / totalUsers) * 100) : 0,
          retainedWeek2:
            totalUsers > 0 ? Math.round((retainedWeek2 / totalUsers) * 100) : 0,
          retainedWeek4:
            totalUsers > 0 ? Math.round((retainedWeek4 / totalUsers) * 100) : 0,
        });
      }

      return { cohorts };
    }),

  /**
   * Get top groups by activity (aggregate counts only, no member data)
   */
  getTopGroups: supportProcedure
    .input(z.object({ limit: z.number().min(5).max(20).default(10) }))
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { limit } = input;
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      // Get all groups
      const groups = await em.find(
        Group,
        {},
        {
          orderBy: { createdAt: 'desc' },
          limit: 100, // Get more to sort by activity
        }
      );

      // For each group, count recent activity
      const groupStats = await Promise.all(
        groups.map(async (group) => {
          const [eventCount, recentDibs, memberCount] = await Promise.all([
            em.count(Event, { group, deletedAt: null }),
            em.count(Dib, { group, createdAt: { $gte: thirtyDaysAgo } }),
            em.count(GroupMembership, { group: group.id }),
          ]);

          const activityScore = recentDibs * 2 + eventCount + memberCount;

          return {
            id: group.id,
            name: group.name,
            eventCount,
            memberCount,
            recentDibs,
            activityScore,
            createdAt: group.createdAt,
          };
        })
      );

      // Sort by activity score and take top N
      const topGroups = groupStats
        .sort((a, b) => b.activityScore - a.activityScore)
        .slice(0, limit);

      return { groups: topGroups };
    }),

  /**
   * Get item price distribution (aggregate only)
   */
  getPriceDistribution: supportProcedure.query(async ({ ctx }) => {
    const em = ctx.em;

    // Get all items with prices
    const items = await em.find(Item, { price: { $ne: null } }, { fields: ['price'] });

    // Define price ranges
    const ranges = [
      { label: '$0-25', min: 0, max: 25 },
      { label: '$25-50', min: 25, max: 50 },
      { label: '$50-100', min: 50, max: 100 },
      { label: '$100-250', min: 100, max: 250 },
      { label: '$250-500', min: 250, max: 500 },
      { label: '$500+', min: 500, max: Infinity },
    ];

    const distribution = ranges.map((range) => ({
      label: range.label,
      count: items.filter((item) => {
        const price = Number(item.price) || 0;
        return price >= range.min && price < range.max;
      }).length,
    }));

    // Calculate stats
    const prices = items.map((item) => Number(item.price) || 0).filter((p) => p > 0);
    const totalWithPrice = prices.length;
    const totalWithoutPrice =
      (await em.count(Item, { price: null })) + (await em.count(Item, { price: 0 }));

    const avgPrice =
      prices.length > 0
        ? Math.round((prices.reduce((a, b) => a + b, 0) / prices.length) * 100) / 100
        : 0;

    const medianPrice =
      prices.length > 0
        ? (() => {
            const sorted = [...prices].sort((a, b) => a - b);
            const mid = Math.floor(sorted.length / 2);
            return sorted.length % 2 !== 0
              ? sorted[mid]
              : (sorted[mid - 1] + sorted[mid]) / 2;
          })()
        : 0;

    return {
      distribution,
      stats: {
        totalWithPrice,
        totalWithoutPrice,
        avgPrice,
        medianPrice,
        minPrice: prices.length > 0 ? Math.min(...prices) : 0,
        maxPrice: prices.length > 0 ? Math.max(...prices) : 0,
      },
    };
  }),

  /**
   * Get recent signups (display name only, email masked)
   */
  getRecentSignups: supportProcedure
    .input(z.object({ limit: z.number().min(5).max(20).default(10) }))
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { limit } = input;

      const users = await em.find(
        User,
        { deletedAt: null },
        {
          orderBy: { createdAt: 'desc' },
          limit,
          fields: [
            'id',
            'displayName',
            'email',
            'createdAt',
            'hasCompletedOnboarding',
            'emailVerified',
          ],
        }
      );

      return {
        users: users.map((user) => ({
          id: user.id,
          displayName: user.displayName,
          maskedEmail: maskEmail(user.email),
          createdAt: user.createdAt,
          hasCompletedOnboarding: user.hasCompletedOnboarding,
          emailVerified: !!user.emailVerified,
        })),
      };
    }),

  /**
   * Get feature usage statistics (aggregate)
   */
  getFeatureUsage: supportProcedure.query(async ({ ctx }) => {
    const em = ctx.em;

    const [
      usersWithAvatar,
      usersWithBirthday,
      usersWithPreferences,
      itemsWithGroupDibs,
      itemsWithShipDirect,
      eventsTotal,
      eventsWithBanner,
    ] = await Promise.all([
      // User feature adoption
      em.count(User, { customAvatarUrl: { $ne: null }, deletedAt: null }),
      em.count(User, { showAge: true, deletedAt: null }),
      em.count(User, { giftPreferences: { $ne: null }, deletedAt: null }),
      // Item feature usage
      em.count(Item, { allowGroupDibs: true }),
      em.count(Item, { shipDirectlyToOwner: true }),
      // Event stats
      em.count(Event, { deletedAt: null }),
      em.count(Event, { bannerUrl: { $ne: null }, deletedAt: null }),
    ]);

    const totalUsers = await em.count(User, { deletedAt: null });
    const totalGroups = await em.count(Group, {});
    const totalItems = await em.count(Item, {});

    return {
      userFeatures: {
        customAvatar: {
          count: usersWithAvatar,
          percentage: Math.round((usersWithAvatar / totalUsers) * 100) || 0,
        },
        birthdayShared: {
          count: usersWithBirthday,
          percentage: Math.round((usersWithBirthday / totalUsers) * 100) || 0,
        },
        preferencesSet: {
          count: usersWithPreferences,
          percentage: Math.round((usersWithPreferences / totalUsers) * 100) || 0,
        },
      },
      itemFeatures: {
        groupDibsAllowed: {
          count: itemsWithGroupDibs,
          percentage: Math.round((itemsWithGroupDibs / totalItems) * 100) || 0,
        },
        shipDirect: {
          count: itemsWithShipDirect,
          percentage: Math.round((itemsWithShipDirect / totalItems) * 100) || 0,
        },
      },
      eventStats: {
        total: eventsTotal,
        withBanner: eventsWithBanner,
        bannerPercentage: Math.round((eventsWithBanner / eventsTotal) * 100) || 0,
      },
      totals: {
        users: totalUsers,
        groups: totalGroups,
        items: totalItems,
      },
    };
  }),

  /**
   * Get platform health indicators
   */
  getHealthIndicators: supportProcedure.query(async ({ ctx }) => {
    const em = ctx.em;
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const [
      // Stale data indicators
      staleDibs,
      // Error indicators
      failedLogins,
      // Engagement signals
      activeUsersToday,
      activeUsersWeek,
      newCommentsToday,
      purchasesToday,
    ] = await Promise.all([
      // Dibs older than 90 days not purchased
      em.count(Dib, {
        purchased: false,
        createdAt: { $lt: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000) },
      }),
      // Failed logins in last 24h
      em.count(LoginHistory, {
        success: false,
        createdAt: { $gte: oneDayAgo },
      }),
      // Active users metrics
      em.count(User, { updatedAt: { $gte: oneDayAgo }, deletedAt: null }),
      em.count(User, { updatedAt: { $gte: oneWeekAgo }, deletedAt: null }),
      // Engagement
      em.count(Comment, { createdAt: { $gte: oneDayAgo } }),
      em.count(Dib, { purchasedAt: { $gte: oneDayAgo } }),
    ]);

    // Calculate health score (simple weighted average)
    const totalUsers = await em.count(User, { deletedAt: null });
    const dailyActiveRate = totalUsers > 0 ? (activeUsersToday / totalUsers) * 100 : 0;
    const weeklyActiveRate = totalUsers > 0 ? (activeUsersWeek / totalUsers) * 100 : 0;

    // Health indicators
    const healthScore = Math.round(
      Math.min(
        100,
        dailyActiveRate * 2 +
          weeklyActiveRate * 0.5 +
          (staleDibs < 100 ? 20 : staleDibs < 500 ? 10 : 0) +
          (failedLogins < 50 ? 10 : failedLogins < 200 ? 5 : 0)
      )
    );

    return {
      healthScore,
      metrics: {
        dailyActiveRate: Math.round(dailyActiveRate * 10) / 10,
        weeklyActiveRate: Math.round(weeklyActiveRate * 10) / 10,
        staleDibs,
        failedLogins24h: failedLogins,
        newCommentsToday,
        purchasesToday,
      },
      status: healthScore >= 70 ? 'healthy' : healthScore >= 40 ? 'warning' : 'critical',
    };
  }),

  // ============================================
  // GDPR RECOVERY TOOLS
  // ============================================

  /**
   * List archived wishlists for a user (recovery candidates)
   * GDPR: Allows admins to identify lists that can be restored
   */
  getUserArchivedWishlists: adminProcedure
    .input(
      z.object({
        userId: z.string().uuid(),
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { userId, cursor = 0, limit } = input;

      const user = await em.findOne(User, { id: userId });
      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      const [wishlists, total] = await Promise.all([
        em.find(
          Wishlist,
          { owner: userId, status: WishlistStatus.ARCHIVED },
          {
            orderBy: { archivedAt: 'desc' },
            offset: cursor,
            limit: limit + 1,
            populate: ['event'],
          }
        ),
        em.count(Wishlist, { owner: userId, status: WishlistStatus.ARCHIVED }),
      ]);

      const hasMore = wishlists.length > limit;
      const items = wishlists.slice(0, limit);

      // Get item counts for each wishlist
      const wishlistsWithCounts = await Promise.all(
        items.map(async (wishlist) => {
          const itemCount = await em.count(Item, { wishlist: wishlist.id });
          return {
            id: wishlist.id,
            name: wishlist.name,
            type: wishlist.type,
            description: wishlist.description,
            itemCount,
            archivedAt: wishlist.archivedAt,
            createdAt: wishlist.createdAt,
            event: wishlist.event
              ? { id: wishlist.event.id, name: wishlist.event.name }
              : null,
          };
        })
      );

      return {
        items: wishlistsWithCounts,
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Unarchive a wishlist on behalf of a user (GDPR recovery)
   * Requires admin elevation for data restoration
   */
  unarchiveWishlist: sensitiveAdminProcedure
    .input(
      z.object({
        wishlistId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const wishlist = await em.findOne(
        Wishlist,
        { id: input.wishlistId },
        { populate: ['owner'] }
      );

      if (!wishlist) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Wishlist not found' });
      }

      if (wishlist.status !== WishlistStatus.ARCHIVED) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Wishlist is not archived',
        });
      }

      const previousArchivedAt = wishlist.archivedAt;
      wishlist.status = WishlistStatus.ACTIVE;
      wishlist.archivedAt = undefined;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.WISHLIST_UNARCHIVED,
        'wishlist',
        wishlist.id,
        {
          reason: input.reason,
          wishlistName: wishlist.name,
          previousArchivedAt: previousArchivedAt?.toISOString(),
          ownerMaskedEmail: maskEmail(wishlist.owner.email),
        }
      );

      await em.persistAndFlush([wishlist, auditLog]);

      return { success: true };
    }),

  /**
   * List soft-deleted events that can be restored
   * GDPR: Allows admins to identify events that can be recovered
   */
  getDeletedEvents: adminProcedure
    .input(
      z.object({
        groupId: z.string().uuid().optional(),
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { groupId, cursor = 0, limit } = input;

      const where: Record<string, unknown> = {
        deletedAt: { $ne: null },
      };

      if (groupId) {
        where.group = groupId;
      }

      const [events, total] = await Promise.all([
        em.find(Event, where, {
          orderBy: { deletedAt: 'desc' },
          offset: cursor,
          limit: limit + 1,
          populate: ['group', 'createdBy'],
        }),
        em.count(Event, where),
      ]);

      const hasMore = events.length > limit;
      const items = events.slice(0, limit);

      // Get counts for each event
      const eventsWithCounts = await Promise.all(
        items.map(async (event) => {
          const wishlistCount = await em.count(Wishlist, { event: event.id });
          return {
            id: event.id,
            name: event.name,
            description: event.description,
            startDate: event.startDate,
            deletedAt: event.deletedAt,
            createdAt: event.createdAt,
            wishlistCount,
            group: { id: event.group.id, name: event.group.name },
            createdBy: event.createdBy
              ? {
                  id: event.createdBy.id,
                  displayName: event.createdBy.displayName,
                  maskedEmail: maskEmail(event.createdBy.email),
                }
              : null,
          };
        })
      );

      return {
        items: eventsWithCounts,
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Restore a soft-deleted event (GDPR recovery)
   * Requires admin elevation for data restoration
   */
  restoreEvent: sensitiveAdminProcedure
    .input(
      z.object({
        eventId: z.string().uuid(),
        reason: z.string().min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const event = await em.findOne(
        Event,
        { id: input.eventId },
        { populate: ['group'] }
      );

      if (!event) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Event not found' });
      }

      if (!event.deletedAt) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'Event is not deleted',
        });
      }

      const previousDeletedAt = event.deletedAt;
      event.deletedAt = undefined;
      event.isActive = true;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.EVENT_RESTORED,
        'event',
        event.id,
        {
          reason: input.reason,
          eventName: event.name,
          previousDeletedAt: previousDeletedAt.toISOString(),
          groupId: event.group.id,
          groupName: event.group.name,
        }
      );

      await em.persistAndFlush([event, auditLog]);

      return { success: true };
    }),

  /**
   * List users with pending deletion (recovery candidates)
   * GDPR: Allows admins to identify accounts that can be recovered before final deletion
   */
  getUsersPendingDeletion: adminProcedure
    .input(
      z.object({
        cursor: z.number().optional(),
        limit: z.number().min(1).max(100).default(50),
      })
    )
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const { cursor = 0, limit } = input;

      const now = new Date();

      // Users with pending deletion (not yet processed)
      const [users, total] = await Promise.all([
        em.find(
          User,
          {
            $or: [
              { deletionScheduledFor: { $gt: now } },
              { deletedAt: { $ne: null }, deletionScheduledFor: { $gt: now } },
            ],
          },
          {
            orderBy: { deletionScheduledFor: 'asc' },
            offset: cursor,
            limit: limit + 1,
          }
        ),
        em.count(User, {
          $or: [
            { deletionScheduledFor: { $gt: now } },
            { deletedAt: { $ne: null }, deletionScheduledFor: { $gt: now } },
          ],
        }),
      ]);

      const hasMore = users.length > limit;
      const items = users.slice(0, limit);

      // Get counts for each user
      const usersWithCounts = await Promise.all(
        items.map(async (user) => {
          const [wishlistCount, dibCount] = await Promise.all([
            em.count(Wishlist, { owner: user.id }),
            em.count(Dib, { user: user.id }),
          ]);
          return {
            id: user.id,
            displayName: user.displayName,
            maskedEmail: maskEmail(user.email),
            createdAt: user.createdAt,
            deletedAt: user.deletedAt,
            deletionScheduledFor: user.deletionScheduledFor,
            wishlistCount,
            dibCount,
            daysUntilDeletion: user.deletionScheduledFor
              ? Math.ceil(
                  (user.deletionScheduledFor.getTime() - now.getTime()) /
                    (1000 * 60 * 60 * 24)
                )
              : null,
          };
        })
      );

      return {
        items: usersWithCounts,
        nextCursor: hasMore ? cursor + limit : undefined,
        total,
      };
    }),

  /**
   * Get user recovery summary - overview of recoverable data for a user
   * Useful for support to quickly see what can be recovered
   */
  getUserRecoverySummary: adminProcedure
    .input(z.object({ userId: z.string().uuid() }))
    .query(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const user = await em.findOne(User, { id: input.userId });

      if (!user) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'User not found' });
      }

      // Get counts of recoverable data
      const [
        archivedWishlistCount,
        activeWishlistCount,
        totalItemCount,
        totalDibCount,
      ] = await Promise.all([
        em.count(Wishlist, { owner: user.id, status: WishlistStatus.ARCHIVED }),
        em.count(Wishlist, { owner: user.id, status: WishlistStatus.ACTIVE }),
        em.count(Item, { wishlist: { owner: user.id } }),
        em.count(Dib, { user: user.id }),
      ]);

      // Log the view
      await em.persistAndFlush(
        new AuditLog(
          adminUser,
          AuditAction.USER_VIEWED,
          'user',
          user.id,
          { action: 'viewed_recovery_summary', maskedEmail: maskEmail(user.email) }
        )
      );

      return {
        user: {
          id: user.id,
          displayName: user.displayName,
          maskedEmail: maskEmail(user.email),
          status: user.deletionScheduledFor
            ? 'pending_deletion'
            : user.suspendedAt
              ? 'suspended'
              : 'active',
          deletionScheduledFor: user.deletionScheduledFor,
          canCancelDeletion: !!(user.deletionScheduledFor && user.deletionScheduledFor > new Date()),
        },
        recoveryOptions: {
          archivedWishlists: {
            count: archivedWishlistCount,
            canRecover: archivedWishlistCount > 0,
          },
          pendingDeletion: {
            canCancel: !!(user.deletionScheduledFor && user.deletionScheduledFor > new Date()),
            scheduledFor: user.deletionScheduledFor,
          },
        },
        dataOverview: {
          activeWishlists: activeWishlistCount,
          archivedWishlists: archivedWishlistCount,
          totalItems: totalItemCount,
          totalDibs: totalDibCount,
        },
      };
    }),

  /**
   * Get the current active support session
   */
  getActiveSupportSession: supportProcedure.query(async ({ ctx }) => {
    const em = ctx.em;
    const adminUser = (ctx as { adminUser: User }).adminUser;

    const adminSession = await em.findOne(
      AdminSession,
      {
        user: adminUser,
        supportSessionExpiresAt: { $gt: new Date() },
        activeSupportGroup: { $ne: null },
      },
      { populate: ['activeSupportGroup'] }
    );

    if (!adminSession?.activeSupportGroup || !adminSession.activeSupportCodeId) {
      return null;
    }

    // Verify the support code is still valid
    const supportCode = await em.findOne(SupportCode, {
      id: adminSession.activeSupportCodeId,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });

    if (!supportCode) {
      // Clear invalid session
      adminSession.activeSupportGroup = undefined;
      adminSession.activeSupportPermissions = undefined;
      adminSession.activeSupportCodeId = undefined;
      adminSession.supportSessionExpiresAt = undefined;
      await em.flush();
      return null;
    }

    return {
      groupId: adminSession.activeSupportGroup.id,
      groupName: adminSession.activeSupportGroup.name,
      permissions: adminSession.activeSupportPermissions || [],
      supportCodeId: adminSession.activeSupportCodeId,
      expiresAt: adminSession.supportSessionExpiresAt,
    };
  }),

  /**
   * Deactivate the current support session
   */
  deactivateSupportSession: supportProcedure.mutation(async ({ ctx }) => {
    const em = ctx.em;
    const adminUser = (ctx as { adminUser: User }).adminUser;

    const adminSession = await em.findOne(AdminSession, { user: adminUser });

    if (!adminSession) {
      return { success: true, message: 'No active session' };
    }

    const previousGroupId = adminSession.activeSupportGroup?.id;

    // Clear support session fields
    adminSession.activeSupportGroup = undefined;
    adminSession.activeSupportPermissions = undefined;
    adminSession.activeSupportCodeId = undefined;
    adminSession.supportSessionExpiresAt = undefined;

    // Log the action if there was an active session
    if (previousGroupId) {
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.SUPPORT_CODE_REDEEMED, // Reusing action type, metadata clarifies
        'admin_session',
        adminSession.id,
        {
          action: 'deactivate_support_session',
          previousGroupId,
        }
      );
      em.persist(auditLog);
    }

    await em.flush();

    return { success: true, message: 'Support session deactivated' };
  }),

  /**
   * Activate a previously redeemed support code session
   * Allows switching between redeemed codes without re-entering codes
   */
  activateSupportSession: supportProcedure
    .input(z.object({ supportCodeId: z.string().uuid() }))
    .mutation(async ({ ctx, input }) => {
      const em = ctx.em;
      const adminUser = (ctx as { adminUser: User }).adminUser;

      // Find the support code - must be redeemed by this user and still valid
      const supportCode = await em.findOne(
        SupportCode,
        {
          id: input.supportCodeId,
          usedBy: adminUser,
          revokedAt: null,
          expiresAt: { $gt: new Date() },
        },
        { populate: ['group'] }
      );

      if (!supportCode) {
        throw new TRPCError({
          code: 'NOT_FOUND',
          message: 'Support code not found, expired, or not redeemed by you',
        });
      }

      // Find or create admin session
      let adminSession = await em.findOne(AdminSession, { user: adminUser });
      if (!adminSession) {
        adminSession = new AdminSession(adminUser, new Date());
        em.persist(adminSession);
      }

      // Activate the support session
      adminSession.activeSupportGroup = supportCode.group;
      adminSession.activeSupportPermissions = supportCode.permissions;
      adminSession.activeSupportCodeId = supportCode.id;
      adminSession.supportSessionExpiresAt = supportCode.expiresAt;

      // Log the action
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.SUPPORT_CODE_REDEEMED,
        'group',
        supportCode.group.id,
        {
          action: 'activate_support_session',
          supportCodeId: supportCode.id,
          groupName: supportCode.group.name,
          permissions: supportCode.permissions,
        }
      );
      em.persist(auditLog);

      await em.flush();

      return {
        success: true,
        group: {
          id: supportCode.group.id,
          name: supportCode.group.name,
        },
        permissions: supportCode.permissions,
        expiresAt: supportCode.expiresAt,
      };
    }),

  /**
   * List redeemed support codes that can be activated
   */
  listRedeemableSupportCodes: supportProcedure.query(async ({ ctx }) => {
    const em = ctx.em;
    const adminUser = (ctx as { adminUser: User }).adminUser;

    const codes = await em.find(
      SupportCode,
      {
        usedBy: adminUser,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      },
      {
        populate: ['group'],
        orderBy: { expiresAt: 'desc' },
      }
    );

    // Get the active session to mark which one is active
    const adminSession = await em.findOne(AdminSession, {
      user: adminUser,
      supportSessionExpiresAt: { $gt: new Date() },
    });

    return codes.map((code) => ({
      id: code.id,
      group: {
        id: code.group.id,
        name: code.group.name,
      },
      permissions: code.permissions,
      expiresAt: code.expiresAt,
      isActive: adminSession?.activeSupportCodeId === code.id,
    }));
  }),

  // ============================================
  // TWO-FACTOR AUTHENTICATION (2FA)
  // ============================================

  /**
   * Get 2FA status for the current admin user.
   * Returns whether 2FA is enabled and if setup is required.
   */
  getTwoFaStatus: supportProcedure.query(async ({ ctx }) => {
    const adminUser = (ctx as { adminUser: User }).adminUser;
    const em = ctx.em;

    const config = await em.findOne(Admin2FAConfig, { user: adminUser });

    // Check if we have a valid 2FA verified session
    const adminSession = await em.findOne(AdminSession, {
      user: adminUser,
      twoFaVerifiedAt: { $gt: new Date(Date.now() - 10 * 60 * 1000) }, // 10 minutes
    });

    return {
      // 2FA config status
      enabled: config?.enabled ?? false,
      isEnabled: config?.enabled ?? false,
      enabledAt: config?.setupCompletedAt ?? null,
      setupCompletedAt: config?.setupCompletedAt ?? null,
      requiresSetup: !config?.enabled,
      // Session verification status
      twoFaVerified: !!adminSession,
      isVerified: !!adminSession,
      verifiedAt: adminSession?.twoFaVerifiedAt ?? null,
      // Required if enabled but not verified
      twoFaRequired: config?.enabled === true && !adminSession,
      // Lockout status
      lockedUntil: config?.lockedUntil ?? null,
    };
  }),

  /**
   * Start 2FA setup - generates a new TOTP secret and QR code.
   * The secret is stored temporarily (unencrypted) until confirmed.
   */
  startTwoFaSetup: supportProcedure.mutation(async ({ ctx }) => {
    const adminUser = (ctx as { adminUser: User }).adminUser;
    const em = ctx.em;

    // Rate limit: 3 setup attempts per hour
    await enforceRateLimit(
      em,
      adminUser.id,
      'twoFaSetup',
      rateLimitConfigs.twoFaSetup
    );

    // Generate new TOTP secret
    const secret = generateTotpSecret();

    // Generate QR code
    const qrCodeDataUrl = await generateTotpQrCode(secret, adminUser.email);

    // Remove any existing config for this user (start fresh)
    await em.nativeDelete(Admin2FAConfig, { user: adminUser });

    // Create a new pending config with the secret (encrypted)
    const config = new Admin2FAConfig(adminUser, encryptTotpSecret(secret));
    config.enabled = false; // Not yet enabled until verified
    await em.persistAndFlush(config);

    return {
      secret: formatSecretForDisplay(secret),
      qrCode: qrCodeDataUrl,
      configId: config.id,
    };
  }),

  /**
   * Complete 2FA setup - verify the code and enable 2FA.
   */
  completeTwoFaSetup: supportProcedure
    .input(z.object({ code: z.string().length(6) }))
    .mutation(async ({ ctx, input }) => {
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const em = ctx.em;

      // Rate limit: 5 verification attempts per 15 minutes
      await enforceRateLimit(
        em,
        adminUser.id,
        'twoFaVerification',
        rateLimitConfigs.twoFaVerification
      );

      // Find pending 2FA config
      const config = await em.findOne(Admin2FAConfig, {
        user: adminUser,
        enabled: false,
      });

      if (!config) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: 'No pending 2FA setup found. Please start setup again.',
        });
      }

      // Check if locked out
      if (config.lockedUntil && config.lockedUntil > new Date()) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `Too many failed attempts. Try again after ${config.lockedUntil.toLocaleTimeString()}.`,
        });
      }

      // Decrypt and validate the code
      const secret = decryptTotpSecret(config.totpSecretEncrypted);
      const counter = validateTotpCode(secret, input.code, config.lastUsedCounter);

      if (counter === null) {
        // Invalid code - increment failed attempts
        config.failedAttempts++;

        // Progressive lockout
        if (config.failedAttempts >= 10) {
          config.lockedUntil = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        } else if (config.failedAttempts >= 5) {
          config.lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
        }

        await em.persistAndFlush(config);

        // Log failed attempt
        const auditLog = new AuditLog(
          adminUser,
          AuditAction.ADMIN_ELEVATION_FAILED,
          'admin_2fa_setup',
          config.id,
          { reason: 'invalid_code', failedAttempts: config.failedAttempts }
        );
        await em.persistAndFlush(auditLog);

        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid verification code. Please try again.',
        });
      }

      // Valid code - enable 2FA
      config.enabled = true;
      config.setupCompletedAt = new Date();
      config.lastUsedCounter = counter;
      config.failedAttempts = 0;
      config.lockedUntil = undefined;

      // Create or update admin session with 2FA verification
      let adminSession = await em.findOne(AdminSession, { user: adminUser });
      if (!adminSession) {
        const elevatedUntil = new Date(Date.now() + ELEVATION_DURATION_MINUTES * 60 * 1000);
        adminSession = new AdminSession(adminUser, elevatedUntil);
      }
      adminSession.twoFaVerifiedAt = new Date();

      // Log success
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.ADMIN_ELEVATED,
        'admin_2fa_config',
        config.id,
        { action: '2fa_setup_completed', maskedEmail: maskEmail(adminUser.email) }
      );

      await em.persistAndFlush([config, adminSession, auditLog]);

      // Send confirmation email
      send2FaSetupCompleteEmail({
        to: adminUser.email,
        userName: adminUser.displayName,
        ipAddress: ctx.clientIp,
        timestamp: new Date(),
      }).catch((err) => {
        console.error('[2FA] Failed to send setup complete email:', err);
      });

      return {
        success: true,
        enabledAt: config.setupCompletedAt,
      };
    }),

  /**
   * Verify 2FA code - used after inactivity timeout to re-verify.
   */
  verifyTwoFa: supportProcedure
    .input(z.object({ code: z.string().length(6) }))
    .mutation(async ({ ctx, input }) => {
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const em = ctx.em;

      // Rate limit: 5 verification attempts per 15 minutes
      await enforceRateLimit(
        em,
        adminUser.id,
        'twoFaVerification',
        rateLimitConfigs.twoFaVerification
      );

      // Find enabled 2FA config
      const config = await em.findOne(Admin2FAConfig, {
        user: adminUser,
        enabled: true,
      });

      if (!config) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: '2FA is not enabled for this account.',
        });
      }

      // Check if locked out
      if (config.lockedUntil && config.lockedUntil > new Date()) {
        throw new TRPCError({
          code: 'TOO_MANY_REQUESTS',
          message: `Too many failed attempts. Try again after ${config.lockedUntil.toLocaleTimeString()}.`,
        });
      }

      // Decrypt and validate the code
      const secret = decryptTotpSecret(config.totpSecretEncrypted);
      const counter = validateTotpCode(secret, input.code, config.lastUsedCounter);

      if (counter === null) {
        // Invalid code - increment failed attempts
        config.failedAttempts++;

        // Progressive lockout
        if (config.failedAttempts >= 10) {
          config.lockedUntil = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
        } else if (config.failedAttempts >= 5) {
          config.lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
        }

        await em.persistAndFlush(config);

        // Log failed attempt
        const auditLog = new AuditLog(
          adminUser,
          AuditAction.ADMIN_ELEVATION_FAILED,
          'admin_2fa_verification',
          config.id,
          { reason: 'invalid_code', failedAttempts: config.failedAttempts }
        );
        await em.persistAndFlush(auditLog);

        // Send email notification on lockout (5+ failed attempts)
        if (config.failedAttempts >= 5) {
          sendFailed2FaAttemptsEmail({
            to: adminUser.email,
            userName: adminUser.displayName,
            failedAttempts: config.failedAttempts,
            lockedUntil: config.lockedUntil,
            ipAddress: ctx.clientIp,
            timestamp: new Date(),
          }).catch((err) => {
            console.error('[2FA] Failed to send failed attempts email:', err);
          });
        }

        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid verification code. Please try again.',
        });
      }

      // Valid code - update session
      config.lastUsedCounter = counter;
      config.failedAttempts = 0;
      config.lockedUntil = undefined;

      // Find or create admin session
      let adminSession = await em.findOne(AdminSession, { user: adminUser });
      if (!adminSession) {
        const elevatedUntil = new Date(Date.now() + ELEVATION_DURATION_MINUTES * 60 * 1000);
        adminSession = new AdminSession(adminUser, elevatedUntil);
      }
      adminSession.twoFaVerifiedAt = new Date();

      // Update elevated time as well
      adminSession.elevatedUntil = new Date(Date.now() + ELEVATION_DURATION_MINUTES * 60 * 1000);

      // Log success
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.ADMIN_ELEVATED,
        'admin_2fa_verification',
        config.id,
        { action: '2fa_verified', maskedEmail: maskEmail(adminUser.email) }
      );

      await em.persistAndFlush([config, adminSession, auditLog]);

      return {
        success: true,
        verifiedAt: adminSession.twoFaVerifiedAt,
        elevatedUntil: adminSession.elevatedUntil,
      };
    }),

  /**
   * Reset 2FA - requires current code to verify before allowing reset.
   * This starts a new setup flow.
   */
  resetTwoFa: supportProcedure
    .input(z.object({ currentCode: z.string().length(6) }))
    .mutation(async ({ ctx, input }) => {
      const adminUser = (ctx as { adminUser: User }).adminUser;
      const em = ctx.em;

      // Rate limit
      await enforceRateLimit(
        em,
        adminUser.id,
        'twoFaVerification',
        rateLimitConfigs.twoFaVerification
      );

      // Find enabled 2FA config
      const config = await em.findOne(Admin2FAConfig, {
        user: adminUser,
        enabled: true,
      });

      if (!config) {
        throw new TRPCError({
          code: 'BAD_REQUEST',
          message: '2FA is not enabled for this account.',
        });
      }

      // Verify current code
      const secret = decryptTotpSecret(config.totpSecretEncrypted);
      const counter = validateTotpCode(secret, input.currentCode, config.lastUsedCounter);

      if (counter === null) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid current code. Please enter your current 2FA code.',
        });
      }

      // Delete the old config to start fresh
      await em.removeAndFlush(config);

      // Log the reset
      const auditLog = new AuditLog(
        adminUser,
        AuditAction.ADMIN_ELEVATED,
        'admin_2fa_config',
        config.id,
        { action: '2fa_reset', maskedEmail: maskEmail(adminUser.email) }
      );
      await em.persistAndFlush(auditLog);

      // Send reset notification email
      send2FaResetEmail({
        to: adminUser.email,
        userName: adminUser.displayName,
        ipAddress: ctx.clientIp,
        timestamp: new Date(),
      }).catch((err) => {
        console.error('[2FA] Failed to send reset email:', err);
      });

      return {
        success: true,
        message: 'Two-factor authentication has been reset. Please set up 2FA again.',
      };
    }),
});
