/**
 * Format a date as relative time (e.g., "2 days ago", "in 5 hours")
 * Uses proper month/year calculations
 */
export function formatRelativeTime(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();
  const diffMs = now.getTime() - dateObj.getTime();
  const diffSeconds = Math.floor(diffMs / 1000);
  const diffMinutes = Math.floor(diffSeconds / 60);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  // Calculate months properly using date arithmetic
  const yearsDiff = now.getFullYear() - dateObj.getFullYear();
  const monthsDiff = now.getMonth() - dateObj.getMonth();
  const totalMonths = yearsDiff * 12 + monthsDiff;

  if (diffSeconds < 60) {
    return 'just now';
  } else if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  } else if (diffHours < 24) {
    return `${diffHours}h ago`;
  } else if (diffDays < 7) {
    return `${diffDays}d ago`;
  } else if (diffDays < 30) {
    const weeks = Math.floor(diffDays / 7);
    return `${weeks}w ago`;
  } else if (totalMonths < 12) {
    return `${totalMonths}mo ago`;
  } else {
    const years = Math.floor(totalMonths / 12);
    return `${years}y ago`;
  }
}

/**
 * Calculate the number of days until a future date
 * Returns positive number for future dates, negative for past dates
 */
export function calculateDaysUntil(date: Date | string): number {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();

  // Set both dates to midnight for accurate day calculation
  const targetDate = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const currentDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const diffMs = targetDate.getTime() - currentDate.getTime();
  const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  return diffDays;
}

/**
 * Format days until as a human-readable string with support for months and years
 * (e.g., "in 5d", "in 3mo", "in 2y", "tomorrow", "today")
 */
export function formatDaysUntil(date: Date | string): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  const now = new Date();

  // Set both to midnight for accurate comparison
  const targetDate = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
  const currentDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());

  const days = calculateDaysUntil(date);

  // Calculate months and years properly
  const yearsDiff = targetDate.getFullYear() - currentDate.getFullYear();
  const monthsDiff = targetDate.getMonth() - currentDate.getMonth();
  const totalMonths = yearsDiff * 12 + monthsDiff;

  // Special cases
  if (days === 0) {
    return 'today';
  } else if (days === 1) {
    return 'tomorrow';
  } else if (days === -1) {
    return 'yesterday';
  }

  // Future dates
  if (days > 0) {
    if (days < 7) {
      return `in ${days}d`;
    } else if (days < 30) {
      const weeks = Math.floor(days / 7);
      return `in ${weeks}w`;
    } else if (totalMonths < 12) {
      return `in ${totalMonths}mo`;
    } else {
      const years = Math.floor(totalMonths / 12);
      const remainingMonths = totalMonths % 12;
      if (remainingMonths > 0) {
        return `in ${years}y ${remainingMonths}mo`;
      }
      return `in ${years}y`;
    }
  }

  // Past dates
  const absDays = Math.abs(days);
  const absMonths = Math.abs(totalMonths);

  if (absDays < 7) {
    return `${absDays}d ago`;
  } else if (absDays < 30) {
    const weeks = Math.floor(absDays / 7);
    return `${weeks}w ago`;
  } else if (absMonths < 12) {
    return `${absMonths}mo ago`;
  } else {
    const years = Math.floor(absMonths / 12);
    return `${years}y ago`;
  }
}
