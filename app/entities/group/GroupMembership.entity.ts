import { Entity, PrimaryKey, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { Group } from './Group.entity';

export enum GroupRole {
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
}

@Entity()
export class GroupMembership {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => User)
  user!: User;

  @ManyToOne(() => Group)
  group!: Group;

  @Enum(() => GroupRole)
  role: GroupRole = GroupRole.MEMBER;

  @Property({ nullable: true })
  perGroupDisplayName?: string;

  @Property({ nullable: true })
  perGroupAvatarUrl?: string;

  @Property({ onCreate: () => new Date() })
  joinedAt: Date = new Date();

  constructor(user: User, group: Group, role: GroupRole = GroupRole.MEMBER) {
    this.user = user;
    this.group = group;
    this.role = role;
  }
}
