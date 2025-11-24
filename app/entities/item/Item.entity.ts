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

@Entity()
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

  @Property()
  name!: string;

  @Property({ type: 'text', nullable: true })
  notes?: string;

  @Property({ nullable: true })
  url?: string;

  @Property({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  price?: number;

  @Property({ default: 1 })
  quantity: number = 1;

  @Enum(() => ItemPriority)
  priority: ItemPriority = ItemPriority.MEDIUM;

  @Property({ nullable: true })
  thumbnailUrl?: string;

  @Property({ nullable: true })
  size?: string;

  @Property({ nullable: true })
  color?: string;

  @Property({ nullable: true })
  colorHex?: string;

  @Property({ default: 0 })
  sortOrder: number = 0;

  @Property({ default: false })
  allowGroupDibs: boolean = false;

  @Property({ default: false })
  shipDirectlyToOwner: boolean = false;

  @Property({ default: 0 })
  viewCount: number = 0;

  @Property({ onCreate: () => new Date(), index: true }) // Index for sorting by creation date
  createdAt: Date = new Date();

  @Property({ onUpdate: () => new Date(), index: true }) // Index for sorting by update date
  updatedAt: Date = new Date();

  @OneToMany('Dib', 'item')
  dibs = new Collection<Dib>(this);

  constructor(wishlist: Wishlist, name: string) {
    this.wishlist = wishlist;
    this.name = name;
  }
}
