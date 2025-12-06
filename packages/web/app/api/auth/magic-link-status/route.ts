import { NextRequest, NextResponse } from 'next/server';
import { getORM } from '@/lib/db/orm';
import { MagicLinkSession, MagicLinkSessionStatus } from '@/entities/auth/MagicLinkSession.entity';
import { User } from '@/entities/user/User.entity';
import { createMobileToken } from '@/lib/auth/mobile-jwt';
import { getAvatarUrl } from '@/lib/utils/avatar';

// Simple in-memory rate limiting (30 requests per minute per session ID)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>();
const RATE_LIMIT = 30;
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute

function checkRateLimit(authSessionId: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(authSessionId);

  if (!record || now > record.resetTime) {
    rateLimitMap.set(authSessionId, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (record.count >= RATE_LIMIT) {
    return false;
  }

  record.count++;
  return true;
}

// Clean up old rate limit entries periodically
setInterval(() => {
  const now = Date.now();
  for (const [key, value] of rateLimitMap.entries()) {
    if (now > value.resetTime) {
      rateLimitMap.delete(key);
    }
  }
}, 60 * 1000); // Clean every minute

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const authSessionId = searchParams.get('id');

    if (!authSessionId) {
      return NextResponse.json({ error: 'Session ID is required' }, { status: 400 });
    }

    // Check rate limit
    if (!checkRateLimit(authSessionId)) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const orm = await getORM();
    const em = orm.em.fork();

    const session = await em.findOne(MagicLinkSession, { id: authSessionId });

    if (!session) {
      return NextResponse.json({ status: 'expired' });
    }

    // Check if session has expired
    if (session.expires < new Date()) {
      // Update status to expired if still pending
      if (session.status === MagicLinkSessionStatus.PENDING) {
        session.status = MagicLinkSessionStatus.EXPIRED;
        await em.flush();
      }
      return NextResponse.json({ status: 'expired' });
    }

    // If completed, check if mobile token is requested and generate one
    if (session.status === MagicLinkSessionStatus.COMPLETED) {
      const mobile = searchParams.get('mobile');

      if (mobile === 'true') {
        // Find the user by email to generate a mobile token
        const user = await em.findOne(User, { email: session.email });

        if (user) {
          const token = await createMobileToken({
            userId: user.id,
            email: user.email,
            sessionVersion: user.sessionVersion,
          });

          return NextResponse.json({
            status: session.status,
            token,
            user: {
              id: user.id,
              email: user.email,
              name: user.displayName,
              image: getAvatarUrl(user),
            }
          });
        }
      }
    }

    return NextResponse.json({ status: session.status });
  } catch (error) {
    console.error('[magic-link-status] Error checking status:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
