/**
 * Date-only field utilities
 *
 * For date-only fields (birthDate, event startDate/endDate), we store dates as UTC midnight.
 * When displaying or editing these dates, we use UTC methods to avoid timezone shifts.
 *
 * Example: A user in Central Time (UTC-6) enters "December 30, 2024"
 * - We store it as 2024-12-30T00:00:00.000Z (UTC midnight)
 * - When displaying, we use getUTCDate(), getUTCMonth(), etc. to show "December 30"
 * - This ensures the date appears the same regardless of the user's timezone
 */

/**
 * Convert a Date object to YYYY-MM-DD string for HTML date inputs.
 * Uses UTC to avoid timezone shifts for date-only fields.
 */
export function dateToInputValue(date: Date | string | null | undefined): string {
  if (!date) return '';
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(dateObj.getTime())) return '';

  const year = dateObj.getUTCFullYear();
  const month = String(dateObj.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dateObj.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Convert a YYYY-MM-DD string from HTML date input to a Date object.
 * Creates a UTC midnight date to avoid timezone issues.
 */
export function inputValueToDate(value: string): Date | undefined {
  if (!value) return undefined;
  const [year, month, day] = value.split('-').map(Number);
  if (!year || !month || !day) return undefined;
  // Create UTC midnight date
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * Get the date parts (year, month, day) from a date using UTC.
 * Useful for displaying date-only fields without timezone shifts.
 */
export function getUTCDateParts(date: Date | string | null | undefined): { year: number; month: number; day: number } | null {
  if (!date) return null;
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(dateObj.getTime())) return null;

  return {
    year: dateObj.getUTCFullYear(),
    month: dateObj.getUTCMonth(), // 0-indexed
    day: dateObj.getUTCDate(),
  };
}

/**
 * Format a date-only field for display using UTC.
 * Ensures consistent display regardless of user's timezone.
 */
export function formatDateUTC(date: Date | string | null | undefined, options?: Intl.DateTimeFormatOptions): string {
  if (!date) return '';
  const dateObj = typeof date === 'string' ? new Date(date) : date;
  if (isNaN(dateObj.getTime())) return '';

  const defaultOptions: Intl.DateTimeFormatOptions = {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
    ...options,
  };

  return dateObj.toLocaleDateString('en-US', defaultOptions);
}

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
 * Get days until a target date from today (local timezone).
 * Simple version for use with already-calculated dates.
 * Returns positive number for future dates, negative for past dates.
 */
export function getDaysUntil(date: Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const targetDate = new Date(date);
  targetDate.setHours(0, 0, 0, 0);
  const diffTime = targetDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
}

/**
 * Calculate the next occurrence of a birthday from a birth date.
 * Uses UTC to avoid timezone shifts since birthDate is stored as UTC midnight.
 * Returns the upcoming birthday date (either this year or next year).
 *
 * @param birthDate - The original birth date
 * @param gracePeriodDays - Number of days after birthday to still show current year (default: 7)
 */
export function getNextBirthdayDate(birthDate: Date | string, gracePeriodDays: number = 7): Date {
  const birth = typeof birthDate === 'string' ? new Date(birthDate) : birthDate;
  const now = new Date();
  const todayUTC = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

  // Extract birthday month/day using UTC
  const birthMonth = birth.getUTCMonth();
  const birthDay = birth.getUTCDate();

  // Get this year's birthday in UTC
  const thisYearBirthday = new Date(Date.UTC(todayUTC.getUTCFullYear(), birthMonth, birthDay));

  // If this year's birthday has passed beyond the grace period, use next year
  const daysSince = Math.floor((todayUTC.getTime() - thisYearBirthday.getTime()) / (1000 * 60 * 60 * 24));
  if (daysSince > gracePeriodDays) {
    return new Date(Date.UTC(todayUTC.getUTCFullYear() + 1, birthMonth, birthDay));
  }

  return thisYearBirthday;
}

/**
 * Calculate someone's current age in years from their birth date.
 * Uses UTC to avoid timezone shifts.
 */
export function calculateAge(birthDate: Date | string): number {
  const birth = typeof birthDate === 'string' ? new Date(birthDate) : birthDate;
  const now = new Date();

  const birthYear = birth.getUTCFullYear();
  const birthMonth = birth.getUTCMonth();
  const birthDay = birth.getUTCDate();

  let age = now.getFullYear() - birthYear;

  // Check if birthday hasn't occurred yet this year
  const monthDiff = now.getMonth() - birthMonth;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < birthDay)) {
    age--;
  }

  return age;
}

/** Minimum allowed age for new members */
export const MIN_AGE = 13;

/** Maximum allowed age for new members */
export const MAX_AGE = 120;

/**
 * Validate that a birth date results in an age within allowed bounds.
 * Returns an error message if invalid, or null if valid.
 */
export function validateBirthDateAge(birthDate: Date | string): string | null {
  const birth = typeof birthDate === 'string' ? new Date(birthDate) : birthDate;

  if (isNaN(birth.getTime())) {
    return 'Invalid birth date';
  }

  const age = calculateAge(birth);

  if (age < MIN_AGE) {
    return `You must be at least ${MIN_AGE} years old to use this service`;
  }

  if (age > MAX_AGE) {
    return `Please enter a valid birth date`;
  }

  return null;
}

/**
 * Get the maximum birth date allowed (for MIN_AGE requirement).
 * Returns a Date that is exactly MIN_AGE years ago from today.
 */
export function getMaxBirthDate(): Date {
  const today = new Date();
  return new Date(Date.UTC(today.getFullYear() - MIN_AGE, today.getMonth(), today.getDate()));
}

/**
 * Get the minimum birth date allowed (for MAX_AGE limit).
 * Returns a Date that is exactly MAX_AGE years ago from today.
 */
export function getMinBirthDate(): Date {
  const today = new Date();
  return new Date(Date.UTC(today.getFullYear() - MAX_AGE, today.getMonth(), today.getDate()));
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
