import NextAuth from 'next-auth';
import Resend from 'next-auth/providers/resend';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcrypt';
import { sendMagicLinkEmail } from '../email/smtp';
import { getORM } from '../db/orm';
import { User } from '../../entities/user/User.entity';
import { Wishlist, WishlistType } from '../../entities/wishlist/Wishlist.entity';
import { MikroOrmAdapter } from './mikro-orm-adapter';
import { getPossessive } from '../utils/wishlist-name';
import {
  MagicLinkSession,
  MagicLinkSessionStatus,
} from '../../entities/auth/MagicLinkSession.entity';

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
        console.log('[AUTH] Sending verification request to:', email);
        try {
          const result = await sendMagicLinkEmail(email, url);
          if (!result.success) {
            console.error('[AUTH] Failed to send magic link email:', result.error);
            throw new Error('Failed to send verification email');
          }
          console.log('[AUTH] Magic link sent successfully to:', email);
        } catch (error) {
          console.error('[AUTH] Exception in sendVerificationRequest:', error);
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
          console.error('Error during credentials authorization:', error);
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
          console.error('Error fetching session version in jwt callback:', error);
        }
      }
      return token;
    },
    async signIn({ user }) {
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
        console.error('Error in signIn callback:', error);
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
              console.log('[AUTH] Session invalidated due to session version mismatch');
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
          console.error('Error fetching user in session callback:', error);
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
            console.log('[AUTH] Marked MagicLinkSession as completed:', authSessionId);
          }

          // Redirect to pwa-success page with the authSessionId
          return `${baseUrl}/auth/pwa-success?authSessionId=${authSessionId}`;
        }
      } catch (error) {
        console.error('[AUTH] Error processing authSessionId in redirect:', error);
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
