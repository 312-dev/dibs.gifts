import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

/**
 * Stores elevation verification requests for magic-link admins.
 * These admins don't have passwords, so they need to verify via email code.
 */
export class AdminElevationRequest {
  id: string = randomUUID();
  user!: User;
  codeHash!: string;
  expiresAt!: Date;
  usedAt?: Date;
  createdAt: Date = new Date();

  constructor(user: User, codeHash: string, expiresAt: Date) {
    this.user = user;
    this.codeHash = codeHash;
    this.expiresAt = expiresAt;
  }
}

preserveEntityName(AdminElevationRequest, 'AdminElevationRequest');

export const AdminElevationRequestSchema = new EntitySchema<AdminElevationRequest>({
  class: AdminElevationRequest,
  name: 'AdminElevationRequest',
  tableName: 'admin_elevation_request',
  indexes: [
    { properties: ['user'] },
    { properties: ['expiresAt'] },
  ],
  properties: {
    id: { type: 'uuid', primary: true },
    user: { kind: 'm:1', entity: () => User, deleteRule: 'cascade' },
    codeHash: { type: 'string', length: 128 },
    expiresAt: { type: 'datetime' },
    usedAt: { type: 'datetime', nullable: true },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
