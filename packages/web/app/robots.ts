import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://dib.gifts';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/auth/',
          '/dashboard/',
          '/wishlists/',
          '/groups/',
          '/account/',
          '/notifications/',
          '/onboarding/',
          '/add/',
          '/invite/',
          '/verify-email-change/',
          '/events/',
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
