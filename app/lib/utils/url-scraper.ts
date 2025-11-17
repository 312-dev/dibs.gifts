export interface UrlMetadata {
  title?: string;
  description?: string;
  image?: string;
  price?: number;
  siteName?: string;
}

export async function scrapeUrlMetadata(url: string): Promise<UrlMetadata> {
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; WishlistBot/1.0)',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const html = await response.text();
    const metadata: UrlMetadata = {};

    // Extract Open Graph tags
    const ogTitle = html.match(/<meta\s+property=["']og:title["']\s+content=["']([^"']+)["']/i);
    const ogDescription = html.match(
      /<meta\s+property=["']og:description["']\s+content=["']([^"']+)["']/i
    );
    const ogImage = html.match(/<meta\s+property=["']og:image["']\s+content=["']([^"']+)["']/i);
    const ogSiteName = html.match(
      /<meta\s+property=["']og:site_name["']\s+content=["']([^"']+)["']/i
    );

    // Extract regular meta tags
    const metaDescription = html.match(
      /<meta\s+name=["']description["']\s+content=["']([^"']+)["']/i
    );
    const titleTag = html.match(/<title>([^<]+)<\/title>/i);

    // Try to extract price
    const pricePatterns = [
      /\$(\d+(?:\.\d{2})?)/,
      /price["\s:]+(\d+(?:\.\d{2})?)/i,
      /["']price["']:\s*["']?(\d+(?:\.\d{2})?)/i,
    ];

    for (const pattern of pricePatterns) {
      const match = html.match(pattern);
      if (match) {
        metadata.price = parseFloat(match[1]);
        break;
      }
    }

    metadata.title = ogTitle?.[1] || titleTag?.[1] || undefined;
    metadata.description = ogDescription?.[1] || metaDescription?.[1] || undefined;
    metadata.image = ogImage?.[1] || undefined;
    metadata.siteName = ogSiteName?.[1] || undefined;

    // Resolve relative URLs
    if (metadata.image && !metadata.image.startsWith('http')) {
      const urlObj = new URL(url);
      metadata.image = new URL(metadata.image, urlObj.origin).href;
    }

    return metadata;
  } catch (error) {
    console.error('Error scraping URL:', error);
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
