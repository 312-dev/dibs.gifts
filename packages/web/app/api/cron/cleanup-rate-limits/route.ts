import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'crypto';
import { getORM } from '@/lib/db/orm';
import { cleanupExpiredRateLimits } from '@/lib/trpc/middleware/rate-limit';

/**
 * Cron job to clean up expired rate limit records.
 * Should be run periodically (e.g., daily) to prevent table bloat.
 *
 * Security: Requires CRON_SECRET header to match environment variable
 */
export async function GET(request: Request) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (!cronSecret) {
    console.error('[CRON] CRON_SECRET environment variable is not set');
    return NextResponse.json(
      { error: 'Server configuration error' },
      { status: 500 }
    );
  }

  // Use timing-safe comparison to prevent timing attacks
  const expectedHeader = `Bearer ${cronSecret}`;
  const authHeaderBuffer = Buffer.from(authHeader || '');
  const expectedBuffer = Buffer.from(expectedHeader);

  if (
    authHeaderBuffer.length !== expectedBuffer.length ||
    !timingSafeEqual(authHeaderBuffer, expectedBuffer)
  ) {
    console.error('[CRON] Unauthorized cron request');
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const orm = await getORM();
    const em = orm.em.fork();

    const deletedCount = await cleanupExpiredRateLimits(em);

    console.log(`[CRON] Cleaned up ${deletedCount} expired rate limit records`);

    return NextResponse.json({
      success: true,
      deletedCount,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[CRON] Error cleaning up rate limits:', error);
    return NextResponse.json(
      { error: 'Failed to clean up rate limits' },
      { status: 500 }
    );
  }
}
