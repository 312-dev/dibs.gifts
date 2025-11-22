export interface UrlMetadata {
  title?: string;
  description?: string;
  image?: string;
  siteName?: string;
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
    if (/\b(16|24|32|48|64)x\1\b/.test(lowered)) {
      return false;
    }
    return true;
  };

  // Strategy 1: Open Graph image (og:image) - the standard for link sharing
  // This is official metadata sites provide for social sharing, not scraping
  const ogImagePatterns = [
    /<meta\s+(?:property=["']og:image["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+property=["']og:image["'])/i,
    /<meta\s+(?:property=["']og:image:secure_url["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+property=["']og:image:secure_url["'])/i,
  ];

  for (const pattern of ogImagePatterns) {
    const match = html.match(pattern);
    const imgUrl = match?.[1] || match?.[2];
    const resolved = resolveUrl(imgUrl);
    if (resolved && isProductImage(resolved)) {
      return resolved;
    }
  }

  // Strategy 2: Twitter card image - another official sharing metadata
  const twitterImage = html.match(/<meta\s+(?:name=["']twitter:image["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+name=["']twitter:image["'])/i);
  const twitterImgUrl = twitterImage?.[1] || twitterImage?.[2];
  const resolvedTwitter = resolveUrl(twitterImgUrl);
  if (resolvedTwitter && isProductImage(resolvedTwitter)) {
    return resolvedTwitter;
  }

  // No image found in official meta tags - return undefined
  // Don't scrape page content as it could lead to IP blocking
  return undefined;
}

/**
 * Fetch URL metadata using only official Open Graph and meta tags.
 * This function only reads publicly provided metadata for link sharing.
 * It does NOT scrape dynamic content or prices to avoid blacklisting by retailers.
 *
 * Price extraction has been intentionally removed because:
 * 1. Server-side scraping of e-commerce sites can lead to IP blocking
 * 2. Price selectors are unreliable and vary between sites
 * 3. Users can manually enter prices in the form
 */
export async function scrapeUrlMetadata(url: string): Promise<UrlMetadata> {
  try {
    const response = await fetch(url, {
      headers: {
        // Use a generic user agent to fetch the page like any other HTTP client
        'User-Agent': 'Mozilla/5.0 (compatible; LinkPreviewBot/1.0)',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const html = await response.text();
    const metadata: UrlMetadata = {};

    // Extract Open Graph tags (support both attribute orders)
    // These are official metadata tags that sites provide for social sharing
    const ogTitle = html.match(/<meta\s+(?:property=["']og:title["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+property=["']og:title["'])/i);
    const ogDescription = html.match(
      /<meta\s+(?:property=["']og:description["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+property=["']og:description["'])/i
    );
    const ogSiteName = html.match(
      /<meta\s+(?:property=["']og:site_name["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+property=["']og:site_name["'])/i
    );

    // Extract standard meta tags
    const metaDescription = html.match(
      /<meta\s+(?:name=["']description["']\s+content=["']([^"']+)["']|content=["']([^"']+)["']\s+name=["']description["'])/i
    );
    const titleTag = html.match(/<title>([^<]+)<\/title>/i);

    // Extract image from official meta tags only (no scraping)
    metadata.image = extractImage(html, url);

    metadata.title = ogTitle?.[1] || ogTitle?.[2] || titleTag?.[1] || undefined;
    metadata.description = ogDescription?.[1] || ogDescription?.[2] || metaDescription?.[1] || metaDescription?.[2] || undefined;
    metadata.siteName = ogSiteName?.[1] || ogSiteName?.[2] || undefined;

    return metadata;
  } catch (error) {
    console.error('Error fetching URL metadata:', error);
    return {};
  }
}

export async function downloadImage(imageUrl: string): Promise<Buffer | null> {
  try {
    const response = await fetch(imageUrl);
    if (!response.ok) return null;

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
  } catch (error) {
    console.error('Error downloading image:', error);
    return null;
  }
}
