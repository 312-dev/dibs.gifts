import { auth } from '../auth/auth-options';
import { getORM } from '../db/orm';
import { User } from '../../entities/user/User.entity';

// Dev mode: use existing user account
const DEV_USER_EMAIL = 'gray@grayada.ms';

export async function createContext() {
  const orm = await getORM();
  const em = orm.em.fork();

  // In development mode, bypass authentication and use existing user account
  if (process.env.NODE_ENV !== 'production') {
    const devUser = await em.findOne(User, { email: DEV_USER_EMAIL });

    if (!devUser) {
      throw new Error(`Dev user ${DEV_USER_EMAIL} not found in database. Please ensure the user exists.`);
    }

    // Return mocked session for dev mode
    return {
      session: {
        user: {
          id: devUser.id,
          email: devUser.email,
          name: devUser.displayName,
        },
        expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      },
      em,
      user: {
        id: devUser.id,
        email: devUser.email,
      },
    };
  }

  // Production mode: use real authentication
  const session = await auth();

  return {
    session,
    em,
    user: session?.user || null,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
