import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Item } from '../item/Item.entity';
import { User } from '../user/User.entity';
import { Group } from '../group/Group.entity';
import type { GiftIdea } from '../gift-idea/GiftIdea.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export enum DibType {
  INDIVIDUAL = 'INDIVIDUAL',
  GROUP_INITIATOR = 'GROUP_INITIATOR',
  GROUP_PARTICIPANT = 'GROUP_PARTICIPANT',
}

export class Dib {
  id: string = randomUUID();
  item?: Item;
  giftIdea?: GiftIdea;
  user!: User;
  group?: Group;
  type: DibType = DibType.INDIVIDUAL;
  groupDibId?: string;
  targetParticipants?: number;
  contributionAmount?: number;
  participantPurchased: boolean = false;
  participantPurchasedAt?: Date;
  participantSettled: boolean = false;
  participantSettledAt?: Date;
  allowFlexibleContributions: boolean = false;
  deadline?: Date;
  isAnonymousToOutsiders: boolean = true;
  quantity: number = 1;
  createdAt: Date = new Date();
  purchased: boolean = false;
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

preserveEntityName(Dib, 'Dib');

export const DibSchema = new EntitySchema<Dib>({
  class: Dib,
  name: 'Dib',
  tableName: 'dib',
  indexes: [{ properties: ['item', 'user'] }],
  properties: {
    id: { type: 'uuid', primary: true },
    item: { kind: 'm:1', entity: () => Item, nullable: true, index: true },
    giftIdea: { kind: 'm:1', entity: 'GiftIdea', nullable: true },
    user: { kind: 'm:1', entity: () => User, index: true },
    group: { kind: 'm:1', entity: () => Group, nullable: true },
    type: { enum: true, items: () => DibType, default: DibType.INDIVIDUAL },
    groupDibId: { type: 'string', nullable: true },
    targetParticipants: { type: 'integer', nullable: true },
    contributionAmount: { type: 'decimal', precision: 10, scale: 2, nullable: true },
    participantPurchased: { type: 'boolean', default: false },
    participantPurchasedAt: { type: 'timestamp', nullable: true },
    participantSettled: { type: 'boolean', default: false },
    participantSettledAt: { type: 'timestamp', nullable: true },
    allowFlexibleContributions: { type: 'boolean', default: false },
    deadline: { type: 'timestamp', nullable: true },
    isAnonymousToOutsiders: { type: 'boolean', default: true },
    quantity: { type: 'integer', default: 1 },
    createdAt: { type: 'datetime', onCreate: () => new Date(), index: true },
    purchased: { type: 'boolean', default: false },
    purchasedAt: { type: 'datetime', nullable: true },
  },
});
