import { lookup } from 'dns/promises';

/** Enable debug logging for OpenGraph requests (disabled in production) */
const DEBUG_OPENGRAPH = process.env.NODE_ENV === 'development' && process.env.DEBUG_OPENGRAPH === 'true';

export interface OpenGraphMetadata {
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  price?: number;
  /** The final URL after expanding any shortened links */
  expandedUrl?: string;
}

/**
 * Check if an IP address is in a private/reserved range.
 * This prevents SSRF attacks by blocking requests to internal networks.
 */
function isPrivateIP(ip: string): boolean {
  // IPv4 private ranges
  const ipv4PrivateRanges = [
    /^127\./,                    // Loopback (127.0.0.0/8)
    /^10\./,                     // Private Class A (10.0.0.0/8)
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./, // Private Class B (172.16.0.0/12)
    /^192\.168\./,               // Private Class C (192.168.0.0/16)
    /^169\.254\./,               // Link-local (169.254.0.0/16)
    /^0\./,                      // Current network (0.0.0.0/8)
    /^224\./,                    // Multicast (224.0.0.0/4)
    /^240\./,                    // Reserved (240.0.0.0/4)
    /^255\./,                    // Broadcast
  ];

  // IPv6 private ranges
  const ipv6PrivateRanges = [
    /^::1$/,                     // Loopback
    /^fe80:/i,                   // Link-local
    /^fc00:/i,                   // Unique local (fc00::/7)
    /^fd/i,                      // Unique local
    /^::ffff:127\./,             // IPv4-mapped loopback
    /^::ffff:10\./,              // IPv4-mapped private
    /^::ffff:172\.(1[6-9]|2[0-9]|3[0-1])\./, // IPv4-mapped private
    /^::ffff:192\.168\./,        // IPv4-mapped private
  ];

  // Check IPv4 ranges
  for (const range of ipv4PrivateRanges) {
    if (range.test(ip)) return true;
  }

  // Check IPv6 ranges
  for (const range of ipv6PrivateRanges) {
    if (range.test(ip)) return true;
  }

  return false;
}

/**
 * Validate that a URL doesn't resolve to a private IP address.
 * Returns true if the URL is safe, false if it resolves to a private IP.
 */
async function isUrlSafe(url: string): Promise<boolean> {
  try {
    const hostname = new URL(url).hostname;

    // Check if hostname is already an IP address
    if (/^[\d.]+$/.test(hostname) || hostname.includes(':')) {
      return !isPrivateIP(hostname);
    }

    // Resolve hostname to IP and check
    const result = await lookup(hostname);
    return !isPrivateIP(result.address);
  } catch {
    // If we can't resolve, allow it (DNS errors will fail later anyway)
    return true;
  }
}

/**
 * List of known URL shortener domains that should be expanded before fetching metadata.
 * These are domains that redirect to the full URL.
 */
const SHORTENER_DOMAINS = [
  'a.co',          // Amazon short links
  'amzn.to',       // Amazon affiliate short links
  'amzn.com',      // Amazon short domain
  'bit.ly',        // Bitly
  't.co',          // Twitter
  'goo.gl',        // Google (deprecated but still works)
  'tinyurl.com',   // TinyURL
  'ow.ly',         // Hootsuite
  'is.gd',         // is.gd
  'buff.ly',       // Buffer
];

/**
 * Check if a URL is from a known shortener domain.
 */
