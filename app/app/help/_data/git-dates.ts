import { execSync } from 'child_process';
import path from 'path';

// Cache for git dates to avoid repeated exec calls
const gitDateCache = new Map<string, string>();

/**
 * Get the last git commit date for a file
 * Returns null if git command fails (e.g., in production without .git directory)
 */
function getGitLastModified(filePath: string): Date | null {
  // Check cache first
  if (gitDateCache.has(filePath)) {
    return new Date(gitDateCache.get(filePath)!);
  }

  try {
    const result = execSync(`git log -1 --format="%ci" -- "${filePath}"`, {
      encoding: 'utf-8',
      cwd: process.cwd(),
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();

    if (result) {
      gitDateCache.set(filePath, result);
      return new Date(result);
    }
  } catch {
    // Git command failed (likely in production without .git)
  }

  return null;
}

/**
 * Get the last modified date for an article by its slug
 * Uses git history if available, otherwise falls back to metadata.lastUpdated
 */
export function getArticleLastModified(slug: string, category: string, fallbackDate: string): Date {
  const articlePath = path.join(
    process.cwd(),
    'app/app/help/_data/articles',
    category,
    `${slug}.tsx`
  );

  const gitDate = getGitLastModified(articlePath);
  if (gitDate) {
    return gitDate;
  }

  // Fall back to the static lastUpdated from metadata
  return new Date(fallbackDate);
}

/**
 * Format a date for display in articles
 * Returns format like "Nov 28, 2025"
 */
export function formatArticleDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
