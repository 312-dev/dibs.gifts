import { FetchCreateContextFnOptions } from '@trpc/server/adapters/fetch';
import { auth } from '../auth/auth-options';
import { getORM } from '../db/orm';
import { getClientIp } from './middleware/rate-limit';

export async function createContext(opts?: FetchCreateContextFnOptions) {
  const orm = await getORM();
  const em = orm.em.fork();

  // Use real authentication in all environments
  const session = await auth();

  // Extract client IP for rate limiting
  const clientIp = opts?.req ? getClientIp(opts.req.headers) : 'unknown';

  return {
    session,
    em,
    user: session?.user || null,
    clientIp,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
