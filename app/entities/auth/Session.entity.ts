import { Entity, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { User } from '../user/User.entity';

@Entity({ tableName: 'session' })
export class Session {
  @PrimaryKey({ type: 'integer' })
  id!: number;

  @Property({ type: 'string', unique: true })
  sessionToken!: string;

  // @ts-expect-error - MikroORM onDelete option
  @ManyToOne(() => User, { onDelete: 'cascade' })
  user!: User;

  @Property({ type: 'timestamp' })
  expires!: Date;
}
