import { Entity, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';

@Entity({ tableName: 'password_reset_request' })
export class PasswordResetRequest {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  // @ts-expect-error - MikroORM onDelete option
  @ManyToOne(() => User, { onDelete: 'cascade' })
  user!: User;

  @Property({ type: 'string' })
  token!: string;

  @Property({ type: 'datetime' })
  expiresAt!: Date;

  @Property({ type: 'boolean', default: false })
  isUsed: boolean = false;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  createdAt: Date = new Date();

  constructor(user: User, token: string, expiresAt: Date) {
    this.user = user;
    this.token = token;
    this.expiresAt = expiresAt;
  }
}
