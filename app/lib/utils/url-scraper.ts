import { URL } from 'url';

export interface UrlMetadata {
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
}

/**
 * @deprecated URL metadata extraction now uses OpenGraph.io API.
 * See /lib/utils/opengraph-client.ts for the current implementation.
 *
 * This file is kept for the downloadImage function which may still be used elsewhere.
 */

// Pre-compiled regex patterns for better performance
// These are compiled once at module load time instead of on every function call
const REGEX_IPV4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
const REGEX_SMALL_DIMENSIONS = /\b(16|24|32|48|64)x\1\b/;
const REGEX_OG_IMAGE = /<meta\s+(?:property=["']og:image["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+property=["']og:image["'])/i;
const REGEX_OG_IMAGE_SECURE = /<meta\s+(?:property=["']og:image:secure_url["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+property=["']og:image:secure_url["'])/i;
const REGEX_TWITTER_IMAGE = /<meta\s+(?:name=["']twitter:image["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+name=["']twitter:image["'])/i;
const REGEX_OG_TITLE = /<meta\s+(?:property=["']og:title["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+property=["']og:title["'])/i;
const REGEX_OG_DESCRIPTION = /<meta\s+(?:property=["']og:description["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+property=["']og:description["'])/i;
const REGEX_OG_SITE_NAME = /<meta\s+(?:property=["']og:site_name["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+property=["']og:site_name["'])/i;
const REGEX_META_DESCRIPTION = /<meta\s+(?:name=["']description["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+name=["']description["'])/i;
const REGEX_TITLE_TAG = /<title>([^<]+)<\/title>/i;

/**
 * SSRF Protection: Validate that a URL is safe to fetch.
 * Blocks private/internal IP ranges and non-HTTP protocols.
 */
function isUrlSafeToFetch(urlString: string): { safe: boolean; reason?: string } {
  try {
    const url = new URL(urlString);

    // Only allow HTTP and HTTPS protocols
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return { safe: false, reason: `Unsupported protocol: ${url.protocol}` };
    }

    const hostname = url.hostname.toLowerCase();

    // Block localhost and loopback addresses
    if (
      hostname === 'localhost' ||
      hostname === '127.0.0.1' ||
      hostname === '::1' ||
      hostname === '[::1]' ||
      hostname.endsWith('.localhost')
    ) {
      return { safe: false, reason: 'Localhost addresses not allowed' };
    }

    // Block private IP ranges (IPv4)
    // 10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16, 169.254.0.0/16
    const ipv4Match = hostname.match(REGEX_IPV4);
    if (ipv4Match) {
      const octets = ipv4Match.slice(1).map(Number);
      const [a, b] = octets;

      // 10.x.x.x
      if (a === 10) {
        return { safe: false, reason: 'Private IP range (10.x.x.x) not allowed' };
      }
      // 172.16.x.x - 172.31.x.x
      if (a === 172 && b >= 16 && b <= 31) {
        return { safe: false, reason: 'Private IP range (172.16-31.x.x) not allowed' };
      }
      // 192.168.x.x
      if (a === 192 && b === 168) {
        return { safe: false, reason: 'Private IP range (192.168.x.x) not allowed' };
      }
      // 169.254.x.x (link-local)
      if (a === 169 && b === 254) {
        return { safe: false, reason: 'Link-local IP range not allowed' };
      }
      // 127.x.x.x (loopback)
      if (a === 127) {
        return { safe: false, reason: 'Loopback IP range not allowed' };
      }
      // 0.x.x.x
      if (a === 0) {
        return { safe: false, reason: 'Invalid IP range not allowed' };
      }
    }

    // Block IPv6 private/local addresses
    if (hostname.startsWith('[')) {
      const ipv6 = hostname.slice(1, -1).toLowerCase();
      // Block fc00::/7 (unique local), fe80::/10 (link-local), ::1 (loopback)
      if (
        ipv6.startsWith('fc') ||
        ipv6.startsWith('fd') ||
        ipv6.startsWith('fe8') ||
        ipv6.startsWith('fe9') ||
        ipv6.startsWith('fea') ||
        ipv6.startsWith('feb') ||
        ipv6 === '::1'
      ) {
        return { safe: false, reason: 'Private IPv6 range not allowed' };
      }
    }

    // Block cloud metadata endpoints
    const metadataHosts = [
      '169.254.169.254', // AWS, GCP, Azure metadata
      'metadata.google.internal',
      'metadata.goog',
      'instance-data', // Common metadata hostnames
    ];
    if (metadataHosts.includes(hostname)) {
      return { safe: false, reason: 'Cloud metadata endpoints not allowed' };
    }

    // Block internal domain patterns
    if (
      hostname.endsWith('.internal') ||
      hostname.endsWith('.local') ||
      hostname.endsWith('.corp') ||
      hostname.endsWith('.lan')
    ) {
      return { safe: false, reason: 'Internal domain names not allowed' };
    }

    return { safe: true };
  } catch {
    return { safe: false, reason: 'Invalid URL format' };
  }
}

/**
 * Extract image from HTML using only official/public meta tags.
 * This approach only reads public metadata that sites explicitly provide for sharing.
 * No scraping of dynamic content or site-specific selectors to avoid blacklisting.
 */
function extractImage(html: string, pageUrl: string): string | undefined {
  // Helper to resolve relative URLs
  const resolveUrl = (imgUrl: string | undefined): string | undefined => {
    if (!imgUrl) return undefined;
    if (imgUrl.startsWith('http')) return imgUrl;
    if (imgUrl.startsWith('//')) return `https:${imgUrl}`;
    try {
      const urlObj = new URL(pageUrl);
      return new URL(imgUrl, urlObj.origin).href;
    } catch {
      return undefined;
    }
  };

  // Helper to check if URL looks like a product image (not a logo/icon)
  const isProductImage = (imgUrl: string): boolean => {
    const lowered = imgUrl.toLowerCase();
    // Exclude common logo/icon patterns
    if (lowered.includes('logo') || lowered.includes('icon') || lowered.includes('favicon')) {
      return false;
    }
    // Exclude very small dimension images commonly used for icons
    if (REGEX_SMALL_DIMENSIONS.test(lowered)) {
      return false;
    }
    return true;
  };

  // Strategy 1: Open Graph image (og:image) - the standard for link sharing
  // This is official metadata sites provide for social sharing, not scraping
  // Use pre-compiled regex patterns for performance
  for (const pattern of [REGEX_OG_IMAGE, REGEX_OG_IMAGE_SECURE]) {
    const match = html.match(pattern);
    const imgUrl = match?.[1] || match?.[2];
    const resolved = resolveUrl(imgUrl);
    if (resolved && isProductImage(resolved)) {
      return resolved;
    }
  }

  // Strategy 2: Twitter card image - another official sharing metadata
  const twitterImage = html.match(REGEX_TWITTER_IMAGE);
  const twitterImgUrl = twitterImage?.[1] || twitterImage?.[2];
  const resolvedTwitter = resolveUrl(twitterImgUrl);
  if (resolvedTwitter && isProductImage(resolvedTwitter)) {
    return resolvedTwitter;
  }

  // No image found in official meta tags - return undefined
  // Don't scrape page content as it could lead to IP blocking
  return undefined;
}

// Fetch timeout in milliseconds
const FETCH_TIMEOUT = 10000; // 10 seconds

/**
 * Fetch URL metadata using only official Open Graph and meta tags.
 * This function only reads publicly provided metadata for link sharing.
 * It does NOT scrape dynamic content or prices to avoid blacklisting by retailers.
 *
 * SECURITY: URLs are validated against SSRF attacks before fetching.
 *
 * Price extraction has been intentionally removed because:
 * 1. Server-side scraping of e-commerce sites can lead to IP blocking
 * 2. Price selectors are unreliable and vary between sites
 * 3. Users can manually enter prices in the form
 */
export async function scrapeUrlMetadata(url: string): Promise<UrlMetadata> {
  // Validate URL for SSRF protection
  const validation = isUrlSafeToFetch(url);
  if (!validation.safe) {
    console.error(`[URL-SCRAPER] Blocked unsafe URL: ${validation.reason}`);
    return {};
  }

  try {
    // Create AbortController for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

    const response = await fetch(url, {
      headers: {
        // Use a generic user agent to fetch the page like any other HTTP client
        'User-Agent': 'Mozilla/5.0 (compatible; LinkPreviewBot/1.0)',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      signal: controller.signal,
      redirect: 'follow', // Follow redirects (max 20 by default)
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    // Validate the final URL after redirects (could redirect to internal IP)
    const finalUrl = response.url;
    const finalValidation = isUrlSafeToFetch(finalUrl);
    if (!finalValidation.safe) {
      console.error(`[URL-SCRAPER] Blocked redirect to unsafe URL: ${finalValidation.reason}`);
      return {};
    }

    const html = await response.text();
    const metadata: UrlMetadata = {};

    // Extract Open Graph tags (support both attribute orders)
    // These are official metadata tags that sites provide for social sharing
    // Use pre-compiled regex patterns for performance
    const ogTitle = html.match(REGEX_OG_TITLE);
    const ogDescription = html.match(REGEX_OG_DESCRIPTION);
    const ogSiteName = html.match(REGEX_OG_SITE_NAME);

    // Extract standard meta tags
    const metaDescription = html.match(REGEX_META_DESCRIPTION);
    const titleTag = html.match(REGEX_TITLE_TAG);

    // Extract image from official meta tags only (no scraping)
    metadata.image = extractImage(html, finalUrl);

    metadata.title = ogTitle?.[1] || ogTitle?.[2] || titleTag?.[1] || undefined;
    metadata.description =
      ogDescription?.[1] || ogDescription?.[2] || metaDescription?.[1] || metaDescription?.[2] || undefined;
    metadata.siteName = ogSiteName?.[1] || ogSiteName?.[2] || undefined;

    return metadata;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error('[URL-SCRAPER] Request timed out');
    } else {
      console.error('[URL-SCRAPER] Error fetching URL metadata:', error);
    }
    return {};
  }
}

/**
 * Download an image from a URL.
 *
 * SECURITY: URLs are validated against SSRF attacks before fetching.
 */
export async function downloadImage(imageUrl: string): Promise<Buffer | null> {
  // Validate URL for SSRF protection
  const validation = isUrlSafeToFetch(imageUrl);
  if (!validation.safe) {
    console.error(`[URL-SCRAPER] Blocked unsafe image URL: ${validation.reason}`);
    return null;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT);

    const response = await fetch(imageUrl, {
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) return null;

    // Validate the final URL after redirects
    const finalValidation = isUrlSafeToFetch(response.url);
    if (!finalValidation.safe) {
      console.error(`[URL-SCRAPER] Blocked image redirect to unsafe URL: ${finalValidation.reason}`);
      return null;
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error('[URL-SCRAPER] Image download timed out');
    } else {
      console.error('[URL-SCRAPER] Error downloading image:', error);
    }
    return null;
  }
}
