/**
 * Utility for generating consistent wishlist display names across the app
 */

/**
 * Get the possessive form of a name.
 * Names ending in 's' get just an apostrophe (e.g., "James' Birthday")
 * Other names get "'s" (e.g., "John's Birthday")
 */
export function getPossessive(name: string): string {
  if (name.toLowerCase().endsWith('s')) {
    return `${name}'`;
  }
  return `${name}'s`;
}

export interface WishlistNameInfo {
  name: string;
  type: 'BIRTHDAY' | 'CUSTOM' | 'EVENT';
  ownerDisplayName?: string | null;
  ownerEmail?: string;
  event?: { name?: string } | null;
}

export interface WishlistNameOptions {
  /** Whether the current user owns this wishlist */
  isOwnWishlist?: boolean;
  /** For linked lists, show possessive form ("User's List" vs "My List") */
  alwaysShowOwner?: boolean;
}

/**
 * Get the display name for a wishlist, following the app's naming conventions:
 * - EVENT wishlists: "{Owner}'s List"
 * - BIRTHDAY wishlists: "My Birthday" (if own) or "{Owner}'s Birthday"
 * - CUSTOM wishlists: The wishlist's custom name
 */
export function getWishlistDisplayName(
  wishlist: WishlistNameInfo,
  options: WishlistNameOptions = {}
): string {
  const { isOwnWishlist = false, alwaysShowOwner = false } = options;
  const ownerName = wishlist.ownerDisplayName || wishlist.ownerEmail || 'User';

  // EVENT wishlists always show "{Owner}'s List"
  if (wishlist.type === 'EVENT' || wishlist.event) {
    if (isOwnWishlist && !alwaysShowOwner) {
      return 'My List';
    }
    return `${getPossessive(ownerName)} List`;
  }

  // BIRTHDAY wishlists
  if (wishlist.type === 'BIRTHDAY') {
    if (isOwnWishlist && !alwaysShowOwner) {
      return 'My Birthday';
    }
    return `${getPossessive(ownerName)} Birthday`;
  }

  // CUSTOM wishlists use their custom name
  return wishlist.name;
}
