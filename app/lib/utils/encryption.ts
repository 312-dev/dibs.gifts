import CryptoJS from 'crypto-js';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-please-change-in-production';

export interface ShippingAddress {
  street: string;
  city: string;
  state: string;
  zipCode: string;
  country: string;
}

export function encryptData(data: unknown): string {
  const jsonString = JSON.stringify(data);
  return CryptoJS.AES.encrypt(jsonString, ENCRYPTION_KEY).toString();
}

export function decryptData<T>(encryptedData: string): T {
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedData, ENCRYPTION_KEY);
    const decryptedString = bytes.toString(CryptoJS.enc.Utf8);
    return JSON.parse(decryptedString);
  } catch (error) {
    console.error('Error decrypting data:', error);
    throw new Error('Failed to decrypt data');
  }
}

export function encryptAddress(address: ShippingAddress): { encrypted: string } {
  return {
    encrypted: encryptData(address),
  };
}

export function decryptAddress(encryptedAddress: { encrypted: string }): ShippingAddress {
  // Return empty address if no encrypted data
  if (!encryptedAddress.encrypted) {
    return {
      street: '',
      city: '',
      state: '',
      zipCode: '',
      country: '',
    };
  }

  return decryptData<ShippingAddress>(encryptedAddress.encrypted);
}
