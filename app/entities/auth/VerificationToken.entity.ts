import { Entity, Property, PrimaryKeyProp } from '@mikro-orm/core';

@Entity()
export class VerificationToken {
  @Property({ primary: true })
  identifier!: string;

  @Property({ primary: true })
  token!: string;

  @Property({ type: 'timestamp' })
  expires!: Date;

  [PrimaryKeyProp]?: ['identifier', 'token'];
}
