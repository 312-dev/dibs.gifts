import { Entity, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';

@Entity()
export class EmailChangeRequest {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  // @ts-expect-error - MikroORM onDelete option
  @ManyToOne(() => User, { onDelete: 'cascade' })
  user!: User;

  @Property()
  newEmail!: string;

  @Property()
  token!: string;

  @Property()
  expiresAt!: Date;

  @Property({ default: false })
  isUsed: boolean = false;

  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  constructor(user: User, newEmail: string, token: string, expiresAt: Date) {
    this.user = user;
    this.newEmail = newEmail;
    this.token = token;
    this.expiresAt = expiresAt;
  }
}
