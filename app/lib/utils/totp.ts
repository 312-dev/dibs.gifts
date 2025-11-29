import * as OTPAuth from 'otpauth';
import * as QRCode from 'qrcode';
import { encryptData, decryptData } from './encryption';

/**
 * TOTP utility module for 2FA authentication.
 *
 * Uses RFC 6238 TOTP with:
 * - SHA1 algorithm (standard for Google Authenticator compatibility)
 * - 6 digits
 * - 30 second period
 */

const TOTP_CONFIG = {
  issuer: 'dib.gifts Admin',
  algorithm: 'SHA1' as const,
  digits: 6,
  period: 30,
};

// Allow codes from 1 step before and after current time (30 seconds each way)
const TOTP_WINDOW = 1;

/**
 * Generate a new TOTP secret.
 * Returns a base32-encoded secret suitable for authenticator apps.
 */
export function generateTotpSecret(): string {
  const secret = new OTPAuth.Secret({ size: 20 }); // 160 bits
  return secret.base32;
}

/**
 * Create a TOTP URI for QR code generation.
 * This URI follows the otpauth:// format used by authenticator apps.
 */
export function createTotpUri(secret: string, userEmail: string): string {
  const totp = new OTPAuth.TOTP({
    issuer: TOTP_CONFIG.issuer,
    label: userEmail,
    algorithm: TOTP_CONFIG.algorithm,
    digits: TOTP_CONFIG.digits,
    period: TOTP_CONFIG.period,
    secret: OTPAuth.Secret.fromBase32(secret),
  });
  return totp.toString();
}

/**
 * Generate a QR code data URL for the TOTP setup.
 * Returns a base64-encoded PNG image.
 */
export async function generateTotpQrCode(secret: string, userEmail: string): Promise<string> {
  const uri = createTotpUri(secret, userEmail);
  return QRCode.toDataURL(uri, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 256,
  });
}

/**
 * Validate a TOTP code against a secret.
 * Returns the counter value if valid (for replay protection), or null if invalid.
 *
 * @param secret - The base32-encoded TOTP secret
 * @param code - The 6-digit code from the authenticator app
 * @param lastUsedCounter - Optional last used counter for replay protection
 * @returns The counter value if valid, null if invalid
 */
export function validateTotpCode(
  secret: string,
  code: string,
  lastUsedCounter?: number | null
): number | null {
  const totp = new OTPAuth.TOTP({
    issuer: TOTP_CONFIG.issuer,
    algorithm: TOTP_CONFIG.algorithm,
    digits: TOTP_CONFIG.digits,
    period: TOTP_CONFIG.period,
    secret: OTPAuth.Secret.fromBase32(secret),
  });

  // Validate the code and get the delta (how many periods off)
  const delta = totp.validate({ token: code, window: TOTP_WINDOW });

  if (delta === null) {
    return null; // Invalid code
  }

  // Calculate the counter value
  const currentCounter = Math.floor(Date.now() / 1000 / TOTP_CONFIG.period);
  const usedCounter = currentCounter + delta;

  // Replay protection: reject if this counter was already used
  if (lastUsedCounter !== null && lastUsedCounter !== undefined && usedCounter <= lastUsedCounter) {
    return null;
  }

  return usedCounter;
}

/**
 * Encrypt a TOTP secret for storage.
 */
export function encryptTotpSecret(secret: string): string {
  return encryptData({ secret });
}

/**
 * Decrypt a stored TOTP secret.
 */
export function decryptTotpSecret(encryptedSecret: string): string {
  const data = decryptData<{ secret: string }>(encryptedSecret);
  return data.secret;
}

/**
 * Format a base32 secret for manual entry display.
 * Groups the secret into 4-character chunks for readability.
 */
export function formatSecretForDisplay(secret: string): string {
  return secret.match(/.{1,4}/g)?.join(' ') ?? secret;
}

/**
 * Calculate when the current TOTP period expires.
 * Returns the timestamp in milliseconds.
 */
export function getCurrentPeriodExpiry(): number {
  const now = Date.now();
  const periodMs = TOTP_CONFIG.period * 1000;
  return Math.ceil(now / periodMs) * periodMs;
}

/**
 * Get the remaining seconds in the current TOTP period.
 */
export function getRemainingSeconds(): number {
  const now = Date.now();
  const periodMs = TOTP_CONFIG.period * 1000;
  const elapsed = now % periodMs;
  return Math.ceil((periodMs - elapsed) / 1000);
}