export function isShortenerUrl(url: string): boolean {
  try {
    const hostname = new URL(url).hostname.toLowerCase();
    return SHORTENER_DOMAINS.some(domain =>
      hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

/**
 * Expand a shortened URL by following redirects.
 * Returns the final URL after all redirects, or the original URL if expansion fails.
 * Includes SSRF protection by validating final URL doesn't resolve to private IPs.
 */
export async function expandShortenedUrl(url: string): Promise<string> {
  try {
    // Security: Validate the initial URL doesn't point to private IP
    if (!(await isUrlSafe(url))) {
      console.warn(`[OpenGraph] Blocked request to private IP: ${url}`);
      return url;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    // Use GET request with 'manual' redirect to follow redirects one at a time.
    // We use GET because some shorteners (especially Amazon's a.co) return 404 for HEAD requests.
    // Using a browser-like User-Agent because some shorteners block bot UAs.
    let currentUrl = url;
    let redirectCount = 0;
    const MAX_REDIRECTS = 5;
    let hadSuccessfulRedirect = false;

    while (redirectCount < MAX_REDIRECTS) {
      const response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        },
      });

      // 3xx redirect - follow it
      if (response.status >= 300 && response.status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          // No location header, can't follow redirect
          clearTimeout(timeoutId);
          return hadSuccessfulRedirect ? currentUrl : url;
        }

        // Resolve relative URLs
        currentUrl = new URL(location, currentUrl).toString();
        hadSuccessfulRedirect = true;

        // Security: Validate each redirect hop
        if (!(await isUrlSafe(currentUrl))) {
          console.warn(`[OpenGraph] Blocked redirect to private IP: ${currentUrl}`);
          clearTimeout(timeoutId);
          return url; // Return original URL
        }

        redirectCount++;
        continue;
      }

      // 2xx success - expansion complete
      if (response.status >= 200 && response.status < 300) {
        clearTimeout(timeoutId);

        // Validate final URL doesn't point to private IP
        if (!(await isUrlSafe(currentUrl))) {
          console.warn(`[OpenGraph] Blocked redirect to private IP: ${currentUrl}`);
          return url; // Return original URL
        }

        if (currentUrl !== url) {
          console.log(`[OpenGraph] Expanded URL: ${url} -> ${currentUrl}`);
        }
        return currentUrl;
      }

      // 4xx/5xx error - return original URL, let OpenGraph service handle it
      clearTimeout(timeoutId);
      console.warn(`[OpenGraph] URL expansion got ${response.status} for: ${currentUrl}, using original URL`);
      return url;
    }

    clearTimeout(timeoutId);

    if (redirectCount >= MAX_REDIRECTS) {
      console.warn(`[OpenGraph] Max redirects exceeded for: ${url}`);
      return url;
    }

    return hadSuccessfulRedirect ? currentUrl : url;
  } catch (error) {
    console.error('[OpenGraph] Failed to expand shortened URL:', error);
    return url;
  }
}

/**
 * Clean product name from page title by removing site name suffixes.
 * E.g., "Nike Air Max 90 | Nike.com" -> "Nike Air Max 90"
 */
function cleanProductName(title: string, siteName?: string): string {
  let cleaned = title;

  // Remove common separator patterns with site name
  const separators = [' | ', ' - ', ' – ', ' — ', ' · ', ' : '];
  for (const sep of separators) {
    const lastIndex = cleaned.lastIndexOf(sep);
    if (lastIndex > 0) {
      // Only trim if the suffix looks like a site name (short, at end)
      const suffix = cleaned.slice(lastIndex + sep.length).trim();
      if (suffix.length < 40) {
        cleaned = cleaned.slice(0, lastIndex).trim();
        break;
      }
    }
  }

  // If we have siteName, also try to remove it specifically
  if (siteName) {
    for (const sep of separators) {
      const pattern = `${sep}${siteName}`;
      if (cleaned.toLowerCase().endsWith(pattern.toLowerCase())) {
        cleaned = cleaned.slice(0, -pattern.length).trim();
        break;
      }
    }
  }

  return cleaned || title; // Fallback to original if cleaning fails
}

interface OpenGraphApiResponse {
  error?: {
    code: number;
    message: string;
    targetCode?: number;
    details?: string;
  };
  hybridGraph?: {
    title?: string;
    description?: string;
    image?: string;
    site_name?: string;
    products?: Array<{
      offers?: Array<{
        price?: number;
        lowPrice?: number;
      }>;
    }>;
  };
}

/**
 * Make a single OpenGraph.io API request.
 */
async function makeOpenGraphRequest(
  url: string,
  apiKey: string,
  options: { fullRender?: boolean } = {}
): Promise<{ data: OpenGraphApiResponse; status: number }> {
  const encodedUrl = encodeURIComponent(url);
  const params = new URLSearchParams({
    app_id: apiKey,
    cache_ok: options.fullRender ? 'false' : 'true',
    use_premium: 'true',
  });

  if (options.fullRender) {
    params.set('full_render', 'true');
  }

  const apiUrl = `https://opengraph.io/api/1.1/site/${encodedUrl}?${params}`;

  const controller = new AbortController();
  // Full render takes longer (headless browser), so give it more time
  const timeoutMs = options.fullRender ? 30000 : 10000;
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  const response = await fetch(apiUrl, { signal: controller.signal });
  clearTimeout(timeoutId);

  const data = (await response.json()) as OpenGraphApiResponse;
  return { data, status: response.status };
}

/**
 * Extract metadata from OpenGraph.io response.
 */
