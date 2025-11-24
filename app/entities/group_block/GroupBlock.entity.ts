import { Entity, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Group } from '../group/Group.entity';
import { User } from '../user/User.entity';

@Entity({ tableName: 'group_block' })
export class GroupBlock {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  // @ts-expect-error - MikroORM onDelete option
  @ManyToOne(() => Group, { onDelete: 'cascade' })
  group!: Group;

  // @ts-expect-error - MikroORM onDelete option
  @ManyToOne(() => User, { onDelete: 'cascade' })
  blockedUser!: User;

  @ManyToOne(() => User)
  blockedBy!: User;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  createdAt: Date = new Date();

  constructor(group: Group, blockedUser: User, blockedBy: User) {
    this.group = group;
    this.blockedUser = blockedUser;
    this.blockedBy = blockedBy;
  }
}
