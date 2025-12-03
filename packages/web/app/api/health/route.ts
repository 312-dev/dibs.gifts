import { NextResponse } from 'next/server';

/**
 * Health check endpoint for container orchestration and load balancers.
 *
 * Returns basic status info only - no sensitive data exposed.
 *
 * Usage:
 * - Docker HEALTHCHECK
 * - DigitalOcean App Platform health checks
 * - Load balancer health probes
 */
export async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      timestamp: new Date().toISOString(),
    },
    {
      status: 200,
      headers: {
        'Cache-Control': 'no-store, no-cache, must-revalidate',
      },
    }
  );
}
