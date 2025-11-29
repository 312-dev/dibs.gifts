import { TRPCError } from '@trpc/server';
import { middleware, protectedProcedure } from '../init';
import { User, SystemRole } from '@/entities/user/User.entity';
import { AdminSession } from '@/entities/admin/AdminSession.entity';
import { SupportCode } from '@/entities/admin/SupportCode.entity';
import { Admin2FAConfig } from '@/entities/admin/Admin2FAConfig.entity';
import { ActiveSupportSession } from '../context';

// 2FA session timeout in milliseconds (10 minutes)
const TWO_FA_SESSION_TIMEOUT = 10 * 60 * 1000;

// Role hierarchy: SUPER_ADMIN > ADMIN > SUPPORT > USER
const roleHierarchy: Record<SystemRole, number> = {
  [SystemRole.USER]: 0,
  [SystemRole.SUPPORT]: 1,
  [SystemRole.ADMIN]: 2,
  [SystemRole.SUPER_ADMIN]: 3,
};

/**
 * Checks if a user has at least the required role level
 */
export function hasMinimumRole(userRole: SystemRole | undefined, requiredRole: SystemRole): boolean {
  const userLevel = roleHierarchy[userRole || SystemRole.USER];
  const requiredLevel = roleHierarchy[requiredRole];
  return userLevel >= requiredLevel;
}

/**
 * Middleware that requires a minimum system role
 */
export const requireRole = (minimumRole: SystemRole) =>
  middleware(async ({ ctx, next }) => {
    if (!ctx.session?.user?.email) {
      throw new TRPCError({ code: 'UNAUTHORIZED' });
    }

    // Fetch full user with systemRole
    const user = await ctx.em.findOne(User, { email: ctx.session.user.email });
    if (!user) {
      throw new TRPCError({ code: 'UNAUTHORIZED' });
    }

    const userRoleLevel = roleHierarchy[user.systemRole || SystemRole.USER];
    const requiredRoleLevel = roleHierarchy[minimumRole];

    if (userRoleLevel < requiredRoleLevel) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: `This action requires ${minimumRole} role or higher`,
      });
    }

    // Check if user is suspended
    if (user.suspendedAt) {
      throw new TRPCError({
        code: 'FORBIDDEN',
        message: 'Your account has been suspended',
      });
    }

    return next({
      ctx: {
        ...ctx,
        adminUser: user,
      },
    });
  });

/**
 * Middleware that requires 2FA to be enabled and verified within the timeout window.
 * All admin users must have 2FA enabled and verified.
 */
export const requireTwoFa = middleware(async ({ ctx, next }) => {
  // First ensure we have an admin user in context
  const adminUser = (ctx as { adminUser?: User }).adminUser;
  if (!adminUser) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Admin user context not found',
    });
  }

  // Check if 2FA is enabled for this user
  const twoFaConfig = await ctx.em.findOne(Admin2FAConfig, {
    user: adminUser,
    enabled: true,
  });

  if (!twoFaConfig) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'TWO_FA_SETUP_REQUIRED',
    });
  }

  // Check for valid admin session with 2FA verification
  const session = await ctx.em.findOne(AdminSession, {
    user: adminUser,
    elevatedUntil: { $gt: new Date() },
  });

  if (!session) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'TWO_FA_REQUIRED',
    });
  }

  // Check if 2FA was verified within the timeout window
  if (!session.twoFaVerifiedAt) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'TWO_FA_REQUIRED',
    });
  }

  const twoFaExpiresAt = new Date(session.twoFaVerifiedAt.getTime() + TWO_FA_SESSION_TIMEOUT);
  if (new Date() > twoFaExpiresAt) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'TWO_FA_REQUIRED',
    });
  }

  return next({
    ctx: {
      ...ctx,
      adminSession: session,
      twoFaConfig,
    },
  });
});

/**
 * Middleware that requires re-authentication for sensitive operations.
 * Also requires valid 2FA verification.
 */
export const requireElevated = middleware(async ({ ctx, next }) => {
  // First ensure we have an admin user in context
  const adminUser = (ctx as { adminUser?: User }).adminUser;
  if (!adminUser) {
    throw new TRPCError({
      code: 'INTERNAL_SERVER_ERROR',
      message: 'Admin user context not found',
    });
  }

  // Check if 2FA is enabled for this user
  const twoFaConfig = await ctx.em.findOne(Admin2FAConfig, {
    user: adminUser,
    enabled: true,
  });

  if (!twoFaConfig) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'TWO_FA_SETUP_REQUIRED',
    });
  }

  // Check for valid elevated session
  const session = await ctx.em.findOne(AdminSession, {
    user: adminUser,
    elevatedUntil: { $gt: new Date() },
  });

  if (!session) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'REAUTH_REQUIRED',
    });
  }

  // Check if 2FA was verified within the timeout window
  if (!session.twoFaVerifiedAt) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'TWO_FA_REQUIRED',
    });
  }

  const twoFaExpiresAt = new Date(session.twoFaVerifiedAt.getTime() + TWO_FA_SESSION_TIMEOUT);
  if (new Date() > twoFaExpiresAt) {
    throw new TRPCError({
      code: 'PRECONDITION_FAILED',
      message: 'TWO_FA_REQUIRED',
    });
  }

  return next({
    ctx: {
      ...ctx,
      adminSession: session,
      twoFaConfig,
    },
  });
});

