import { EntitySchema } from '@mikro-orm/core';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class Session {
  id!: number;
  sessionToken!: string;
  user!: User;
  expires!: Date;
  // Device tracking fields
  ipAddress?: string;
  userAgent?: string;
  deviceType?: string;
  browser?: string;
  os?: string;
  country?: string;
  city?: string;
  lastActiveAt?: Date;
}

preserveEntityName(Session, 'Session');

export const SessionSchema = new EntitySchema<Session>({
  class: Session,
  name: 'Session',
  tableName: 'session',
  properties: {
    id: { type: 'integer', primary: true },
    sessionToken: { type: 'string', unique: true },
    user: { kind: 'm:1', entity: () => User, deleteRule: 'cascade', index: true },
    expires: { type: 'timestamp', index: true },
    // Device tracking fields
    ipAddress: { type: 'string', length: 45, nullable: true },
    userAgent: { type: 'text', nullable: true },
    deviceType: { type: 'string', length: 20, nullable: true },
    browser: { type: 'string', length: 50, nullable: true },
    os: { type: 'string', length: 50, nullable: true },
    country: { type: 'string', length: 100, nullable: true },
    city: { type: 'string', length: 100, nullable: true },
    lastActiveAt: { type: 'timestamp', nullable: true },
  },
});
