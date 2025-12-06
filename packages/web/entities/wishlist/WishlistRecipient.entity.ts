import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Wishlist } from './Wishlist.entity';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

/**
 * WishlistRecipient represents a user who will receive gifts from a shared event wishlist.
 * Recipients CANNOT see dib activity (who claimed items) on the wishlist.
 * This is the inverse of "collaborators" - recipients have LESS visibility, not more.
 */
export class WishlistRecipient {
  id: string = randomUUID();
  wishlist!: Wishlist;
  user!: User;
  addedBy!: User;
  addedAt: Date = new Date();

  constructor(wishlist: Wishlist, user: User, addedBy: User) {
    this.wishlist = wishlist;
    this.user = user;
    this.addedBy = addedBy;
  }
}

preserveEntityName(WishlistRecipient, 'WishlistRecipient');

export const WishlistRecipientSchema = new EntitySchema<WishlistRecipient>({
  class: WishlistRecipient,
  name: 'WishlistRecipient',
  tableName: 'wishlist_recipient',
  indexes: [{ properties: ['wishlist', 'user'], options: { unique: true } }],
  properties: {
    id: { type: 'uuid', primary: true },
    wishlist: { kind: 'm:1', entity: () => Wishlist, deleteRule: 'cascade', index: true },
    user: { kind: 'm:1', entity: () => User, deleteRule: 'cascade', index: true },
    addedBy: { kind: 'm:1', entity: () => User },
    addedAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
