import { NextResponse } from 'next/server';
import { getORM } from '@/lib/db/orm';
import { cleanupExpiredRateLimits } from '@/lib/trpc/middleware/rate-limit';

/**
 * Cron job to clean up expired rate limit records.
 * Should be run periodically (e.g., every hour) to prevent table bloat.
 */
export async function GET(request: Request) {
  // Verify the request is from a trusted source (Vercel Cron or internal)
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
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
