import NextAuth from 'next-auth';
import EmailProvider from 'next-auth/providers/email';
import PostgresAdapter from '@auth/pg-adapter';
import { Pool } from 'pg';
import { sendMagicLinkEmail } from '../email/smtp';
import { getORM } from '../db/orm';
import { User } from '../../entities/user/User.entity';
import { Wishlist, WishlistType } from '../../entities/wishlist/Wishlist.entity';
import { generateAvatar } from '../utils/avatar';

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

const { handlers, auth: nextAuthAuth, signIn, signOut } = NextAuth({
  adapter: PostgresAdapter(pool),
  providers: [
    EmailProvider({
      server: {
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      },
      from: process.env.SMTP_FROM,
      async sendVerificationRequest({ identifier: email, url }) {
        await sendMagicLinkEmail(email, url);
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
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  callbacks: {
    async signIn({ user }) {
      // Create or update MikroORM User entity when user signs in
      try {
        const orm = await getORM();
        const em = orm.em.fork();

        if (!user.email) {
          return false; // Reject sign in if no email
        }

        const email = user.email;
        let mikroUser = await em.findOne(User, { email });

        if (!mikroUser) {
          // Create new MikroORM user with placeholder data
          const displayName = user.name || email.split('@')[0];
          const birthDate = new Date('2000-01-01'); // Placeholder - user can update later

          mikroUser = new User(email, displayName, birthDate);
          mikroUser.generatedAvatarUrl = generateAvatar(
            mikroUser.id,
            mikroUser.avatarStyle,
            mikroUser.profileColor
          );
          mikroUser.shippingAddress = { encrypted: '' };

          await em.persistAndFlush(mikroUser);

          // Auto-generate birthday wishlist for new user
          const birthdayWishlist = new Wishlist(
            mikroUser,
            WishlistType.BIRTHDAY,
            `${displayName}'s Birthday Wishlist`
          );
          await em.persistAndFlush(birthdayWishlist);
        }
      } catch (error) {
        console.error('Error syncing user to MikroORM:', error);
        // Don't block sign-in if MikroORM sync fails
      }

      return true;
    },
    async session({ session, token }) {
      if (token && session.user) {
        // Fetch the actual MikroORM user ID (UUID) instead of using the PostgresAdapter's integer ID
        try {
          const orm = await getORM();
          const em = orm.em.fork();
          const mikroUser = await em.findOne(User, { email: token.email as string });

          if (mikroUser) {
            session.user.id = mikroUser.id; // Use the MikroORM UUID
            session.user.email = mikroUser.email;
            session.user.name = mikroUser.displayName;
            // Add avatar-related fields for consistent avatar rendering
            session.user.image = mikroUser.customAvatarUrl || mikroUser.generatedAvatarUrl || null;
            session.user.customAvatarUrl = mikroUser.customAvatarUrl;
            session.user.generatedAvatarUrl = mikroUser.generatedAvatarUrl;
            session.user.avatarStyle = mikroUser.avatarStyle;
            session.user.avatarSeed = mikroUser.avatarSeed;
            session.user.profileColor = mikroUser.profileColor;
          }
        } catch (error) {
          console.error('Error fetching MikroORM user in session callback:', error);
          // Fallback to token values if something goes wrong
          session.user.id = token.sub as string;
          session.user.email = token.email as string;
        }
      }
      return session;
    },
  },
});

// Dev mode: use existing user account
const DEV_USER_EMAIL = 'gray@grayada.ms';

// Wrapper around auth() that auto-logins as existing user in development
export async function auth() {
  if (process.env.NODE_ENV !== 'production') {
    const { getORM } = await import('../db/orm');
    const { User } = await import('../../entities/user/User.entity');

    const orm = await getORM();
    const em = orm.em.fork();
    const devUser = await em.findOne(User, { email: DEV_USER_EMAIL });

    if (!devUser) {
      throw new Error(`Dev user ${DEV_USER_EMAIL} not found in database. Please ensure the user exists.`);
    }

    // Return mocked session for dev mode
    return {
      user: {
        id: devUser.id,
        email: devUser.email,
        name: devUser.displayName,
        image: devUser.customAvatarUrl || devUser.generatedAvatarUrl || null,
        customAvatarUrl: devUser.customAvatarUrl,
        generatedAvatarUrl: devUser.generatedAvatarUrl,
        avatarStyle: devUser.avatarStyle,
        avatarSeed: devUser.avatarSeed,
        profileColor: devUser.profileColor,
      },
      expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  // Production mode: use real authentication
  return nextAuthAuth();
}

export { handlers, signIn, signOut };
