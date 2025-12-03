import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Group } from '../group/Group.entity';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

// Re-export SupportPermission from shared types to maintain backwards compatibility
export { SupportPermission } from '@/shared/types/support-permission';
import { SupportPermission } from '@/shared/types/support-permission';

export class SupportCode {
  id: string = randomUUID();
  code!: string;
  group!: Group;
  createdBy!: User;
  usedBy?: User;
  expiresAt!: Date;
  revokedAt?: Date;
  permissions!: SupportPermission[];
  createdAt: Date = new Date();
  usedAt?: Date;

  constructor(
    code: string,
    group: Group,
    createdBy: User,
    expiresAt: Date,
    permissions: SupportPermission[]
  ) {
    this.code = code;
    this.group = group;
    this.createdBy = createdBy;
    this.expiresAt = expiresAt;
    this.permissions = permissions;
  }
}

preserveEntityName(SupportCode, 'SupportCode');

export const SupportCodeSchema = new EntitySchema<SupportCode>({
  class: SupportCode,
  name: 'SupportCode',
  tableName: 'support_code',
  indexes: [
    { properties: ['code'], options: { unique: true } },
    { properties: ['group'] },
    { properties: ['createdBy'] },
    { properties: ['expiresAt'] },
  ],
  properties: {
    id: { type: 'uuid', primary: true },
    code: { type: 'string', length: 20 },
    group: { kind: 'm:1', entity: () => Group, deleteRule: 'cascade' },
    createdBy: { kind: 'm:1', entity: () => User },
    usedBy: { kind: 'm:1', entity: () => User, nullable: true },
    expiresAt: { type: 'datetime' },
    revokedAt: { type: 'datetime', nullable: true },
    permissions: { type: 'jsonb' },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
    usedAt: { type: 'datetime', nullable: true },
  },
});
