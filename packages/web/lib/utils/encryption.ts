import * as crypto from 'crypto';

/**
 * Encryption module using Node.js native crypto with AES-256-GCM.
 *
 * SECURITY REQUIREMENTS:
 * - ENCRYPTION_KEY must be exactly 32 characters (256 bits)
 * - ENCRYPTION_KEY must be cryptographically random
 * - Generate with: openssl rand -base64 24 | head -c 32
 *
 * MIGRATION NOTE:
 * This module replaces the previous CryptoJS implementation.
 * Old encrypted data will need to be re-encrypted with the new format.
 */

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 16; // 128 bits for GCM
const AUTH_TAG_LENGTH = 16; // 128 bits

/**
 * Get the encryption key from environment.
 * Throws if key is missing or invalid - this is intentional to prevent
 * running with insecure defaults.
 */
function getEncryptionKey(): Buffer {
  const key = process.env.ENCRYPTION_KEY;

  if (!key) {
    throw new Error(
      'ENCRYPTION_KEY environment variable is required. ' +
        'Generate with: openssl rand -base64 24 | head -c 32'
    );
  }

  if (key.length !== 32) {
    throw new Error(
      `ENCRYPTION_KEY must be exactly 32 characters (got ${key.length}). ` +
        'Generate with: openssl rand -base64 24 | head -c 32'
    );
  }

  return Buffer.from(key, 'utf-8');
}

export interface ShippingAddress {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
  specialInstructions?: string;
}

/**
 * Encrypt data using AES-256-GCM.
 *
 * Output format: base64(IV + authTag + ciphertext)
 * - IV: 16 bytes (random, unique per encryption)
 * - authTag: 16 bytes (authentication tag from GCM)
 * - ciphertext: variable length
 */
export function encryptData(data: unknown): string {
  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const jsonString = JSON.stringify(data);

  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);
  const encrypted = Buffer.concat([cipher.update(jsonString, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();

  // Combine IV + authTag + encrypted data
  const combined = Buffer.concat([iv, authTag, encrypted]);

  return combined.toString('base64');
}

/**
 * Decrypt data encrypted with encryptData.
 *
 * Validates the authentication tag to ensure data integrity.
 */
export function decryptData<T>(encryptedData: string): T {
  try {
    const key = getEncryptionKey();
    const combined = Buffer.from(encryptedData, 'base64');

    // Extract components
    const iv = combined.subarray(0, IV_LENGTH);
    const authTag = combined.subarray(IV_LENGTH, IV_LENGTH + AUTH_TAG_LENGTH);
    const encrypted = combined.subarray(IV_LENGTH + AUTH_TAG_LENGTH);

    const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    const decrypted = Buffer.concat([decipher.update(encrypted), decipher.final()]);

    return JSON.parse(decrypted.toString('utf8'));
  } catch (error) {
    // Log error without sensitive details
    console.error('[ENCRYPTION] Decryption failed');
    throw new Error('Failed to decrypt data');
  }
}

/**
 * Encrypt a shipping address.
 */
export function encryptAddress(address: ShippingAddress): { encrypted: string } {
  return {
    encrypted: encryptData(address),
  };
}

/**
 * Decrypt a shipping address.
 * Returns empty address if no encrypted data provided.
 */
export function decryptAddress(encryptedAddress: { encrypted: string }): ShippingAddress {
  if (!encryptedAddress.encrypted) {
    return {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: '',
      specialInstructions: '',
    };
  }

  const address = decryptData<ShippingAddress>(encryptedAddress.encrypted);
  // Ensure specialInstructions is always present (for backwards compatibility with existing addresses)
  return {
    ...address,
    specialInstructions: address.specialInstructions ?? '',
  };
}

/**
 * Check if data appears to be in the new encryption format.
 * Old CryptoJS format starts with "U2FsdGVk" (base64 of "Salted__")
 * New format has different structure.
 */
export function isLegacyEncryption(encryptedData: string): boolean {
  return encryptedData.startsWith('U2FsdGVk');
}

/**
 * Payment methods interface for encryption.
 */
export interface PaymentMethods {
  venmo?: string;
  paypal?: string;
  zelle?: string;
  cashapp?: string;
}

/**
 * Encrypt payment methods using AES-256-GCM.
 */
export function encryptPaymentMethods(methods: PaymentMethods): { encrypted: string } {
  return {
    encrypted: encryptData(methods),
  };
}

/**
 * Decrypt payment methods.
 * Returns empty object if no encrypted data provided.
 */
export function decryptPaymentMethods(encrypted: { encrypted: string }): PaymentMethods {
  if (!encrypted.encrypted) {
    return {};
  }
  return decryptData<PaymentMethods>(encrypted.encrypted);
}
