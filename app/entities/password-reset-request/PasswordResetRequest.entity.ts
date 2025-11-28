import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class PasswordResetRequest {
  id: string = randomUUID();
  user!: User;
  token!: string;
  expiresAt!: Date;
  isUsed: boolean = false;
  createdAt: Date = new Date();

  constructor(user: User, token: string, expiresAt: Date) {
    this.user = user;
    this.token = token;
    this.expiresAt = expiresAt;
  }
}

preserveEntityName(PasswordResetRequest, 'PasswordResetRequest');

export const PasswordResetRequestSchema = new EntitySchema<PasswordResetRequest>({
  class: PasswordResetRequest,
  name: 'PasswordResetRequest',
  tableName: 'password_reset_request',
  properties: {
    id: { type: 'uuid', primary: true },
    user: { kind: 'm:1', entity: () => User, deleteRule: 'cascade', index: true },
    token: { type: 'string', unique: true },
    expiresAt: { type: 'datetime' },
    isUsed: { type: 'boolean', default: false, index: true },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
