import {
  Entity,
  PrimaryKey,
  Property,
  ManyToOne,
  OneToMany,
  Collection,
  Enum,
  Index,
} from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Wishlist } from '../wishlist/Wishlist.entity';
import { User } from '../user/User.entity';
import { Dib } from '../dib/Dib.entity';

export enum ItemPriority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
}

@Entity({ tableName: 'item' })
@Index({ properties: ['wishlist', 'priority', 'sortOrder'] }) // Composite index for common query pattern
export class Item {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => Wishlist, { index: true }) // Index for filtering by wishlist
  wishlist!: Wishlist;

  @ManyToOne(() => User, { nullable: true, index: true }) // Index for filtering by user
  addedByUser?: User;

  @ManyToOne(() => User, { nullable: true })
  assignedTo?: User;

  @Property({ type: 'string' })
  name!: string;

  @Property({ type: 'text', nullable: true })
  notes?: string;

  @Property({ type: 'string', nullable: true })
  url?: string;

  @Property({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  price?: number;

  @Property({ type: 'integer', default: 1 })
  quantity: number = 1;

  @Enum(() => ItemPriority)
  priority: ItemPriority = ItemPriority.MEDIUM;

  @Property({ type: 'string', nullable: true })
  thumbnailUrl?: string;

  @Property({ type: 'string', nullable: true })
  size?: string;

  @Property({ type: 'string', nullable: true })
  color?: string;

  @Property({ type: 'string', nullable: true })
  colorHex?: string;

  @Property({ type: 'integer', default: 0 })
  sortOrder: number = 0;

  @Property({ type: 'boolean', default: false })
  allowGroupDibs: boolean = false;

  @Property({ type: 'boolean', default: false })
  shipDirectlyToOwner: boolean = false;

  @Property({ type: 'integer', default: 0 })
  viewCount: number = 0;

  @Property({ type: 'datetime', onCreate: () => new Date(), index: true }) // Index for sorting by creation date
  createdAt: Date = new Date();

  @Property({ type: 'datetime', onUpdate: () => new Date(), index: true }) // Index for sorting by update date
  updatedAt: Date = new Date();

  @OneToMany('Dib', 'item')
  dibs = new Collection<Dib>(this);

  constructor(wishlist: Wishlist, name: string) {
    this.wishlist = wishlist;
    this.name = name;
  }
}
