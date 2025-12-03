import { fetchRequestHandler } from '@trpc/server/adapters/fetch';
import { appRouter } from '../../../../lib/trpc/routers/_app';
import { createContext } from '../../../../lib/trpc/context';
import { sanitizeErrorForLog } from '../../../../lib/utils/error-sanitizer';

const handler = (req: Request) =>
  fetchRequestHandler({
    endpoint: '/api/trpc',
    req,
    router: appRouter,
    createContext: (opts) => createContext(opts),
    onError({ error, path }) {
      console.error(`tRPC Error on ${path}:`, sanitizeErrorForLog(error));
    },
  });

export { handler as GET, handler as POST };
