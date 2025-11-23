/**
 * Storage Provider Factory
 *
 * Automatically selects the appropriate storage provider based on environment configuration.
 *
 * Usage:
 *   import { uploadImage, deleteFile, ensureUploadDir } from '@/lib/storage';
 *
 * Environment variable:
 *   STORAGE_PROVIDER=local|s3
 *
 * When STORAGE_PROVIDER=s3, also requires:
 *   S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY, S3_REGION, CDN_URL (optional)
 */

import * as localStorage from './local';
import * as s3Storage from './s3';

export type { UploadedFile, CropArea } from './local';

const STORAGE_PROVIDER = process.env.STORAGE_PROVIDER || 'local';

/**
 * Get the current storage provider name
 */
export function getStorageProvider(): 'local' | 's3' {
  return STORAGE_PROVIDER === 's3' ? 's3' : 'local';
}

/**
 * Ensure upload directories exist (local) or verify bucket access (S3)
 */
export async function ensureUploadDir(): Promise<void> {
  if (STORAGE_PROVIDER === 's3') {
    return s3Storage.ensureUploadDir();
  }
  return localStorage.ensureUploadDir();
}

/**
 * Upload an image file
 *
 * @param buffer - The file buffer to upload
 * @param type - The type of upload (avatar, banner, item, or originals)
 * @param originalName - The original filename (used for extension)
 * @param cropArea - Optional crop area to apply before resizing
 * @returns The uploaded file metadata
 */
export async function uploadImage(
  buffer: Buffer,
  type: 'avatar' | 'banner' | 'item' | 'avatar-original' | 'banner-original',
  originalName: string,
  cropArea?: localStorage.CropArea
): Promise<localStorage.UploadedFile> {
  if (STORAGE_PROVIDER === 's3') {
    return s3Storage.uploadImage(buffer, type, originalName, cropArea);
  }
  return localStorage.uploadImage(buffer, type, originalName, cropArea);
}

/**
 * Delete a file from storage
 *
 * @param pathOrKey - The file path (local) or S3 key to delete
 */
export async function deleteFile(pathOrKey: string): Promise<void> {
  if (STORAGE_PROVIDER === 's3') {
    return s3Storage.deleteFile(pathOrKey);
  }
  return localStorage.deleteFile(pathOrKey);
}

/**
 * Check if the current storage provider is properly configured
 */
export function isStorageConfigured(): boolean {
  if (STORAGE_PROVIDER === 's3') {
    return !!(
      process.env.S3_ENDPOINT &&
      process.env.S3_BUCKET &&
      process.env.S3_ACCESS_KEY &&
      process.env.S3_SECRET_KEY
    );
  }
  // Local storage is always configured
  return true;
}

/**
 * Log current storage configuration (without secrets)
 */
export function logStorageConfig(): void {
  console.log('[Storage] Provider:', STORAGE_PROVIDER);
  if (STORAGE_PROVIDER === 's3') {
    console.log('[Storage] S3 Endpoint:', process.env.S3_ENDPOINT || 'NOT SET');
    console.log('[Storage] S3 Bucket:', process.env.S3_BUCKET || 'NOT SET');
    console.log('[Storage] S3 Region:', process.env.S3_REGION || 'us-east-1');
    console.log('[Storage] CDN URL:', process.env.CDN_URL || 'NOT SET');
    console.log('[Storage] Credentials:', process.env.S3_ACCESS_KEY ? 'SET' : 'NOT SET');
  } else {
    console.log('[Storage] Upload Dir:', process.env.UPLOAD_DIR || 'public/uploads');
  }
}
