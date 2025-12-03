import { createHash, randomBytes } from 'crypto';

/**
 * Generates an 8-character alphanumeric join code (uppercase)
 * Format: ABC12XYZ
 */
export function generateJoinCode(): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';
  const bytes = randomBytes(8);
  for (let i = 0; i < 8; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

/**
 * Generates a 64-character cryptographically secure invite token
 */
export function generateInviteToken(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Hashes a token using SHA-256
 * Used to securely store tokens in the database
 */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/**
 * Validates that a token matches the expected format
 */
export function isValidJoinCode(code: string): boolean {
  return /^[A-Z0-9]{8}$/.test(code);
}

/**
 * Validates that a token matches the expected format
 */
export function isValidInviteToken(token: string): boolean {
  return /^[a-f0-9]{64}$/.test(token);
}
