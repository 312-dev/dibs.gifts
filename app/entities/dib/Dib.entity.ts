import { Entity, PrimaryKey, Property, ManyToOne, Enum, Index } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Item } from '../item/Item.entity';
import { User } from '../user/User.entity';
import { Group } from '../group/Group.entity';
import { GiftIdea } from '../gift-idea/GiftIdea.entity';

export enum DibType {
  INDIVIDUAL = 'INDIVIDUAL',
  GROUP_INITIATOR = 'GROUP_INITIATOR',
  GROUP_PARTICIPANT = 'GROUP_PARTICIPANT',
}

@Entity()
@Index({ properties: ['item', 'user'] }) // Composite index for checking if user dibbed an item
export class Dib {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => Item, { nullable: true, index: true }) // Index for filtering by item
  item?: Item;

  @ManyToOne(() => GiftIdea, { nullable: true })
  giftIdea?: GiftIdea;

  @ManyToOne(() => User, { index: true }) // Index for filtering by user
  user!: User;

  @ManyToOne(() => Group, { nullable: true })
  group?: Group;

  @Enum(() => DibType)
  type: DibType = DibType.INDIVIDUAL;

  @Property({ nullable: true })
  groupDibId?: string;

  @Property({ nullable: true })
  targetParticipants?: number;

  @Property({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  contributionAmount?: number;

  @Property({ default: false })
  participantPurchased: boolean = false;

  @Property({ nullable: true, type: 'timestamp' })
  participantPurchasedAt?: Date;

  @Property({ default: false })
  participantSettled: boolean = false;

  @Property({ nullable: true, type: 'timestamp' })
  participantSettledAt?: Date;

  @Property({ default: false })
  allowFlexibleContributions: boolean = false;

  @Property({ nullable: true, type: 'timestamp' })
  deadline?: Date;

  @Property({ default: true })
  isAnonymousToOutsiders: boolean = true;

  @Property({ default: 1 })
  quantity: number = 1;

  @Property({ onCreate: () => new Date(), index: true }) // Index for sorting by creation date
  createdAt: Date = new Date();

  @Property({ default: false })
  purchased: boolean = false;

  @Property({ nullable: true })
  purchasedAt?: Date;

  constructor(
    user: User,
    type: DibType = DibType.INDIVIDUAL,
    quantity: number = 1,
    item?: Item,
    giftIdea?: GiftIdea
  ) {
    this.user = user;
    this.type = type;
    this.quantity = quantity;
    this.item = item;
    this.giftIdea = giftIdea;
  }
}
