import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class EmailChangeRequest {
  id: string = randomUUID();
  user!: User;
  newEmail!: string;
  token!: string;
  expiresAt!: Date;
  isUsed: boolean = false;
  createdAt: Date = new Date();

  constructor(user: User, newEmail: string, token: string, expiresAt: Date) {
    this.user = user;
    this.newEmail = newEmail;
    this.token = token;
    this.expiresAt = expiresAt;
  }
}

preserveEntityName(EmailChangeRequest, 'EmailChangeRequest');

export const EmailChangeRequestSchema = new EntitySchema<EmailChangeRequest>({
  class: EmailChangeRequest,
  name: 'EmailChangeRequest',
  tableName: 'email_change_request',
  properties: {
    id: { type: 'uuid', primary: true },
    user: { kind: 'm:1', entity: () => User, deleteRule: 'cascade', index: true },
    newEmail: { type: 'string' },
    token: { type: 'string', unique: true },
    expiresAt: { type: 'datetime' },
    isUsed: { type: 'boolean', default: false, index: true },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
