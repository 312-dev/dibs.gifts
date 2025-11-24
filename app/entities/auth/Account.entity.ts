import { Entity, PrimaryKey, Property, ManyToOne, Unique } from '@mikro-orm/core';
import { User } from '../user/User.entity';

@Entity({ tableName: 'account' })
@Unique({ properties: ['provider', 'providerAccountId'] })
export class Account {
  @PrimaryKey({ type: 'integer' })
  id!: number;

  // @ts-expect-error - MikroORM onDelete option
  @ManyToOne(() => User, { onDelete: 'cascade' })
  user!: User;

  @Property({ type: 'string' })
  type!: string;

  @Property({ type: 'string' })
  provider!: string;

  @Property({ type: 'string' })
  providerAccountId!: string;

  @Property({ type: 'text', nullable: true })
  refreshToken?: string;

  @Property({ type: 'text', nullable: true })
  accessToken?: string;

  @Property({ type: 'bigint', nullable: true })
  expiresAt?: number;

  @Property({ type: 'text', nullable: true })
  tokenType?: string;

  @Property({ type: 'text', nullable: true })
  scope?: string;

  @Property({ type: 'text', nullable: true })
  idToken?: string;

  @Property({ type: 'text', nullable: true })
  sessionState?: string;
}
