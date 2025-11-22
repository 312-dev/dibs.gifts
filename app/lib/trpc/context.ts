import { auth } from '../auth/auth-options';
import { getORM } from '../db/orm';

export async function createContext() {
  const orm = await getORM();
  const em = orm.em.fork();

  // Use real authentication in all environments
  const session = await auth();

  return {
    session,
    em,
    user: session?.user || null,
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
