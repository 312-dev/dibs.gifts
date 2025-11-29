import { FetchCreateContextFnOptions } from '@trpc/server/adapters/fetch';
import { auth } from '../auth/auth-options';
import { getORM } from '../db/orm';
import { getClientIp } from './middleware/rate-limit';
import { SupportPermission } from '@/shared/types/support-permission';

export interface ActiveSupportSession {
  groupId: string;
  permissions: SupportPermission[];
  supportCodeId: string;
  expiresAt: Date;
}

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
    // Active support session will be loaded by middleware when needed
    activeSupportSession: null as ActiveSupportSession | null,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
