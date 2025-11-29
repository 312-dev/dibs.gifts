import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class Admin2FAConfig {
  id: string = randomUUID();
  user!: User;
  totpSecretEncrypted!: string; // AES-256-GCM encrypted TOTP secret
  setupCompletedAt?: Date;
  lastUsedCounter?: number; // Replay attack prevention
  enabled: boolean = false;
  failedAttempts: number = 0;
  lockedUntil?: Date;
  createdAt: Date = new Date();
  updatedAt: Date = new Date();

  constructor(user: User, totpSecretEncrypted: string) {
    this.user = user;
    this.totpSecretEncrypted = totpSecretEncrypted;
  }
}

preserveEntityName(Admin2FAConfig, 'Admin2FAConfig');

export const Admin2FAConfigSchema = new EntitySchema<Admin2FAConfig>({
  class: Admin2FAConfig,
  name: 'Admin2FAConfig',
  tableName: 'admin_2fa_config',
  indexes: [
    { properties: ['user'], options: { unique: true } },
    { properties: ['lockedUntil'] },
  ],
  properties: {
    id: { type: 'uuid', primary: true },
    user: { kind: '1:1', entity: () => User, deleteRule: 'cascade' },
    totpSecretEncrypted: { type: 'text' },
    setupCompletedAt: { type: 'datetime', nullable: true },
    lastUsedCounter: { type: 'bigint', nullable: true },
    enabled: { type: 'boolean', default: false },
    failedAttempts: { type: 'integer', default: 0 },
    lockedUntil: { type: 'datetime', nullable: true },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
    updatedAt: { type: 'datetime', onUpdate: () => new Date() },
  },
});
