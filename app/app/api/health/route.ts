import { NextRequest, NextResponse } from 'next/server';

/**
 * Health check endpoint for container orchestration and load balancers.
 *
 * SECURITY: Restricted to localhost only to prevent information disclosure.
 * DigitalOcean health probes come from localhost within the container.
 *
 * Returns:
 * - 200 OK: Application is healthy
 * - 403 Forbidden: Request not from localhost
 *
 * Usage:
 * - Docker HEALTHCHECK
 * - DigitalOcean App Platform health checks
 * - Load balancer health probes (internal only)
 */
export async function GET(request: NextRequest) {
  // Get the client IP from headers (DigitalOcean uses x-forwarded-for)
  const forwardedFor = request.headers.get('x-forwarded-for');
  const realIp = request.headers.get('x-real-ip');

  // For DigitalOcean App Platform, health checks come from the platform itself
  // They typically appear as internal requests without x-forwarded-for
  // or from localhost/127.0.0.1
  const clientIp = forwardedFor?.split(',')[0]?.trim() || realIp || '127.0.0.1';

  const isLocalhost =
    clientIp === '127.0.0.1' ||
    clientIp === '::1' ||
    clientIp === 'localhost' ||
    // DigitalOcean internal health checks may not have forwarded headers
    !forwardedFor;

  // In production, restrict to localhost only
  if (process.env.NODE_ENV === 'production' && !isLocalhost) {
    return NextResponse.json(
      { error: 'Forbidden' },
      { status: 403 }
    );
  }

  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
  };

  return NextResponse.json(health, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}
