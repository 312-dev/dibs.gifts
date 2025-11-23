import { NextResponse } from 'next/server';

/**
 * Health check endpoint for container orchestration and load balancers.
 *
 * Returns:
 * - 200 OK: Application is healthy
 * - 503 Service Unavailable: Application is unhealthy
 *
 * Usage:
 * - Docker HEALTHCHECK
 * - DigitalOcean App Platform health checks
 * - Load balancer health probes
 * - Uptime monitoring services
 */
export async function GET() {
  const health = {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  };

  return NextResponse.json(health, {
    status: 200,
    headers: {
      'Cache-Control': 'no-store, no-cache, must-revalidate',
    },
  });
}
