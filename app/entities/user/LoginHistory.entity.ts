import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from './User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export enum LoginMethod {
  MAGIC_LINK = 'MAGIC_LINK',
  PASSWORD = 'PASSWORD',
  OAUTH_GOOGLE = 'OAUTH_GOOGLE',
}

export class LoginHistory {
  id: string = randomUUID();
  user!: User;
  ipAddress!: string;
  userAgent!: string;
  deviceType?: string;
  browser?: string;
  os?: string;
  country?: string;
  city?: string;
  loginMethod!: LoginMethod;
  success: boolean = true;
  failureReason?: string;
  sessionId?: string;
  createdAt: Date = new Date();

  constructor(
    user: User,
    ipAddress: string,
    userAgent: string,
    loginMethod: LoginMethod
  ) {
    this.user = user;
    this.ipAddress = ipAddress;
    this.userAgent = userAgent;
    this.loginMethod = loginMethod;
  }
}

preserveEntityName(LoginHistory, 'LoginHistory');

export const LoginHistorySchema = new EntitySchema<LoginHistory>({
  class: LoginHistory,
  name: 'LoginHistory',
  tableName: 'login_history',
  indexes: [
    { properties: ['user'] },
    { properties: ['createdAt'] },
    { properties: ['ipAddress'] },
    { properties: ['success'] },
    { properties: ['user', 'createdAt'] },
  ],
  properties: {
    id: { type: 'uuid', primary: true },
    user: { kind: 'm:1', entity: () => User, deleteRule: 'cascade' },
    ipAddress: { type: 'string', length: 45 },
    userAgent: { type: 'text' },
    deviceType: { type: 'string', length: 20, nullable: true },
    browser: { type: 'string', length: 50, nullable: true },
    os: { type: 'string', length: 50, nullable: true },
    country: { type: 'string', length: 100, nullable: true },
    city: { type: 'string', length: 100, nullable: true },
    loginMethod: { enum: true, items: () => LoginMethod },
    success: { type: 'boolean', default: true },
    failureReason: { type: 'string', length: 255, nullable: true },
    sessionId: { type: 'string', length: 255, nullable: true },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
