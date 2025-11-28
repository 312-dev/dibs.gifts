import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { Event } from '../event/Event.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

// Re-export from shared types to maintain backwards compatibility
export { WishlistType, WishlistStatus, WishlistVisibility } from '@/shared/types/wishlist-types';
import { WishlistType, WishlistStatus, WishlistVisibility } from '@/shared/types/wishlist-types';

export interface WishlistSettings {
  allowOfflistIdeas?: boolean;
  allowGroupDibs?: boolean;
  showShippingAddress?: boolean;
}

export interface WishlistShippingAddress {
  name?: string;
  street1?: string;
  street2?: string;
  city?: string;
  state?: string;
  postalCode?: string;
  country?: string;
  specialInstructions?: string;
}

export class Wishlist {
  id: string = randomUUID();
  owner!: User;
  event?: Event;
  type!: WishlistType;
  name!: string;
  description?: string;
  visibility: WishlistVisibility = WishlistVisibility.ALL_MY_GROUPS;
  sharedWithGroupIds?: string[];
  shareToken?: string;
  status: WishlistStatus = WishlistStatus.ACTIVE;
  settings: WishlistSettings = {
    allowOfflistIdeas: true,
    allowGroupDibs: false,
    showShippingAddress: false,
  };
  /** Gift preferences/ideas for shared event lists */
  giftPreferences?: string;
  /** Shipping address for shared event lists */
  shippingAddress?: WishlistShippingAddress;
  itemsVersion: number = 1;
  createdAt: Date = new Date();
  updatedAt: Date = new Date();
  archivedAt?: Date;
  /** Tracks when this birthday wishlist was last cleaned up after a birthday grace period */
  lastBirthdayCleanup?: Date;

  constructor(owner: User, type: WishlistType, name: string) {
    this.owner = owner;
    this.type = type;
    this.name = name;
  }
}

preserveEntityName(Wishlist, 'Wishlist');

export const WishlistSchema = new EntitySchema<Wishlist>({
  class: Wishlist,
  name: 'Wishlist',
  tableName: 'wishlist',
  properties: {
    id: { type: 'uuid', primary: true },
    owner: { kind: 'm:1', entity: () => User, index: true },
    event: { kind: 'm:1', entity: () => Event, nullable: true, index: true },
    type: { enum: true, items: () => WishlistType },
    name: { type: 'string' },
    description: { type: 'text', nullable: true },
    visibility: {
      enum: true,
      items: () => WishlistVisibility,
      default: WishlistVisibility.ALL_MY_GROUPS,
    },
    sharedWithGroupIds: { type: 'array', nullable: true },
    shareToken: { type: 'string', nullable: true },
    status: {
      enum: true,
      items: () => WishlistStatus,
      default: WishlistStatus.ACTIVE,
      index: true,
    },
    settings: { type: 'jsonb' },
    giftPreferences: { type: 'text', nullable: true },
    shippingAddress: { type: 'jsonb', nullable: true },
    itemsVersion: { type: 'integer', default: 1 },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
    updatedAt: { type: 'datetime', onUpdate: () => new Date() },
    archivedAt: { type: 'timestamp', nullable: true },
    lastBirthdayCleanup: { type: 'timestamp', nullable: true },
  },
});
