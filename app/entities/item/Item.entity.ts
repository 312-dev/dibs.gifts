import { EntitySchema, Collection } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Wishlist } from '../wishlist/Wishlist.entity';
import { User } from '../user/User.entity';
import type { Dib } from '../dib/Dib.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export enum ItemPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

export class Item {
  id: string = randomUUID();
  wishlist!: Wishlist;
  addedByUser?: User;
  assignedTo?: User;
  name!: string;
  notes?: string;
  url?: string;
  price?: number;
  quantity: number = 1;
  priority: ItemPriority = ItemPriority.MEDIUM;
  thumbnailUrl?: string;
  size?: string;
  color?: string;
  colorHex?: string;
  sortOrder: number = 0;
  allowGroupDibs: boolean = false;
  shipDirectlyToOwner: boolean = false;
  viewCount: number = 0;
  version: number = 1;
  createdAt: Date = new Date();
  updatedAt: Date = new Date();
  dibs = new Collection<Dib>(this);

  constructor(wishlist: Wishlist, name: string) {
    this.wishlist = wishlist;
    this.name = name;
  }
}

preserveEntityName(Item, 'Item');

export const ItemSchema = new EntitySchema<Item>({
  class: Item,
  name: 'Item',
  tableName: 'item',
  indexes: [{ properties: ['wishlist', 'priority', 'sortOrder'] }],
  properties: {
    id: { type: 'uuid', primary: true },
    wishlist: { kind: 'm:1', entity: () => Wishlist, index: true },
    addedByUser: { kind: 'm:1', entity: () => User, nullable: true, index: true },
    assignedTo: { kind: 'm:1', entity: () => User, nullable: true },
    name: { type: 'string' },
    notes: { type: 'text', nullable: true },
    url: { type: 'text', nullable: true },
    price: { type: 'decimal', precision: 10, scale: 2, nullable: true },
    quantity: { type: 'integer', default: 1 },
    priority: { enum: true, items: () => ItemPriority, default: ItemPriority.MEDIUM },
    thumbnailUrl: { type: 'text', nullable: true },
    size: { type: 'string', nullable: true },
    color: { type: 'string', nullable: true },
    colorHex: { type: 'string', nullable: true },
    sortOrder: { type: 'integer', default: 0 },
    allowGroupDibs: { type: 'boolean', default: false },
    shipDirectlyToOwner: { type: 'boolean', default: false },
    viewCount: { type: 'integer', default: 0 },
    version: { type: 'integer', default: 1 },
    createdAt: { type: 'datetime', onCreate: () => new Date(), index: true },
    updatedAt: { type: 'datetime', onUpdate: () => new Date(), index: true },
    dibs: { kind: '1:m', entity: 'Dib', mappedBy: 'item' },
  },
});
