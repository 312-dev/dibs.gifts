/**
 * S3-Compatible Storage Adapter
 *
 * This adapter works with any S3-compatible storage provider:
 * - AWS S3
 * - DigitalOcean Spaces
 * - MinIO
 * - Backblaze B2
 *
 * Required environment variables:
 * - S3_ENDPOINT: The S3 endpoint URL (e.g., https://nyc3.digitaloceanspaces.com)
 * - S3_BUCKET: The bucket name
 * - S3_ACCESS_KEY: Access key ID
 * - S3_SECRET_KEY: Secret access key
 * - S3_REGION: The region (e.g., nyc3, us-east-1)
 * - CDN_URL: Optional CDN URL for serving files (e.g., https://bucket.nyc3.cdn.digitaloceanspaces.com)
 *
 * Install dependencies:
 * npm install @aws-sdk/client-s3
 */

import { S3Client, PutObjectCommand, DeleteObjectCommand, HeadBucketCommand } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { randomUUID } from 'crypto';
import path from 'path';
import type { UploadedFile, CropArea } from './local';
import { devLog, devError, sanitizeErrorForLog } from '../utils/error-sanitizer';

const S3_ENDPOINT = process.env.S3_ENDPOINT || '';
const S3_BUCKET = process.env.S3_BUCKET || '';
const S3_ACCESS_KEY = process.env.S3_ACCESS_KEY || '';
const S3_SECRET_KEY = process.env.S3_SECRET_KEY || '';
const S3_REGION = process.env.S3_REGION || 'us-east-1';
const CDN_URL = process.env.CDN_URL || '';
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || '5242880'); // 5MB default

let s3Client: S3Client | null = null;

function getS3Client(): S3Client {
  if (!s3Client) {
    if (!S3_ENDPOINT || !S3_BUCKET || !S3_ACCESS_KEY || !S3_SECRET_KEY) {
      throw new Error(
        'S3 storage is not configured. Please set S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, and S3_SECRET_KEY environment variables.'
      );
    }

    s3Client = new S3Client({
      endpoint: S3_ENDPOINT,
      region: S3_REGION,
      credentials: {
        accessKeyId: S3_ACCESS_KEY,
        secretAccessKey: S3_SECRET_KEY,
      },
      forcePathStyle: false, // Use virtual-hosted style URLs (required for DigitalOcean Spaces)
    });
  }
  return s3Client;
}

/**
 * Verify S3 bucket access on startup
 */
export async function verifyS3Access(): Promise<boolean> {
  try {
    const client = getS3Client();
    await client.send(new HeadBucketCommand({ Bucket: S3_BUCKET }));
    devLog('[S3] Successfully connected to bucket');
    return true;
  } catch (error) {
    console.error('[S3] Failed to access bucket:', sanitizeErrorForLog(error));
    return false;
  }
}

/**
 * Get the public URL for a file
 */
function getPublicUrl(key: string): string {
  if (CDN_URL) {
    // Use CDN URL if available (recommended for DigitalOcean Spaces)
    return `${CDN_URL}/${key}`;
  }
  // Fallback to direct S3 URL
  return `${S3_ENDPOINT}/${S3_BUCKET}/${key}`;
}

/**
 * Upload an image to S3-compatible storage
 */
export async function uploadImage(
  buffer: Buffer,
  type: 'avatar' | 'banner' | 'item' | 'avatar-original' | 'banner-original',
  originalName: string,
  cropArea?: CropArea
): Promise<UploadedFile> {
  if (buffer.length > MAX_FILE_SIZE) {
    throw new Error('File size exceeds maximum allowed size');
  }

  const client = getS3Client();

  // Generate unique filename
  const ext = path.extname(originalName) || '.jpg';
  const filename = `${randomUUID()}${ext}`;
  const subDir =
    type === 'avatar' || type === 'avatar-original'
      ? 'avatars'
      : type === 'banner' || type === 'banner-original'
        ? 'banners'
        : 'items';
  const key = `${subDir}/${filename}`;

  // Process image with sharp
  let processedBuffer = buffer;
  try {
    devLog(`[S3] Processing ${type} image, input buffer size:`, buffer.length);
    let image = sharp(buffer);
    const metadata = await image.metadata();
    devLog(`[S3] Image metadata:`, { width: metadata.width, height: metadata.height, format: metadata.format });

    // Apply crop if provided (before resize)
    if (cropArea && metadata.width && metadata.height) {
      image = image.extract({
        left: Math.round(cropArea.x),
        top: Math.round(cropArea.y),
        width: Math.round(cropArea.width),
        height: Math.round(cropArea.height),
      });
    }

    // Resize based on type
    if (type === 'avatar') {
      processedBuffer = await image
        .resize(400, 400, { fit: 'cover' })
        .jpeg({ quality: 90 })
        .toBuffer();
    } else if (type === 'banner') {
      processedBuffer = await image
        .resize(1200, 400, { fit: 'cover' })
        .jpeg({ quality: 90 })
        .toBuffer();
    } else if (type === 'item') {
      processedBuffer = await image
        .resize(600, 600, { fit: 'inside' })
        .jpeg({ quality: 85 })
        .toBuffer();
    } else if (type === 'avatar-original') {
      processedBuffer = await image.jpeg({ quality: 90 }).toBuffer();
    } else if (type === 'banner-original') {
      processedBuffer = await image.jpeg({ quality: 90 }).toBuffer();
    }
  } catch (error) {
    console.error('[S3] Error processing image:', sanitizeErrorForLog(error));
    devLog('[S3] Will use original buffer. Size:', buffer.length);
  }

  // Upload to S3
  devLog(`[S3] Uploading to:`, key, 'size:', processedBuffer.length);

  await client.send(
    new PutObjectCommand({
      Bucket: S3_BUCKET,
      Key: key,
      Body: processedBuffer,
      ContentType: 'image/jpeg',
      ACL: 'public-read', // Make the file publicly accessible
      CacheControl: 'public, max-age=31536000, immutable', // Cache for 1 year (files are immutable with UUID names)
    })
  );

  devLog(`[S3] Upload successful`);

  const url = getPublicUrl(key);

  return {
    filename,
    path: key, // S3 key instead of filesystem path
    url,
    size: processedBuffer.length,
    mimeType: 'image/jpeg',
  };
}

/**
 * Delete a file from S3-compatible storage
 */
export async function deleteFile(keyOrPath: string): Promise<void> {
  try {
    const client = getS3Client();

    // Handle both full paths and S3 keys
    // If it looks like a URL, extract the key
    let key = keyOrPath;
    if (keyOrPath.startsWith('http')) {
      const url = new URL(keyOrPath);
      key = url.pathname.replace(/^\//, ''); // Remove leading slash
      // Remove bucket name if present in path
      if (key.startsWith(S3_BUCKET + '/')) {
        key = key.substring(S3_BUCKET.length + 1);
      }
    } else if (keyOrPath.startsWith('/uploads/')) {
      // Handle local-style paths for backwards compatibility
      key = keyOrPath.replace('/uploads/', '');
    }

    await client.send(
      new DeleteObjectCommand({
        Bucket: S3_BUCKET,
        Key: key,
      })
    );

    devLog('[S3] Deleted file:', key);
  } catch (error) {
    console.error('[S3] Error deleting file:', sanitizeErrorForLog(error));
  }
}

/**
 * Ensure upload directories exist (no-op for S3, but matches local interface)
 */
export async function ensureUploadDir(): Promise<void> {
  // S3 doesn't need directory creation - objects can be created with any key
  // This function exists for interface compatibility with local storage
  await verifyS3Access();
}
