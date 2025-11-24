import { Entity, PrimaryKey, Property, ManyToOne, Enum, Index, Unique } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { Group } from './Group.entity';

export enum GroupRole {
  ADMIN = 'ADMIN',
  MEMBER = 'MEMBER',
}

@Entity({ tableName: 'group_membership' })
@Index({ properties: ['user', 'group'] }) // Composite index for common lookup pattern
@Index({ properties: ['group', 'role'] }) // Index for finding admins of a group
@Unique({ properties: ['user', 'group'] }) // Ensure user can only be in a group once
export class GroupMembership {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => User, { index: true }) // Index for finding user's memberships
  user!: User;

  @ManyToOne(() => Group, { index: true }) // Index for finding group's members
  group!: Group;

  @Enum(() => GroupRole)
  role: GroupRole = GroupRole.MEMBER;

  @Property({ type: 'string', nullable: true })
  perGroupDisplayName?: string;

  @Property({ type: 'string', nullable: true })
  perGroupAvatarUrl?: string;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  joinedAt: Date = new Date();

  constructor(user: User, group: Group, role: GroupRole = GroupRole.MEMBER) {
    this.user = user;
    this.group = group;
    this.role = role;
  }
}
