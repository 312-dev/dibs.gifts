import { Entity, Property, PrimaryKeyProp } from '@mikro-orm/core';

@Entity({ tableName: 'verification_token' })
export class VerificationToken {
  @Property({ type: 'string', primary: true })
  identifier!: string;

  @Property({ type: 'string', primary: true })
  token!: string;

  @Property({ type: 'timestamp' })
  expires!: Date;

  [PrimaryKeyProp]?: ['identifier', 'token'];
}
