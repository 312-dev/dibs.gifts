import { Entity, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';

@Entity({ tableName: 'email_change_request' })
export class EmailChangeRequest {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  // @ts-expect-error - MikroORM onDelete option
  @ManyToOne(() => User, { onDelete: 'cascade' })
  user!: User;

  @Property({ type: 'string' })
  newEmail!: string;

  @Property({ type: 'string' })
  token!: string;

  @Property({ type: 'datetime' })
  expiresAt!: Date;

  @Property({ type: 'boolean', default: false })
  isUsed: boolean = false;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  createdAt: Date = new Date();

  constructor(user: User, newEmail: string, token: string, expiresAt: Date) {
    this.user = user;
    this.newEmail = newEmail;
    this.token = token;
    this.expiresAt = expiresAt;
  }
}
