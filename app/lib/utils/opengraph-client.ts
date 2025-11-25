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
function isShortenerUrl(url: string): boolean {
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
 */
async function expandShortenedUrl(url: string): Promise<string> {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    // Use HEAD request to follow redirects without downloading the full page
    const response = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; LinkPreviewBot/1.0)',
      },
    });

    clearTimeout(timeoutId);

    // Return the final URL after redirects
    const finalUrl = response.url;

    if (finalUrl && finalUrl !== url) {
      console.log(`[OpenGraph] Expanded URL: ${url} -> ${finalUrl}`);
      return finalUrl;
    }

    return url;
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
  let price: number | undefined;
  if (graph.products && Array.isArray(graph.products) && graph.products.length > 0) {
    const product = graph.products[0];
    if (product.offers && Array.isArray(product.offers) && product.offers.length > 0) {
      const offer = product.offers[0];
      if (typeof offer.price === 'number') {
        price = offer.price;
      } else if (typeof offer.lowPrice === 'number') {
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

    console.log('[OpenGraph] Response for URL:', targetUrl);
    console.log('[OpenGraph] Status:', status);
    console.log('[OpenGraph] Response data:', JSON.stringify(data, null, 2));

    // Check for OpenGraph.io error responses
    if (data.error) {
      const errorCode = data.error.code;
      const targetCode = data.error.targetCode;

      console.error('[OpenGraph] Error details:', {
        code: errorCode,
        message: data.error.message,
        targetCode,
        details: data.error.details,
      });

      // Error code -2005 with targetCode 400/403 often means a cached bad response
      // Retry with full_render=true to bypass cache and use headless browser
      if (errorCode === -2005 && (targetCode === 400 || targetCode === 403)) {
        console.log('[OpenGraph] Retrying with full_render=true...');

        const retryResult = await makeOpenGraphRequest(targetUrl, apiKey, { fullRender: true });

        console.log('[OpenGraph] Retry status:', retryResult.status);
        console.log('[OpenGraph] Retry data:', JSON.stringify(retryResult.data, null, 2));

        if (retryResult.data.error) {
          console.error('[OpenGraph] Retry also failed:', retryResult.data.error);
          return wasExpanded ? { expandedUrl: targetUrl } : {};
        }

        const metadata = extractMetadata(retryResult.data);
        return wasExpanded ? { ...metadata, expandedUrl: targetUrl } : metadata;
      }

      return wasExpanded ? { expandedUrl: targetUrl } : {};
    }

    if (status !== 200) {
      console.error(`[OpenGraph] HTTP error: ${status}`);
      return wasExpanded ? { expandedUrl: targetUrl } : {};
    }

    const metadata = extractMetadata(data);
    return wasExpanded ? { ...metadata, expandedUrl: targetUrl } : metadata;
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error('[OpenGraph] Request timed out');
    } else {
      console.error('[OpenGraph] Error fetching metadata:', error);
    }
    return wasExpanded ? { expandedUrl: targetUrl } : {};
  }
}
