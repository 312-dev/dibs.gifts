import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Wishlist } from './Wishlist.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

/**
 * WishlistLink entity represents a link between two wishlists.
 * The parentWishlist displays items from the linkedWishlist at the bottom.
 * Only one linked list per parent is allowed (enforced by unique constraint).
 */
export class WishlistLink {
  id: string = randomUUID();
  parentWishlist!: Wishlist;
  linkedWishlist!: Wishlist;
  createdAt: Date = new Date();
}

preserveEntityName(WishlistLink, 'WishlistLink');

export const WishlistLinkSchema = new EntitySchema<WishlistLink>({
  class: WishlistLink,
  name: 'WishlistLink',
  tableName: 'wishlist_link',
  properties: {
    id: { type: 'uuid', primary: true },
    parentWishlist: {
      kind: 'm:1',
      entity: () => Wishlist,
      unique: true, // Ensures only one linked list per parent
    },
    linkedWishlist: {
      kind: 'm:1',
      entity: () => Wishlist,
    },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
