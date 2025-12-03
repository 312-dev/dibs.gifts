import { EntitySchema } from '@mikro-orm/core';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class VerificationToken {
  identifier!: string;
  token!: string;
  expires!: Date;
}

preserveEntityName(VerificationToken, 'VerificationToken');

export const VerificationTokenSchema = new EntitySchema<VerificationToken>({
  class: VerificationToken,
  name: 'VerificationToken',
  tableName: 'verification_token',
  properties: {
    identifier: { type: 'string', primary: true, index: true },
    token: { type: 'string', primary: true },
    expires: { type: 'timestamp', index: true },
  },
});
