import { Entity, PrimaryKey, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Item } from '../item/Item.entity';
import { User } from '../user/User.entity';
import { Group } from '../group/Group.entity';

export enum DibType {
  INDIVIDUAL = 'INDIVIDUAL',
  GROUP_INITIATOR = 'GROUP_INITIATOR',
  GROUP_PARTICIPANT = 'GROUP_PARTICIPANT',
}

@Entity()
export class Dib {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => Item)
  item!: Item;

  @ManyToOne(() => User)
  user!: User;

  @ManyToOne(() => Group, { nullable: true })
  group?: Group;

  @Enum(() => DibType)
  type: DibType = DibType.INDIVIDUAL;

  @Property({ nullable: true })
  groupDibId?: string;

  @Property({ nullable: true })
  targetParticipants?: number;

  @Property({ default: true })
  isAnonymousToOutsiders: boolean = true;

  @Property({ default: 1 })
  quantity: number = 1;

  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ default: false })
  purchased: boolean = false;

  @Property({ nullable: true })
  purchasedAt?: Date;

  constructor(item: Item, user: User, type: DibType = DibType.INDIVIDUAL, quantity: number = 1) {
    this.item = item;
    this.user = user;
    this.type = type;
    this.quantity = quantity;
  }
}
