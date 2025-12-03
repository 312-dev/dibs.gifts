import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Wishlist } from './Wishlist.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

/**
 * WishlistLink entity represents a symmetric link between two wishlists.
 * Both wishlists display each other's items at the bottom.
 * Either wishlist owner can unlink. Links can be created from either direction.
 * The unique constraint ensures only one link per pair (regardless of order).
 */
export class WishlistLink {
  id: string = randomUUID();
  wishlistA!: Wishlist;
  wishlistB!: Wishlist;
  createdAt: Date = new Date();
}

preserveEntityName(WishlistLink, 'WishlistLink');

export const WishlistLinkSchema = new EntitySchema<WishlistLink>({
  class: WishlistLink,
  name: 'WishlistLink',
  tableName: 'wishlist_link',
  properties: {
    id: { type: 'uuid', primary: true },
    wishlistA: {
      kind: 'm:1',
      entity: () => Wishlist,
      fieldName: 'wishlist_a_id',
    },
    wishlistB: {
      kind: 'm:1',
      entity: () => Wishlist,
      fieldName: 'wishlist_b_id',
    },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
