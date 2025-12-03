/**
 * Parsed user agent information
 */
export interface ParsedUserAgent {
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown';
  browser: string;
  os: string;
}

/**
 * Parses a user agent string into device type, browser, and OS.
 * This is a lightweight implementation - for more robust parsing,
 * consider using a library like ua-parser-js.
 */
export function parseUserAgent(userAgent: string): ParsedUserAgent {
  const ua = userAgent.toLowerCase();

  // Determine device type
  let deviceType: ParsedUserAgent['deviceType'] = 'desktop';
  if (/ipad|tablet|playbook|silk/i.test(ua)) {
    deviceType = 'tablet';
  } else if (/mobile|iphone|ipod|android.*mobile|windows phone|blackberry|opera mini|opera mobi/i.test(ua)) {
    deviceType = 'mobile';
  }

  // Determine browser
  let browser = 'Unknown';
  if (/edg/i.test(ua)) {
    browser = 'Edge';
  } else if (/chrome/i.test(ua) && !/chromium|edg/i.test(ua)) {
    browser = 'Chrome';
  } else if (/firefox/i.test(ua)) {
    browser = 'Firefox';
  } else if (/safari/i.test(ua) && !/chrome|chromium/i.test(ua)) {
    browser = 'Safari';
  } else if (/opera|opr/i.test(ua)) {
    browser = 'Opera';
  } else if (/trident|msie/i.test(ua)) {
    browser = 'Internet Explorer';
  } else if (/samsung/i.test(ua)) {
    browser = 'Samsung Browser';
  }

  // Determine OS
  let os = 'Unknown';
  if (/windows nt 10/i.test(ua)) {
    os = 'Windows 10/11';
  } else if (/windows nt 6.3/i.test(ua)) {
    os = 'Windows 8.1';
  } else if (/windows nt 6.2/i.test(ua)) {
    os = 'Windows 8';
  } else if (/windows nt 6.1/i.test(ua)) {
    os = 'Windows 7';
  } else if (/windows/i.test(ua)) {
    os = 'Windows';
  } else if (/mac os x/i.test(ua)) {
    os = 'macOS';
  } else if (/iphone|ipad|ipod/i.test(ua)) {
    os = 'iOS';
  } else if (/android/i.test(ua)) {
    os = 'Android';
  } else if (/linux/i.test(ua)) {
    os = 'Linux';
  } else if (/cros/i.test(ua)) {
    os = 'Chrome OS';
  }

  return { deviceType, browser, os };
}

/**
 * Extracts a short device description for display
 */
export function getDeviceDescription(parsed: ParsedUserAgent): string {
  const parts: string[] = [];

  if (parsed.browser !== 'Unknown') {
    parts.push(parsed.browser);
  }

  if (parsed.os !== 'Unknown') {
    parts.push(`on ${parsed.os}`);
  }

  if (parts.length === 0) {
    return parsed.deviceType !== 'unknown'
      ? parsed.deviceType.charAt(0).toUpperCase() + parsed.deviceType.slice(1)
      : 'Unknown device';
  }

  return parts.join(' ');
}
