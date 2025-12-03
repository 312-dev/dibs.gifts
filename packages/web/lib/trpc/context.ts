import { FetchCreateContextFnOptions } from '@trpc/server/adapters/fetch';
import { auth } from '../auth/auth-options';
import { getORM } from '../db/orm';
import { getClientIp } from './middleware/rate-limit';
import { SupportPermission } from '@/shared/types/support-permission';
import { verifyMobileToken, extractBearerToken } from '../auth/mobile-jwt';
import { User } from '@/entities/user/User.entity';

export interface ActiveSupportSession {
  groupId: string;
  permissions: SupportPermission[];
  supportCodeId: string;
  expiresAt: Date;
}

export async function createContext(opts?: FetchCreateContextFnOptions) {
  const orm = await getORM();
  const em = orm.em.fork();

  // Extract client IP for rate limiting
  const clientIp = opts?.req ? getClientIp(opts.req.headers) : 'unknown';

  // First try NextAuth session (for web clients)
  const session = await auth();

  if (session?.user) {
    return {
      session,
      em,
      user: session.user,
      clientIp,
      isMobile: false,
      activeSupportSession: null as ActiveSupportSession | null,
    };
  }

  // If no NextAuth session, check for mobile Bearer token
  if (opts?.req) {
    const authHeader = opts.req.headers.get('authorization');
    const token = extractBearerToken(authHeader);

    if (token) {
      const payload = await verifyMobileToken(token);

      if (payload) {
        // Fetch user from database and validate
        const user = await em.findOne(User, { id: payload.userId });

        if (user && user.sessionVersion === payload.sessionVersion && !user.suspendedAt && !user.deletedAt) {
          // Create a session-like object for mobile users
          const mobileSession = {
            user: {
              id: user.id,
              email: user.email,
              name: user.displayName,
              image: user.customAvatarUrl || user.generatedAvatarUrl || null,
            },
            expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days
          };

          return {
            session: mobileSession,
            em,
            user: mobileSession.user,
            clientIp,
            isMobile: true,
            activeSupportSession: null as ActiveSupportSession | null,
          };
        }
      }
    }
  }

  // No valid authentication
  return {
    session: null,
    em,
    user: null,
    clientIp,
    isMobile: false,
    activeSupportSession: null as ActiveSupportSession | null,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
