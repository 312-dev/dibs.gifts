import { TRPCError } from '@trpc/server';
import { RateLimit } from '@/entities/rate-limit/RateLimit.entity';
import { EntityManager } from '@mikro-orm/core';

/**
 * Rate limit configuration for different actions.
 */
export interface RateLimitConfig {
  /** Maximum number of requests allowed in the window */
  maxRequests: number;
  /** Window duration in milliseconds */
  windowMs: number;
}

/**
 * Predefined rate limit configurations for common actions.
 */
export const rateLimitConfigs = {
  // Password reset: 5 requests per 15 minutes per IP
  passwordReset: { maxRequests: 5, windowMs: 15 * 60 * 1000 },

  // Bookmarklet token validation: 10 requests per minute per IP
  bookmarkletValidation: { maxRequests: 10, windowMs: 60 * 1000 },

  // Support request: 3 requests per hour per IP
  supportRequest: { maxRequests: 3, windowMs: 60 * 60 * 1000 },

  // Help feedback: 10 requests per hour per IP
  helpFeedback: { maxRequests: 10, windowMs: 60 * 60 * 1000 },

  // Admin elevation code request: 3 requests per 15 minutes per user
  adminElevationRequest: { maxRequests: 3, windowMs: 15 * 60 * 1000 },

  // Admin elevation code confirmation: 5 attempts per 15 minutes per user
  adminElevationConfirm: { maxRequests: 5, windowMs: 15 * 60 * 1000 },

  // 2FA setup: 3 requests per hour per user
  twoFaSetup: { maxRequests: 3, windowMs: 60 * 60 * 1000 },

  // 2FA verification: 5 attempts per 15 minutes per user
  twoFaVerification: { maxRequests: 5, windowMs: 15 * 60 * 1000 },
} as const;

/**
 * Check and update rate limit for a given key and action.
 * Uses database-backed sliding window algorithm.
 *
 * @param em - Entity manager for database access
 * @param key - Unique identifier (usually IP address)
 * @param action - The action being rate limited
 * @param config - Rate limit configuration
 * @returns true if within limit, false if rate limited
 */
export async function checkRateLimit(
  em: EntityManager,
  key: string,
  action: string,
  config: RateLimitConfig
): Promise<{ allowed: boolean; remaining: number; resetAt: Date }> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - config.windowMs);
  const expiresAt = new Date(now.getTime() + config.windowMs);

  // Find existing rate limit record
  const existing = await em.findOne(RateLimit, { key, action });

  if (existing) {
    // Check if window has expired
    if (existing.windowStart < windowStart) {
      // Reset the window
      existing.count = 1;
      existing.windowStart = now;
      existing.expiresAt = expiresAt;
      await em.flush();

      return {
        allowed: true,
        remaining: config.maxRequests - 1,
        resetAt: expiresAt,
      };
    }

    // Check if within limit
    if (existing.count >= config.maxRequests) {
      const resetAt = new Date(existing.windowStart.getTime() + config.windowMs);
      return {
        allowed: false,
        remaining: 0,
        resetAt,
      };
    }

    // Increment counter
    existing.count += 1;
    existing.expiresAt = new Date(existing.windowStart.getTime() + config.windowMs);
    await em.flush();

    return {
      allowed: true,
      remaining: config.maxRequests - existing.count,
      resetAt: existing.expiresAt,
    };
  }

  // Create new rate limit record
  const rateLimit = new RateLimit(key, action, expiresAt);
  em.persist(rateLimit);
  await em.flush();

  return {
    allowed: true,
    remaining: config.maxRequests - 1,
    resetAt: expiresAt,
  };
}

/**
 * Enforce rate limit for a given key and action.
 * Throws TRPCError if rate limited.
 */
export async function enforceRateLimit(
  em: EntityManager,
  key: string,
  action: string,
  config: RateLimitConfig
): Promise<void> {
  const result = await checkRateLimit(em, key, action, config);

  if (!result.allowed) {
    const retryAfterSeconds = Math.ceil((result.resetAt.getTime() - Date.now()) / 1000);
    throw new TRPCError({
      code: 'TOO_MANY_REQUESTS',
      message: `Too many requests. Please try again in ${retryAfterSeconds} seconds.`,
    });
  }
}

/**
 * Extract IP address from request headers.
 * Handles common proxy headers.
 */
export function getClientIp(headers: Headers): string {
  // Check common proxy headers
  const forwardedFor = headers.get('x-forwarded-for');
  if (forwardedFor) {
    // Get the first IP (original client)
    return forwardedFor.split(',')[0].trim();
  }

  const realIp = headers.get('x-real-ip');
  if (realIp) {
    return realIp.trim();
  }

  // Fallback to unknown (should be replaced with actual client IP in production)
  return 'unknown';
}

/**
 * Clean up expired rate limit records.
 * Should be called periodically (e.g., via cron job).
 */
export async function cleanupExpiredRateLimits(em: EntityManager): Promise<number> {
  const result = await em.nativeDelete(RateLimit, {
    expiresAt: { $lt: new Date() },
  });
  return result;
}
