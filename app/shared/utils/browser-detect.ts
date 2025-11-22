export type BrowserType = 'chrome' | 'firefox' | 'safari' | 'edge' | 'other';

export function detectBrowser(): BrowserType {
  if (typeof window === 'undefined') {
    return 'chrome'; // Default for SSR
  }

  const userAgent = navigator.userAgent.toLowerCase();

  // Edge must be checked before Chrome (Edge contains "chrome" in UA)
  if (userAgent.includes('edg/') || userAgent.includes('edge/')) {
    return 'edge';
  }

  // Chrome must be checked before Safari (Chrome contains "safari" in UA)
  if (userAgent.includes('chrome') || userAgent.includes('chromium')) {
    return 'chrome';
  }

  if (userAgent.includes('firefox')) {
    return 'firefox';
  }

  if (userAgent.includes('safari')) {
    return 'safari';
  }

  return 'other';
}

export function getBrowserName(browser: BrowserType): string {
  const names: Record<BrowserType, string> = {
    chrome: 'Chrome',
    firefox: 'Firefox',
    safari: 'Safari',
    edge: 'Edge',
    other: 'Browser',
  };
  return names[browser];
}
