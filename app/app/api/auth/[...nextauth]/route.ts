import { handlers, auth } from '../../../../lib/auth/auth-options';
import { NextRequest, NextResponse } from 'next/server';

// Wrap GET handler to inject dev session
async function wrappedGET(req: NextRequest) {
  // Check if this is a session request in development
  if (process.env.NODE_ENV !== 'production' && req.nextUrl.pathname.includes('/session')) {
    const session = await auth();
    return NextResponse.json(session);
  }

  return handlers.GET(req);
}

export const GET = wrappedGET;
export const POST = handlers.POST;
