import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { Group } from '../group/Group.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';
import { SupportPermission } from '@/shared/types/support-permission';

export class AdminSession {
  id: string = randomUUID();
  user!: User;
  elevatedUntil!: Date;
  elevatedAt: Date = new Date();
  ipAddress?: string;
  createdAt: Date = new Date();

  // 2FA verification tracking
  twoFaVerifiedAt?: Date;

  // Support code session fields
  activeSupportGroup?: Group;
  activeSupportPermissions?: SupportPermission[];
  activeSupportCodeId?: string;
  supportSessionExpiresAt?: Date;

  constructor(user: User, elevatedUntil: Date) {
    this.user = user;
    this.elevatedUntil = elevatedUntil;
  }
}

preserveEntityName(AdminSession, 'AdminSession');

export const AdminSessionSchema = new EntitySchema<AdminSession>({
  class: AdminSession,
  name: 'AdminSession',
  tableName: 'admin_session',
  indexes: [
    { properties: ['user'] },
    { properties: ['elevatedUntil'] },
  ],
  properties: {
    id: { type: 'uuid', primary: true },
    user: { kind: 'm:1', entity: () => User, deleteRule: 'cascade' },
    elevatedUntil: { type: 'datetime' },
    elevatedAt: { type: 'datetime', onCreate: () => new Date() },
    ipAddress: { type: 'string', length: 45, nullable: true },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
    // 2FA verification tracking
    twoFaVerifiedAt: { type: 'datetime', nullable: true },
    // Support code session fields
    activeSupportGroup: {
      kind: 'm:1',
      entity: () => Group,
      nullable: true,
      deleteRule: 'set null',
    },
    activeSupportPermissions: { type: 'jsonb', nullable: true },
    activeSupportCodeId: { type: 'uuid', nullable: true },
    supportSessionExpiresAt: { type: 'datetime', nullable: true },
  },
});
