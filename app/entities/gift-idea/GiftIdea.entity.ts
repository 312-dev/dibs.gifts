import {
  Entity,
  PrimaryKey,
  Property,
  ManyToOne,
  OneToMany,
  Collection,
} from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Wishlist } from '../wishlist/Wishlist.entity';
import { User } from '../user/User.entity';
import { Dib } from '../dib/Dib.entity';

@Entity({ tableName: 'gift_idea' })
export class GiftIdea {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => Wishlist)
  wishlist!: Wishlist;

  @ManyToOne(() => User)
  addedByUser!: User;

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

  @Property({ type: 'string', nullable: true })
  thumbnailUrl?: string;

  @Property({ type: 'boolean', default: false })
  visibleToGroup: boolean = false;

  @Property({ type: 'boolean', default: false })
  allowGroupDibs: boolean = false;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ type: 'datetime', onUpdate: () => new Date() })
  updatedAt: Date = new Date();

  @OneToMany('Dib', 'giftIdea')
  dibs = new Collection<Dib>(this);

  constructor(wishlist: Wishlist, addedByUser: User, name: string) {
    this.wishlist = wishlist;
    this.addedByUser = addedByUser;
    this.name = name;
  }
}
