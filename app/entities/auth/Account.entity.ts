import { EntitySchema } from '@mikro-orm/core';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class Account {
  id!: number;
  user!: User;
  type!: string;
  provider!: string;
  providerAccountId!: string;
  refreshToken?: string;
  accessToken?: string;
  expiresAt?: number;
  tokenType?: string;
  scope?: string;
  idToken?: string;
  sessionState?: string;
}

preserveEntityName(Account, 'Account');

export const AccountSchema = new EntitySchema<Account>({
  class: Account,
  name: 'Account',
  tableName: 'account',
  uniques: [{ properties: ['provider', 'providerAccountId'] }],
  properties: {
    id: { type: 'integer', primary: true },
    user: { kind: 'm:1', entity: () => User, deleteRule: 'cascade', index: true },
    type: { type: 'string' },
    provider: { type: 'string' },
    providerAccountId: { type: 'string' },
    refreshToken: { type: 'text', nullable: true },
    accessToken: { type: 'text', nullable: true },
    expiresAt: { type: 'bigint', nullable: true },
    tokenType: { type: 'text', nullable: true },
    scope: { type: 'text', nullable: true },
    idToken: { type: 'text', nullable: true },
    sessionState: { type: 'text', nullable: true },
  },
});
