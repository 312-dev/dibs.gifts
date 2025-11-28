import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export interface BannerPosition {
  y: number;
  x?: number;
  zoom?: number;
  cropArea?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
}

export interface GroupShippingAddress {
  encrypted: string;
}

export interface GroupSettings {
  enableBirthdays?: boolean;
  dibsLockoutDays?: number;
  groupDibsEnabled?: boolean;
  groupDibsMinPrice?: number;
  spendLimitsEnabled?: boolean;
  defaultSpendLimit?: number;
  perMemberLimits?: {
    [userId: string]: number;
  };
  maxMembers?: number;
  inviteCodesEnabled?: boolean;
  allowMemberInvites?: boolean;
  allowMemberEventCreation?: boolean;
  enableSpendingRatioBar?: boolean;
}

export class Group {
  id: string = randomUUID();
  name!: string;
  description?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  bannerOriginalUrl?: string;
  bannerPosition?: BannerPosition;
  bannerHeightPercent?: number;
  shippingAddress?: GroupShippingAddress;
  settings: GroupSettings = {};
  superAdmin!: User;
  createdAt: Date = new Date();
  updatedAt: Date = new Date();

  constructor(name: string, superAdmin: User) {
    this.name = name;
    this.superAdmin = superAdmin;
  }
}

preserveEntityName(Group, 'Group');

export const GroupSchema = new EntitySchema<Group>({
  class: Group,
  name: 'Group',
  tableName: 'group',
  properties: {
    id: { type: 'uuid', primary: true },
    name: { type: 'string' },
    description: { type: 'text', nullable: true },
    avatarUrl: { type: 'string', nullable: true },
    bannerUrl: { type: 'string', nullable: true },
    bannerOriginalUrl: { type: 'string', nullable: true },
    bannerPosition: { type: 'jsonb', nullable: true },
    bannerHeightPercent: { type: 'integer', nullable: true },
    shippingAddress: { type: 'jsonb', nullable: true },
    settings: { type: 'jsonb' },
    superAdmin: { kind: 'm:1', entity: () => User, index: true },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
    updatedAt: { type: 'datetime', onUpdate: () => new Date() },
  },
});
