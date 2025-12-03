import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class PushSubscription {
  id: string = randomUUID();
  user!: User;
  endpoint!: string;
  p256dh!: string;
  auth!: string;
  userAgent?: string;
  deviceName?: string;
  isActive: boolean = true;
  lastUsedAt: Date = new Date();
  createdAt: Date = new Date();

  constructor(user: User, endpoint: string, p256dh: string, auth: string) {
    this.user = user;
    this.endpoint = endpoint;
    this.p256dh = p256dh;
    this.auth = auth;
  }
}

preserveEntityName(PushSubscription, 'PushSubscription');

export const PushSubscriptionSchema = new EntitySchema<PushSubscription>({
  class: PushSubscription,
  name: 'PushSubscription',
  tableName: 'push_subscription',
  indexes: [{ properties: ['user', 'isActive'] }],
  uniques: [{ properties: ['user', 'endpoint'] }],
  properties: {
    id: { type: 'uuid', primary: true },
    user: { kind: 'm:1', entity: () => User, index: true, deleteRule: 'cascade' },
    endpoint: { type: 'text' },
    p256dh: { type: 'text' },
    auth: { type: 'text' },
    userAgent: { type: 'text', nullable: true },
    deviceName: { type: 'string', nullable: true },
    isActive: { type: 'boolean', default: true },
    lastUsedAt: { type: 'datetime', onCreate: () => new Date() },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
