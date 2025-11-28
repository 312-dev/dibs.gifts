import NextAuth from 'next-auth';
import Resend from 'next-auth/providers/resend';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcrypt';
import { headers } from 'next/headers';
import { sendMagicLinkEmail } from '../email/smtp';
import { getORM } from '../db/orm';
import { User, SystemRole } from '../../entities/user/User.entity';
import { Wishlist, WishlistType } from '../../entities/wishlist/Wishlist.entity';
import { LoginHistory, LoginMethod } from '../../entities/user/LoginHistory.entity';
import { MikroOrmAdapter } from './mikro-orm-adapter';
import { getPossessive } from '../utils/wishlist-name';
import {
  MagicLinkSession,
  MagicLinkSessionStatus,
} from '../../entities/auth/MagicLinkSession.entity';
import { devLog, devError, sanitizeErrorForLog } from '../utils/error-sanitizer';

/**
 * Records a login attempt in the login history
 */
async function recordLoginHistory(
  user: User,
  method: LoginMethod,
  success: boolean,
  failureReason?: string
): Promise<void> {
  try {
    const orm = await getORM();
    const em = orm.em.fork();

    // Get request headers for IP and user agent
    let ipAddress = '0.0.0.0';
    let userAgent = 'Unknown';

    try {
      const headersList = await headers();
      ipAddress =
        headersList.get('x-forwarded-for')?.split(',')[0]?.trim() ||
        headersList.get('x-real-ip') ||
        '0.0.0.0';
      userAgent = headersList.get('user-agent') || 'Unknown';
    } catch {
      // Headers may not be available in some contexts
    }

    const loginHistory = new LoginHistory(user, ipAddress, userAgent, method);
    loginHistory.success = success;
    loginHistory.failureReason = failureReason;

    // Parse user agent for device info (basic parsing)
    if (userAgent !== 'Unknown') {
      // Detect device type
      if (/Mobile|Android|iPhone|iPad/i.test(userAgent)) {
        loginHistory.deviceType = 'mobile';
      } else if (/Tablet/i.test(userAgent)) {
        loginHistory.deviceType = 'tablet';
      } else {
        loginHistory.deviceType = 'desktop';
      }

      // Detect browser (simplified)
      if (/Chrome/i.test(userAgent) && !/Edge|Edg/i.test(userAgent)) {
        loginHistory.browser = 'Chrome';
      } else if (/Firefox/i.test(userAgent)) {
        loginHistory.browser = 'Firefox';
      } else if (/Safari/i.test(userAgent) && !/Chrome/i.test(userAgent)) {
        loginHistory.browser = 'Safari';
      } else if (/Edge|Edg/i.test(userAgent)) {
        loginHistory.browser = 'Edge';
      }

      // Detect OS (simplified)
      if (/Windows/i.test(userAgent)) {
        loginHistory.os = 'Windows';
      } else if (/Mac OS/i.test(userAgent)) {
        loginHistory.os = 'macOS';
      } else if (/Linux/i.test(userAgent)) {
        loginHistory.os = 'Linux';
      } else if (/Android/i.test(userAgent)) {
        loginHistory.os = 'Android';
      } else if (/iOS|iPhone|iPad/i.test(userAgent)) {
        loginHistory.os = 'iOS';
      }
    }

    await em.persistAndFlush(loginHistory);
    devLog('[AUTH] Recorded login history for user:', user.email, 'method:', method, 'success:', success);
  } catch (error) {
    // Don't fail login if history recording fails
    devError('[AUTH] Failed to record login history:', sanitizeErrorForLog(error));
  }
}

// Helper to get a forked EntityManager for the adapter
async function getEM() {
  const orm = await getORM();
  return orm.em.fork();
}

