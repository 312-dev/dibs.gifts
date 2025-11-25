export interface OpenGraphMetadata {
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
  price?: number;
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

/**
 * Fetch URL metadata using OpenGraph.io API.
 * Returns empty metadata on any failure (API down, rate limit, no key).
 * Does NOT fall back to custom scraping.
 */
export async function fetchOpenGraphMetadata(
  url: string
): Promise<OpenGraphMetadata> {
  const apiKey = process.env.OPENGRAPH_API_KEY;

  if (!apiKey) {
    console.warn('[OpenGraph] No OPENGRAPH_API_KEY configured');
    return {};
  }

  try {
    const encodedUrl = encodeURIComponent(url);
    const params = new URLSearchParams({
      app_id: apiKey,
      cache_ok: 'true',
      use_premium: 'true',
    });

    const apiUrl = `https://opengraph.io/api/1.1/site/${encodedUrl}?${params}`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(apiUrl, { signal: controller.signal });
    clearTimeout(timeoutId);

    const data = await response.json();

    // Debug: log the full response for troubleshooting
    console.log('[OpenGraph] Response for URL:', url);
    console.log('[OpenGraph] Status:', response.status);
    console.log('[OpenGraph] Response data:', JSON.stringify(data, null, 2));

    // Check for OpenGraph.io error responses (they still return 200 but with error in body)
    if (data.error) {
      console.error('[OpenGraph] Error details:', {
        code: data.error.code,
        message: data.error.message,
        targetCode: data.error.targetCode,
        details: data.error.details,
      });
      return {};
    }

    if (!response.ok) {
      console.error(`[OpenGraph] HTTP error: ${response.status}`);
      return {};
    }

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
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error('[OpenGraph] Request timed out');
    } else {
      console.error('[OpenGraph] Error fetching metadata:', error);
    }
    return {};
  }
}
