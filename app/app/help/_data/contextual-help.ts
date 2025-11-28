import { type ArticleMetadata } from './types';
import { getAllMetadata } from './articles';

/**
 * Route patterns mapped to relevant article slugs (in order of relevance)
 * The first match wins, and the first article in the array is shown
 */
const routeToArticleSlugs: Record<string, string[]> = {
  // Wishlist pages
  '/wishlists': ['creating-wishlist', 'adding-items', 'first-wishlist'],
  '/wishlists/[id]': ['adding-items', 'creating-wishlist', 'sharing-wishlists'],
  '/wishlists/shared': ['sharing-wishlists', 'creating-wishlist'],

  // Groups pages
  '/groups': ['creating-group', 'joining-group', 'inviting-members'],
  '/groups/[id]': ['inviting-members', 'what-are-dibs', 'how-to-dib'],
  '/groups/[id]/settings': ['inviting-members', 'creating-group'],

  // Events pages
  '/events/[id]': ['creating-events', 'what-are-dibs'],

  // Dibs-related pages (group detail often shows dibs)
  '/notifications': ['what-are-dibs', 'how-to-dib', 'group-dibs'],

  // Account pages
  '/account': ['managing-profile', 'creating-account'],

  // Invite pages
  '/invite': ['joining-group', 'inviting-members'],
  '/invite/accept': ['joining-group', 'creating-account'],
  '/invite/wishlist': ['sharing-wishlists', 'joining-group'],

  // Adding items
  '/add': ['adding-items', 'first-wishlist'],

  // Onboarding
  '/onboarding': ['welcome-to-dib-gifts', 'creating-account', 'first-wishlist'],

  // Dashboard
  '/dashboard': ['welcome-to-dib-gifts', 'finding-your-way', 'what-are-dibs'],

  // Auth pages
  '/auth/signin': ['creating-account', 'welcome-to-dib-gifts'],
  '/auth/forgot-password': ['contact-support'],
  '/auth/reset-password': ['contact-support'],

  // Bookmarklet
  '/bookmarklet': ['adding-items', 'first-wishlist'],
};

/**
 * Get the best matching article slug for a given pathname
 * Returns undefined if no contextual help is available
 */
export function getContextualArticleSlug(pathname: string): string | undefined {
  // First try exact match
  if (routeToArticleSlugs[pathname]) {
    return routeToArticleSlugs[pathname][0];
  }

  // Then try pattern matching for dynamic routes
  // Convert pathname like /wishlists/abc123 to /wishlists/[id]
  const patterns = Object.keys(routeToArticleSlugs);

  for (const pattern of patterns) {
    // Convert pattern to regex
    // /groups/[id] -> /groups/[^/]+
    // /groups/[id]/settings -> /groups/[^/]+/settings
    const regexPattern = pattern
      .replace(/\[([^\]]+)\]/g, '[^/]+')
      .replace(/\//g, '\\/');

    const regex = new RegExp(`^${regexPattern}$`);

    if (regex.test(pathname)) {
      return routeToArticleSlugs[pattern][0];
    }
  }

  return undefined;
}

/**
 * Get full article metadata for a given pathname
 * Returns undefined if no contextual help is available
 */
export function getContextualArticle(pathname: string): ArticleMetadata | undefined {
  const slug = getContextualArticleSlug(pathname);
  if (!slug) return undefined;

  const allMetadata = getAllMetadata();
  return allMetadata.find((article) => article.slug === slug);
}

/**
 * Check if contextual help is available for a pathname
 */
export function hasContextualHelp(pathname: string): boolean {
  return getContextualArticleSlug(pathname) !== undefined;
}