// Convenience procedures for different admin roles

/**
 * Procedure for SUPPORT role and above
 * - Can view user lists (masked)
 * - Can redeem support codes
 * - Can view analytics
 * - Can contact users
 *
 * Note: Does NOT require 2FA to allow 2FA setup/management endpoints
 */
export const supportProcedure = protectedProcedure.use(requireRole(SystemRole.SUPPORT));

/**
 * Procedure for SUPPORT role and above with 2FA verification required
 * Use for most admin operations after 2FA is set up
 */
export const secureSupportProcedure = supportProcedure.use(requireTwoFa);

/**
 * Procedure for ADMIN role and above
 * - All SUPPORT permissions
 * - Can suspend/unsuspend users
 * - Can clear sensitive fields
 * - Can send email templates
 * - Can dissolve groups (via support code)
 */
export const adminProcedure = protectedProcedure.use(requireRole(SystemRole.ADMIN));

/**
 * Procedure for ADMIN role and above with 2FA verification required
 */
export const secureAdminProcedure = adminProcedure.use(requireTwoFa);

/**
 * Procedure for SUPER_ADMIN role only
 * - All ADMIN permissions
 * - Can change user roles
 * - Can force delete users
 * - Can view all audit logs
 * - Can change system settings
 */
export const superAdminProcedure = protectedProcedure.use(requireRole(SystemRole.SUPER_ADMIN));

/**
 * Procedure for SUPER_ADMIN role only with 2FA verification required
 */
export const secureSuperAdminProcedure = superAdminProcedure.use(requireTwoFa);

/**
 * Procedure for ADMIN+ with re-authentication required
 * Use for destructive actions like suspend, delete, etc.
 * Includes 2FA requirement.
 */
export const sensitiveAdminProcedure = adminProcedure.use(requireElevated);

/**
 * Procedure for SUPER_ADMIN with re-authentication required
 * Use for the most sensitive actions like role changes, force delete.
 * Includes 2FA requirement.
 */
export const sensitiveSuperAdminProcedure = superAdminProcedure.use(requireElevated);

/**
 * Middleware to load active support session from AdminSession
 * This is used for support code-based group access
 */
export const loadActiveSupportSession = middleware(async ({ ctx, next }) => {
  if (!ctx.session?.user?.email) {
    return next({ ctx });
  }

  const user = await ctx.em.findOne(User, { email: ctx.session.user.email });
  if (!user) {
    return next({ ctx });
  }

  // Check if user has at least SUPPORT role
  if (!hasMinimumRole(user.systemRole, SystemRole.SUPPORT)) {
    return next({ ctx });
  }

  // Load admin session with active support group
  const adminSession = await ctx.em.findOne(
    AdminSession,
    {
      user,
      supportSessionExpiresAt: { $gt: new Date() },
      activeSupportGroup: { $ne: null },
    },
    { populate: ['activeSupportGroup'] }
  );

  if (!adminSession?.activeSupportGroup || !adminSession.activeSupportCodeId) {
    return next({ ctx });
  }

  // Verify the support code is still valid
  const supportCode = await ctx.em.findOne(SupportCode, {
    id: adminSession.activeSupportCodeId,
    revokedAt: null,
    expiresAt: { $gt: new Date() },
  });

  if (!supportCode) {
    // Clear the invalid session
    adminSession.activeSupportGroup = undefined;
    adminSession.activeSupportPermissions = undefined;
    adminSession.activeSupportCodeId = undefined;
    adminSession.supportSessionExpiresAt = undefined;
    await ctx.em.flush();
    return next({ ctx });
  }

  const activeSupportSession: ActiveSupportSession = {
    groupId: adminSession.activeSupportGroup.id,
    permissions: adminSession.activeSupportPermissions || [],
    supportCodeId: adminSession.activeSupportCodeId,
    expiresAt: adminSession.supportSessionExpiresAt!,
  };

  return next({
    ctx: {
      ...ctx,
      activeSupportSession,
    },
  });
});

/**
 * Helper function to check if a user has an active support session for a specific group
 * Uses 'any' type for ctx to avoid complex type constraints with MikroORM EntityManager
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function getActiveSupportSessionForGroup(
  ctx: any,
  groupId: string
): Promise<ActiveSupportSession | null> {
  if (!ctx.session?.user?.email) {
    return null;
  }

  const em = ctx.em;

  const user = await em.findOne(User, { email: ctx.session.user.email });
  if (!user || !hasMinimumRole(user.systemRole, SystemRole.SUPPORT)) {
    return null;
  }

  const adminSession = await em.findOne(
    AdminSession,
    {
      user,
      supportSessionExpiresAt: { $gt: new Date() },
      activeSupportGroup: { id: groupId },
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
    return null;
  }

  return {
    groupId: adminSession.activeSupportGroup.id,
    permissions: adminSession.activeSupportPermissions || [],
    supportCodeId: adminSession.activeSupportCodeId,
    expiresAt: adminSession.supportSessionExpiresAt!,
  };
}
