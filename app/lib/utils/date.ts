/**
 * Shared date utilities
 */

/**
 * Calculate an expiry date from now
 *
 * @param days - Number of days from now
 * @returns Date object representing the expiry time
 */
export function getExpiryDate(days: number): Date {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

/**
 * Common expiry durations (in days)
 */
export const EXPIRY_DURATIONS = {
  INVITE: 30, // 30 days for group invites
  EMAIL_CHANGE: 1, // 24 hours for email change verification
  PASSWORD_RESET: 1 / 24, // 1 hour for password reset
  BOOKMARKLET_TOKEN: 90, // 90 days for bookmarklet tokens
} as const;

/**
 * Get remaining days until a date
 *
 * @param targetDate - The target date
 * @returns Number of days remaining (can be negative if past)
 */
export function getDaysRemaining(targetDate: Date): number {
  return Math.ceil((targetDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
}

/**
 * Check if a date is expired
 *
 * @param expiryDate - The expiry date to check
 * @returns true if the date has passed
 */
export function isExpired(expiryDate: Date): boolean {
  return expiryDate.getTime() < Date.now();
}
