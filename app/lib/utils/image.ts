/**
 * Shared image processing utilities
 */

/**
 * Extract base64 data from a data URL
 * Removes the data:image/xxx;base64, prefix
 *
 * @param dataUrl - Full data URL (e.g., "data:image/png;base64,abc123...")
 * @returns The raw base64 string without the prefix
 */
export function parseBase64Image(dataUrl: string): string {
  return dataUrl.replace(/^data:image\/\w+;base64,/, '');
}

/**
 * Convert base64 string to Buffer
 *
 * @param base64Data - Raw base64 string (without data URL prefix)
 * @returns Buffer containing the decoded image data
 */
export function base64ToBuffer(base64Data: string): Buffer {
  return Buffer.from(base64Data, 'base64');
}

/**
 * Parse a data URL and return both the buffer and content type
 *
 * @param dataUrl - Full data URL
 * @returns Object with buffer and contentType
 */
export function parseDataUrl(dataUrl: string): {
  buffer: Buffer;
  contentType: string;
} {
  const matches = dataUrl.match(/^data:(image\/\w+);base64,(.+)$/);
  if (!matches) {
    throw new Error('Invalid data URL format');
  }

  return {
    contentType: matches[1],
    buffer: Buffer.from(matches[2], 'base64'),
  };
}
