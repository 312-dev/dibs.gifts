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

@Entity()
export class GiftIdea {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => Wishlist)
  wishlist!: Wishlist;

  @ManyToOne(() => User)
  addedByUser!: User;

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

  @Property({ nullable: true })
  thumbnailUrl?: string;

  @Property({ default: false })
  visibleToGroup: boolean = false;

  @Property({ default: false })
  allowGroupDibs: boolean = false;

  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date();

  @OneToMany('Dib', 'giftIdea')
  dibs = new Collection<Dib>(this);

  constructor(wishlist: Wishlist, addedByUser: User, name: string) {
    this.wishlist = wishlist;
    this.addedByUser = addedByUser;
    this.name = name;
  }
}
