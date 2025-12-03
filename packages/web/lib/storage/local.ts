import { promises as fs } from 'fs';
import path from 'path';
import sharp from 'sharp';
import { randomUUID } from 'crypto';

const UPLOAD_DIR = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads');
const MAX_FILE_SIZE = parseInt(process.env.MAX_FILE_SIZE || '5242880'); // 5MB default

export async function ensureUploadDir() {
  const dirs = [
    path.join(UPLOAD_DIR, 'avatars'),
    path.join(UPLOAD_DIR, 'banners'),
    path.join(UPLOAD_DIR, 'items'),
    path.join(UPLOAD_DIR, 'temp'),
  ];

  for (const dir of dirs) {
    try {
      await fs.access(dir);
    } catch {
      try {
        await fs.mkdir(dir, { recursive: true });
        console.log(`[ensureUploadDir] Created directory: ${dir}`);
      } catch (error) {
        console.error(`[ensureUploadDir] Failed to create directory ${dir}:`, error);
        throw error; // Re-throw to prevent silent failures
      }
    }
  }
}

export interface UploadedFile {
  filename: string;
  path: string;
  url: string;
  size: number;
  mimeType: string;
}

export interface CropArea {
  x: number;
  y: number;
  width: number;
  height: number;
}

export async function uploadImage(
  buffer: Buffer,
  type: 'avatar' | 'banner' | 'item' | 'avatar-original' | 'banner-original',
  originalName: string,
  cropArea?: CropArea
): Promise<UploadedFile> {
  if (buffer.length > MAX_FILE_SIZE) {
    throw new Error('File size exceeds maximum allowed size');
  }

  await ensureUploadDir();

  const ext = path.extname(originalName);
  const filename = `${randomUUID()}${ext}`;
  const subDir =
    type === 'avatar' || type === 'avatar-original'
      ? 'avatars'
      : type === 'banner' || type === 'banner-original'
        ? 'banners'
        : 'items';
  const filePath = path.join(UPLOAD_DIR, subDir, filename);

  // Optimize image with sharp
  let processedBuffer = buffer;
  try {
    console.log(`[uploadImage] Processing ${type} image, input buffer size:`, buffer.length);
    let image = sharp(buffer);
    const metadata = await image.metadata();
    console.log(`[uploadImage] Image metadata:`, { width: metadata.width, height: metadata.height, format: metadata.format });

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
      // Keep original size but optimize quality
      processedBuffer = await image.jpeg({ quality: 90 }).toBuffer();
    } else if (type === 'banner-original') {
      // Keep original size but optimize quality for repositioning later
      processedBuffer = await image.jpeg({ quality: 90 }).toBuffer();
    }
  } catch (error) {
    console.error('[uploadImage] Error processing image:', error);
    console.error('[uploadImage] Will use original buffer. Size:', buffer.length);
    // Use original buffer if processing fails
  }

  console.log(`[uploadImage] Writing file to:`, filePath, 'size:', processedBuffer.length);
  await fs.writeFile(filePath, processedBuffer);
  console.log(`[uploadImage] File written successfully`);

  return {
    filename,
    path: filePath,
    url: `/uploads/${subDir}/${filename}`,
    size: processedBuffer.length,
    mimeType: 'image/jpeg',
  };
}

export async function deleteFile(filePath: string) {
  try {
    await fs.unlink(filePath);
  } catch (error) {
    console.error('Error deleting file:', error);
  }
}
