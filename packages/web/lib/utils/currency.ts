/**
 * Currency formatting utilities
 */

export type FormatCurrencyOptions = {
  /**
   * Whether to show fractional digits (cents)
   * @default false
   */
  showCents?: boolean;
  /**
   * Currency code (ISO 4217)
   * @default 'USD'
   */
  currency?: string;
  /**
   * Locale for formatting
   * @default 'en-US'
   */
  locale?: string;
};

/**
 * Format a number as currency.
 * Returns '-' for null/undefined values.
 *
 * @param amount - The amount to format (can be null/undefined)
 * @param options - Formatting options
 * @returns Formatted currency string
 *
 * @example
 * formatCurrency(1234.56) // "$1,235"
 * formatCurrency(1234.56, { showCents: true }) // "$1,234.56"
 * formatCurrency(null) // "-"
 */
export function formatCurrency(
  amount: number | null | undefined,
  options: FormatCurrencyOptions = {}
): string {
  if (amount === null || amount === undefined) return '-';

  const { showCents = false, currency = 'USD', locale = 'en-US' } = options;

  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: showCents ? 2 : 0,
  }).format(amount);
}
