/**
 * Email normalization utility for consistent email handling
 *
 * Email addresses are case-insensitive per RFC 5321, so we normalize
 * to lowercase to prevent account confusion and security bypass risks.
 */

/**
 * Normalizes an email address to lowercase and trims whitespace.
 * This should be used everywhere emails are compared, stored, or looked up.
 *
 * @param email - The email address to normalize
 * @returns The normalized (lowercase, trimmed) email address
 *
 * @example
 * normalizeEmail('John.Doe@Example.COM') // 'john.doe@example.com'
 * normalizeEmail('  user@test.com  ')    // 'user@test.com'
 */
export function normalizeEmail(email: string): string {
  return email.toLowerCase().trim();
}
