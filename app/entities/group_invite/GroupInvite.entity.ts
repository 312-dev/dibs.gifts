import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Group } from '../group/Group.entity';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export enum InviteType {
  CODE = 'CODE',
  LINK = 'LINK',
  EMAIL = 'EMAIL',
}

export class GroupInvite {
  id: string = randomUUID();
  group!: Group;
  token!: string;
  type!: InviteType;
  createdBy!: User;
  emailInvitedUser?: string;
  usedCount: number = 0;
  maxUses?: number;
  expiresAt!: Date;
  isActive: boolean = true;
  createdAt: Date = new Date();
  lastUsedAt?: Date;
  lastSentAt?: Date;
  suggestedDisplayName?: string;
  hasPendingWishlists: boolean = false;

  constructor(
    group: Group,
    token: string,
    type: InviteType,
    createdBy: User,
    expiresAt: Date
  ) {
    this.group = group;
    this.token = token;
    this.type = type;
    this.createdBy = createdBy;
    this.expiresAt = expiresAt;
  }
}

preserveEntityName(GroupInvite, 'GroupInvite');

export const GroupInviteSchema = new EntitySchema<GroupInvite>({
  class: GroupInvite,
  name: 'GroupInvite',
  tableName: 'group_invite',
  properties: {
    id: { type: 'uuid', primary: true },
    group: { kind: 'm:1', entity: () => Group, deleteRule: 'cascade', index: true },
    token: { type: 'string', unique: true },
    type: { enum: true, items: () => InviteType },
    createdBy: { kind: 'm:1', entity: () => User },
    emailInvitedUser: { type: 'string', nullable: true },
    usedCount: { type: 'integer', default: 0 },
    maxUses: { type: 'integer', nullable: true },
    expiresAt: { type: 'datetime', index: true },
    isActive: { type: 'boolean', default: true, index: true },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
    lastUsedAt: { type: 'datetime', nullable: true },
    lastSentAt: { type: 'datetime', nullable: true },
    suggestedDisplayName: { type: 'string', length: 50, nullable: true },
    hasPendingWishlists: { type: 'boolean', default: false },
  },
});
