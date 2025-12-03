/**
 * Error sanitization utilities for secure error handling in production.
 * Prevents information disclosure through error messages and logs.
 */

const isDevelopment = process.env.NODE_ENV === 'development';

/**
 * Patterns that indicate sensitive information that should never be exposed.
 * These patterns match database errors, file paths, stack traces, etc.
 */
const SENSITIVE_PATTERNS = [
  /password/i,
  /secret/i,
  /token/i,
  /api[_-]?key/i,
  /credential/i,
  /connection.*string/i,
  /database.*error/i,
  /sql.*error/i,
  /query.*failed/i,
  /postgres/i,
  /mikro-?orm/i,
  /errno/i,
  /econnrefused/i,
  /enotfound/i,
  /timeout.*exceeded/i,
  /\/Users\//i,
  /\/home\//i,
  /\/var\//i,
  /node_modules/i,
  /at\s+\w+\s+\(/i, // Stack trace pattern
  /\.ts:\d+/i, // TypeScript file references
  /\.js:\d+/i, // JavaScript file references
];

/**
 * User-friendly error messages for common error types.
 * Maps error patterns to contextual, safe messages.
 */
const ERROR_CONTEXT_MAP: Array<{ pattern: RegExp; message: string }> = [
  { pattern: /not\s*found/i, message: 'The requested resource could not be found.' },
  { pattern: /unauthorized|unauthenticated/i, message: 'You need to sign in to perform this action.' },
  { pattern: /forbidden|permission|access\s*denied/i, message: 'You do not have permission to perform this action.' },
  { pattern: /validation|invalid|required/i, message: 'The provided data is invalid. Please check your input.' },
  { pattern: /duplicate|already\s*exists|unique/i, message: 'This item already exists.' },
  { pattern: /network|fetch|request\s*failed/i, message: 'A network error occurred. Please check your connection.' },
  { pattern: /timeout/i, message: 'The request timed out. Please try again.' },
  { pattern: /rate\s*limit/i, message: 'Too many requests. Please wait a moment and try again.' },
  { pattern: /file.*size|too\s*large/i, message: 'The file is too large.' },
  { pattern: /unsupported.*format|invalid.*type/i, message: 'The file format is not supported.' },
  { pattern: /email.*send|mail.*fail/i, message: 'Failed to send email. Please try again later.' },
];

/**
 * Checks if an error message contains sensitive information.
 */
function containsSensitiveInfo(message: string): boolean {
  return SENSITIVE_PATTERNS.some(pattern => pattern.test(message));
}

/**
 * Gets a contextual but safe error message based on the error content.
 */
function getContextualMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);

  // Check for known safe error patterns
  for (const { pattern, message: contextMessage } of ERROR_CONTEXT_MAP) {
    if (pattern.test(message)) {
      return contextMessage;
    }
  }

  return 'An unexpected error occurred. Please try again later.';
}

/**
 * Returns a sanitized error message safe for client responses.
 * In development, returns the actual error message for debugging.
 * In production, returns a contextual but safe message.
 */
export function sanitizeErrorForClient(error: unknown): string {
  if (isDevelopment) {
    return error instanceof Error ? error.message : 'Unknown error';
  }

  const message = error instanceof Error ? error.message : String(error);

  // If the message contains sensitive info, return a contextual generic message
  if (containsSensitiveInfo(message)) {
    return getContextualMessage(error);
  }

  // If the message is short and doesn't contain sensitive info, it may be safe to show
  // But still check against our context map for better UX
  const contextual = getContextualMessage(error);
  if (contextual !== 'An unexpected error occurred. Please try again later.') {
    return contextual;
  }

  // For very short, simple messages without sensitive patterns, allow them through
  // This handles custom application errors like "User not found"
  if (message.length < 100 && !containsSensitiveInfo(message)) {
    // Final safety check: no technical jargon
    const technicalPatterns = /error|exception|failed|null|undefined|cannot|unable/i;
    if (!technicalPatterns.test(message)) {
      return message;
    }
  }

  return getContextualMessage(error);
}

/**
 * Returns a sanitized error object safe for logging.
 * In development, includes full stack traces.
 * In production, excludes stack traces to prevent path disclosure.
 */
export function sanitizeErrorForLog(error: unknown): object {
  const base = {
    message: error instanceof Error ? error.message : 'Unknown error',
    name: error instanceof Error ? error.name : 'Error',
    timestamp: new Date().toISOString(),
  };

  // Only include stack in development
  if (isDevelopment && error instanceof Error) {
    return { ...base, stack: error.stack };
  }
  return base;
}

/**
 * Conditionally logs a message only in development environment.
 * Use for debug logging that should not appear in production.
 */
export function devLog(message: string, ...args: unknown[]): void {
  if (isDevelopment) {
    console.log(message, ...args);
  }
}

/**
 * Conditionally logs an error only in development environment.
 * Use for detailed error logging that should not appear in production.
 */
export function devError(message: string, ...args: unknown[]): void {
  if (isDevelopment) {
    console.error(message, ...args);
  }
}