const { handlers, auth: nextAuthAuth, signIn, signOut } = NextAuth({
  trustHost: true,
  adapter: MikroOrmAdapter(getEM),
  providers: [
    Resend({
      from: process.env.EMAIL_FROM || 'dib.gifts <noreply@dibgifts.com>',
      async sendVerificationRequest({ identifier: email, url }) {
        devLog('[AUTH] Sending verification request to:', email);
        try {
          const result = await sendMagicLinkEmail(email, url);
          if (!result.success) {
            devError('[AUTH] Failed to send magic link email:', result.error);
            throw new Error('Failed to send verification email');
          }
          devLog('[AUTH] Magic link sent successfully to:', email);
        } catch (error) {
          devError('[AUTH] Exception in sendVerificationRequest:', error);
          throw error;
        }
      },
    }),
    CredentialsProvider({
      id: 'credentials',
      name: 'Password',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        const email = (credentials.email as string).toLowerCase().trim();
        const password = credentials.password as string;

        try {
          const orm = await getORM();
          const em = orm.em.fork();
          const user = await em.findOne(User, { email });

          if (!user || !user.passwordHash) {
            // User doesn't exist or doesn't have password authentication enabled
            return null;
          }

          // Check if account is scheduled for deletion
          if (user.deletedAt) {
            // Account is soft-deleted - throw specific error for UI handling
            throw new Error('ACCOUNT_SCHEDULED_FOR_DELETION');
          }

          const isValid = await bcrypt.compare(password, user.passwordHash);
          if (!isValid) {
            return null;
          }

          // Return user object that NextAuth expects
          return {
            id: user.id,
            email: user.email,
            name: user.displayName,
            image: user.customAvatarUrl || user.generatedAvatarUrl,
          };
        } catch (error) {
          // Re-throw account deletion error for proper handling
          if (error instanceof Error && error.message === 'ACCOUNT_SCHEDULED_FOR_DELETION') {
            throw error;
          }
          console.error('[AUTH] Error during credentials authorization:', sanitizeErrorForLog(error));
          return null;
        }
      },
    }),
  ],
  pages: {
    signIn: '/auth/signin',
    verifyRequest: '/auth/verify-request',
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours - reduced from 7 days for security
  },
  callbacks: {
    async jwt({ token, user, trigger }) {
      // On initial sign-in, store the session version from the database
      if (user && user.email) {
        try {
          const orm = await getORM();
          const em = orm.em.fork();
          const mikroUser = await em.findOne(User, { email: user.email });
          if (mikroUser) {
            token.sessionVersion = mikroUser.sessionVersion;
          }
        } catch (error) {
          console.error('[AUTH] Error fetching session version in jwt callback:', sanitizeErrorForLog(error));
        }
      }
      return token;
    },
    async signIn({ user, account }) {
      // Create birthday wishlist for new users
      // The adapter already creates the user, so we just need to add the wishlist
      try {
        const orm = await getORM();
        const em = orm.em.fork();

        if (!user.email) {
          return false; // Reject sign in if no email
        }

        const mikroUser = await em.findOne(User, { email: user.email });

        if (mikroUser) {
          // Check if account is scheduled for deletion
          if (mikroUser.deletedAt) {
            // Redirect to account recovery page instead of blocking completely
            // This allows users to cancel their deletion request
            return '/auth/account-scheduled-deletion';
          }

          // Check if user is suspended
          if (mikroUser.suspendedAt) {
            console.log(`[AUTH] Blocked sign-in for suspended user: ${user.email}`);
            // Record failed login attempt
            await recordLoginHistory(
              mikroUser,
              account?.provider === 'credentials' ? LoginMethod.PASSWORD : LoginMethod.MAGIC_LINK,
              false,
              'Account suspended'
            );
            return '/auth/error?error=AccountSuspended';
          }

          // Check and upgrade to SUPER_ADMIN if email matches env variable and user isn't already
          const superAdminEmail = process.env.SUPER_ADMIN_EMAIL?.toLowerCase().trim();
          if (
            superAdminEmail &&
            mikroUser.email.toLowerCase().trim() === superAdminEmail &&
            mikroUser.systemRole !== SystemRole.SUPER_ADMIN
          ) {
            mikroUser.systemRole = SystemRole.SUPER_ADMIN;
            await em.flush();
            console.log(`[AUTH] Upgraded existing user to SUPER_ADMIN: ${user.email}`);
          }

          // Record successful login
          const loginMethod =
            account?.provider === 'credentials'
              ? LoginMethod.PASSWORD
              : account?.provider === 'google'
                ? LoginMethod.OAUTH_GOOGLE
                : LoginMethod.MAGIC_LINK;
          await recordLoginHistory(mikroUser, loginMethod, true);

          // Check if user has a birthday wishlist, create one if not
          const existingWishlist = await em.findOne(Wishlist, {
            owner: mikroUser,
            type: WishlistType.BIRTHDAY,
          });

          if (!existingWishlist) {
            const birthdayWishlist = new Wishlist(
              mikroUser,
              WishlistType.BIRTHDAY,
              `${getPossessive(mikroUser.displayName || 'User')} Birthday Wishlist`
            );
            await em.persistAndFlush(birthdayWishlist);
          }
        }
      } catch (error) {
        console.error('[AUTH] Error in signIn callback:', sanitizeErrorForLog(error));
        // Don't block sign-in if wishlist creation fails
      }

      return true;
    },
    async session({ session, token }) {
      if (token && session.user) {
        try {
          const orm = await getORM();
          const em = orm.em.fork();
          const mikroUser = await em.findOne(User, { email: token.email as string });

          if (mikroUser) {
            // SECURITY: Check if session version matches - invalidate if password changed
            const tokenSessionVersion = (token.sessionVersion as number) ?? 0;
            if (mikroUser.sessionVersion !== tokenSessionVersion) {
              // Session is stale (password was changed) - return empty session to force re-auth
              devLog('[AUTH] Session invalidated due to session version mismatch');
              return { ...session, user: undefined, expires: new Date(0).toISOString() };
            }

            session.user.id = mikroUser.id;
            session.user.email = mikroUser.email;
            session.user.name = mikroUser.displayName;
            // Add avatar-related fields for consistent avatar rendering
            session.user.image = mikroUser.customAvatarUrl || mikroUser.generatedAvatarUrl || null;
            session.user.customAvatarUrl = mikroUser.customAvatarUrl;
            session.user.generatedAvatarUrl = mikroUser.generatedAvatarUrl;
            session.user.avatarStyle = mikroUser.avatarStyle;
            session.user.avatarSeed = mikroUser.avatarSeed;
            // Track if account is pending deletion
            session.user.isPendingDeletion = !!mikroUser.deletedAt;
          }
        } catch (error) {
          console.error('[AUTH] Error fetching user in session callback:', sanitizeErrorForLog(error));
          // Fallback to token values if something goes wrong
          session.user.id = token.sub as string;
          session.user.email = token.email as string;
        }
      }
      return session;
    },
    async redirect({ url, baseUrl }) {
      // Handle post-sign-in redirect
      // Only redirect to /auth/redirect for home page preference check when:
      // - The callbackUrl is exactly /dashboard (the default from sign-in page)
      // If user was trying to access a specific protected page, honor that original destination

      // Check for authSessionId in the URL (PWA magic link flow)
      try {
        const urlObj = new URL(url, baseUrl);
        const authSessionId = urlObj.searchParams.get('authSessionId');

        if (authSessionId) {
          // Mark the MagicLinkSession as completed
          const orm = await getORM();
          const em = orm.em.fork();
          const magicLinkSession = await em.findOne(MagicLinkSession, { id: authSessionId });

          if (magicLinkSession && magicLinkSession.status === MagicLinkSessionStatus.PENDING) {
            magicLinkSession.status = MagicLinkSessionStatus.COMPLETED;
            await em.flush();
            devLog('[AUTH] Marked MagicLinkSession as completed:', authSessionId);
          }

          // Redirect to pwa-success page with the authSessionId
          return `${baseUrl}/auth/pwa-success?authSessionId=${authSessionId}`;
        }
      } catch (error) {
        console.error('[AUTH] Error processing authSessionId in redirect:', sanitizeErrorForLog(error));
      }

      if (url === `${baseUrl}/dashboard` || url === '/dashboard') {
        return `${baseUrl}/auth/redirect`;
      }

      // Allows relative callback URLs (e.g., when user tried to access /groups/123 before signing in)
      if (url.startsWith('/')) {
        return `${baseUrl}${url}`;
      }

      // Allows callback URLs on the same origin
      if (new URL(url).origin === baseUrl) {
        return url;
      }

      return baseUrl;
    },
  },
});

// Use real authentication in all environments
export const auth = nextAuthAuth;

export { handlers, signIn, signOut };