function extractMetadata(
  data: OpenGraphApiResponse,
  siteName?: string
): OpenGraphMetadata {
  const graph = data.hybridGraph;
  if (!graph) return {};

  // Extract price from products array if available
  // Note: OpenGraph.io returns -1 as a sentinel value when price is unavailable
  let price: number | undefined;
  if (graph.products && Array.isArray(graph.products) && graph.products.length > 0) {
    const product = graph.products[0];
    if (product.offers && Array.isArray(product.offers) && product.offers.length > 0) {
      const offer = product.offers[0];
      if (typeof offer.price === 'number' && offer.price >= 0) {
        price = offer.price;
      } else if (typeof offer.lowPrice === 'number' && offer.lowPrice >= 0) {
        price = offer.lowPrice;
      }
    }
  }

  return {
    title: graph.title
      ? cleanProductName(graph.title, graph.site_name)
      : undefined,
    description: graph.description || undefined,
    image: graph.image || undefined,
    siteName: graph.site_name || undefined,
    price,
  };
}

/**
 * Fetch URL metadata using OpenGraph.io API.
 * Returns empty metadata on any failure (API down, rate limit, no key).
 * On certain errors (cached 400/403), retries with full_render=true.
 * Does NOT fall back to custom scraping.
 *
 * Automatically expands shortened URLs (a.co, bit.ly, etc.) before fetching metadata.
 */
export async function fetchOpenGraphMetadata(
  url: string
): Promise<OpenGraphMetadata> {
  const apiKey = process.env.OPENGRAPH_API_KEY;

  if (!apiKey) {
    console.warn('[OpenGraph] No OPENGRAPH_API_KEY configured');
    return {};
  }

  // Expand shortened URLs before fetching metadata
  let targetUrl = url;
  let wasExpanded = false;
  if (isShortenerUrl(url)) {
    targetUrl = await expandShortenedUrl(url);
    wasExpanded = targetUrl !== url;
  }

  try {
    // First attempt: standard request with caching
    const { data, status } = await makeOpenGraphRequest(targetUrl, apiKey);

    if (DEBUG_OPENGRAPH) {
      console.log('[OpenGraph] Response for URL:', targetUrl);
      console.log('[OpenGraph] Status:', status);
      console.log('[OpenGraph] Response data:', JSON.stringify(data, null, 2));
    }

    // Check for OpenGraph.io error responses
    if (data.error) {
      const errorCode = data.error.code;
      const targetCode = data.error.targetCode;

      if (DEBUG_OPENGRAPH) {
        console.error('[OpenGraph] Error details:', {
          code: errorCode,
          message: data.error.message,
          targetCode,
          details: data.error.details,
        });
      }

      // Error code -2005 with targetCode 400/403 often means a cached bad response
      // Retry with full_render=true to bypass cache and use headless browser
      if (errorCode === -2005 && (targetCode === 400 || targetCode === 403)) {
        if (DEBUG_OPENGRAPH) {
          console.log('[OpenGraph] Retrying with full_render=true...');
        }

        const retryResult = await makeOpenGraphRequest(targetUrl, apiKey, { fullRender: true });

        if (DEBUG_OPENGRAPH) {
          console.log('[OpenGraph] Retry status:', retryResult.status);
          console.log('[OpenGraph] Retry data:', JSON.stringify(retryResult.data, null, 2));
        }

        if (retryResult.data.error) {
          if (DEBUG_OPENGRAPH) {
            console.error('[OpenGraph] Retry also failed:', retryResult.data.error);
          }
          return wasExpanded ? { expandedUrl: targetUrl } : {};
        }

        const metadata = extractMetadata(retryResult.data);
        return wasExpanded ? { ...metadata, expandedUrl: targetUrl } : metadata;
      }

      return wasExpanded ? { expandedUrl: targetUrl } : {};
    }

    if (status !== 200) {
      if (DEBUG_OPENGRAPH) {
        console.error(`[OpenGraph] HTTP error: ${status}`);
      }
      return wasExpanded ? { expandedUrl: targetUrl } : {};
    }

    const metadata = extractMetadata(data);
    return wasExpanded ? { ...metadata, expandedUrl: targetUrl } : metadata;
  } catch (error) {
    if (DEBUG_OPENGRAPH) {
      if (error instanceof Error && error.name === 'AbortError') {
        console.error('[OpenGraph] Request timed out');
      } else {
        console.error('[OpenGraph] Error fetching metadata:', error);
      }
    }
    return wasExpanded ? { expandedUrl: targetUrl } : {};
  }
}
