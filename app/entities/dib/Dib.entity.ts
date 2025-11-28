import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Item } from '../item/Item.entity';
import { User } from '../user/User.entity';
import { Group } from '../group/Group.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export enum DibType {
  INDIVIDUAL = 'INDIVIDUAL',
  GROUP_INITIATOR = 'GROUP_INITIATOR',
  GROUP_PARTICIPANT = 'GROUP_PARTICIPANT',
}

export class Dib {
  id: string = randomUUID();
  item?: Item;
  user!: User;
  group?: Group;
  type: DibType = DibType.INDIVIDUAL;
  groupDibId?: string;
  /** @deprecated No longer used - group dibs now have unlimited participants */
  targetParticipants?: number;
  contributionAmount?: number;
  participantPurchased: boolean = false;
  participantPurchasedAt?: Date;
  participantSettled: boolean = false;
  participantSettledAt?: Date;
  /** @deprecated Replaced by per-participant isContributionLocked */
  allowFlexibleContributions: boolean = false;
  deadline?: Date;
  isAnonymousToOutsiders: boolean = true;
  /** When true, contributionAmount is locked at a fixed value; when false, it's dynamically calculated */
  isContributionLocked: boolean = false;
  quantity: number = 1;
  createdAt: Date = new Date();
  purchased: boolean = false;
  purchasedAt?: Date;

  constructor(
    user: User,
    type: DibType = DibType.INDIVIDUAL,
    quantity: number = 1,
    item?: Item
  ) {
    this.user = user;
    this.type = type;
    this.quantity = quantity;
    this.item = item;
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
    user: { kind: 'm:1', entity: () => User, index: true },
    group: { kind: 'm:1', entity: () => Group, nullable: true, index: true },
    type: { enum: true, items: () => DibType, default: DibType.INDIVIDUAL },
    groupDibId: { type: 'string', nullable: true },
    targetParticipants: { type: 'integer', nullable: true },
    contributionAmount: { type: 'decimal', precision: 10, scale: 2, nullable: true },
    participantPurchased: { type: 'boolean', default: false },
    participantPurchasedAt: { type: 'timestamp', nullable: true },
    participantSettled: { type: 'boolean', default: false },
    participantSettledAt: { type: 'timestamp', nullable: true },
    allowFlexibleContributions: { type: 'boolean', default: false },
    deadline: { type: 'timestamp', nullable: true, index: true },
    isAnonymousToOutsiders: { type: 'boolean', default: true },
    isContributionLocked: { type: 'boolean', default: false },
    quantity: { type: 'integer', default: 1 },
    createdAt: { type: 'datetime', onCreate: () => new Date(), index: true },
    purchased: { type: 'boolean', default: false, index: true },
    purchasedAt: { type: 'datetime', nullable: true },
  },
});
