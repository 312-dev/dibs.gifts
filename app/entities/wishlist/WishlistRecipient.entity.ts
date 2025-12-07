import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Wishlist } from './Wishlist.entity';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

/**
 * WishlistRecipient represents a user who is a recipient of a shared wishlist.
 * Recipients are people receiving gifts - they CANNOT see dib activity or gift ideas.
 * This is the inverse of collaborators who CAN see dib activity.
 *
 * Used primarily for SINGLE_SHARED_LIST events where one shared list is created
 * and certain users are designated as recipients (gift receivers).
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
