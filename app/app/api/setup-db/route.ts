import { NextRequest, NextResponse } from 'next/server';
import { getORM } from '../../../lib/db/orm';
import * as crypto from 'crypto';
import { sanitizeErrorForClient, sanitizeErrorForLog } from '@/lib/utils/error-sanitizer';

/**
 * Database schema setup endpoint.
 *
 * SECURITY: This endpoint is protected in two ways:
 * 1. Only allowed in development environment
 * 2. In non-development, requires CRON_SECRET authorization
 *
 * This prevents unauthorized schema modifications in production.
 */
export async function POST(request: NextRequest) {
  const isDevelopment = process.env.NODE_ENV === 'development';

  // In production, require secret authorization
  if (!isDevelopment) {
    const cronSecret = process.env.CRON_SECRET;

    // If CRON_SECRET is not configured, block all access
    if (!cronSecret) {
      console.error('[SETUP-DB] CRON_SECRET not configured - endpoint disabled');
      return NextResponse.json(
        { success: false, error: 'Endpoint disabled in production' },
        { status: 403 }
      );
    }

    // Validate authorization header
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { success: false, error: 'Authorization required' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Use constant-time comparison to prevent timing attacks
    const secretBuffer = Buffer.from(cronSecret);
    const tokenBuffer = Buffer.from(token);

    if (
      secretBuffer.length !== tokenBuffer.length ||
      !crypto.timingSafeEqual(secretBuffer, tokenBuffer)
    ) {
      console.error('[SETUP-DB] Invalid authorization attempt');
      return NextResponse.json({ success: false, error: 'Invalid authorization' }, { status: 401 });
    }
  }

  try {
    // eslint-disable-next-line no-console
    console.log('[SETUP-DB] Connecting to database...');
    const orm = await getORM();
    const generator = orm.getSchemaGenerator();

    // eslint-disable-next-line no-console
    console.log('[SETUP-DB] Creating/updating schema...');
    await generator.updateSchema();

    // eslint-disable-next-line no-console
    console.log('[SETUP-DB] Database schema created/updated successfully!');

    return NextResponse.json({
      success: true,
      message: 'Database schema created/updated successfully',
    });
  } catch (error) {
    console.error('[SETUP-DB] Error initializing database:', sanitizeErrorForLog(error));
    return NextResponse.json(
      {
        success: false,
        error: sanitizeErrorForClient(error),
      },
      { status: 500 }
    );
  }
}
