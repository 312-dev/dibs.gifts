import { EntitySchema, Collection } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Wishlist } from '../wishlist/Wishlist.entity';
import { User } from '../user/User.entity';
import type { Dib } from '../dib/Dib.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class GiftIdea {
  id: string = randomUUID();
  wishlist!: Wishlist;
  addedByUser!: User;
  name!: string;
  notes?: string;
  url?: string;
  price?: number;
  quantity: number = 1;
  thumbnailUrl?: string;
  visibleToGroup: boolean = false;
  allowGroupDibs: boolean = false;
  createdAt: Date = new Date();
  updatedAt: Date = new Date();
  dibs = new Collection<Dib>(this);

  constructor(wishlist: Wishlist, addedByUser: User, name: string) {
    this.wishlist = wishlist;
    this.addedByUser = addedByUser;
    this.name = name;
  }
}

preserveEntityName(GiftIdea, 'GiftIdea');

export const GiftIdeaSchema = new EntitySchema<GiftIdea>({
  class: GiftIdea,
  name: 'GiftIdea',
  tableName: 'gift_idea',
  properties: {
    id: { type: 'uuid', primary: true },
    wishlist: { kind: 'm:1', entity: () => Wishlist },
    addedByUser: { kind: 'm:1', entity: () => User },
    name: { type: 'string' },
    notes: { type: 'text', nullable: true },
    url: { type: 'string', nullable: true },
    price: { type: 'decimal', precision: 10, scale: 2, nullable: true },
    quantity: { type: 'integer', default: 1 },
    thumbnailUrl: { type: 'string', nullable: true },
    visibleToGroup: { type: 'boolean', default: false },
    allowGroupDibs: { type: 'boolean', default: false },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
    updatedAt: { type: 'datetime', onUpdate: () => new Date() },
    dibs: { kind: '1:m', entity: 'Dib', mappedBy: 'giftIdea' },
  },
});
