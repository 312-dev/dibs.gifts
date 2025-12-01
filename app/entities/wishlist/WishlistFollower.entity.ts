import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Wishlist } from './Wishlist.entity';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class WishlistFollower {
  id: string = randomUUID();
  wishlist!: Wishlist;
  user!: User;
  followedAt: Date = new Date();
  /**
   * When set, indicates the user has unfollowed.
   * Used to prevent auto-re-following on subsequent dibs.
   * null = actively following, Date = unfollowed at that time
   */
  unfollowedAt: Date | null = null;

  constructor(wishlist: Wishlist, user: User) {
    this.wishlist = wishlist;
    this.user = user;
  }
}

preserveEntityName(WishlistFollower, 'WishlistFollower');

export const WishlistFollowerSchema = new EntitySchema<WishlistFollower>({
  class: WishlistFollower,
  name: 'WishlistFollower',
  tableName: 'wishlist_follower',
  indexes: [{ properties: ['wishlist', 'user'], options: { unique: true } }],
  properties: {
    id: { type: 'uuid', primary: true },
    wishlist: { kind: 'm:1', entity: () => Wishlist, deleteRule: 'cascade', index: true },
    user: { kind: 'm:1', entity: () => User, deleteRule: 'cascade', index: true },
    followedAt: { type: 'datetime', onCreate: () => new Date() },
    unfollowedAt: { type: 'datetime', nullable: true },
  },
});
