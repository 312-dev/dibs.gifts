import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { Group } from './Group.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

// Re-export from shared types to maintain backwards compatibility
export { GroupRole } from '@/shared/types/group-role';
import { GroupRole } from '@/shared/types/group-role';

export class GroupMembership {
  id: string = randomUUID();
  user!: User;
  group!: Group;
  role: GroupRole = GroupRole.MEMBER;
  perGroupDisplayName?: string;
  perGroupAvatarUrl?: string;
  joinedAt: Date = new Date();

  constructor(user: User, group: Group, role: GroupRole = GroupRole.MEMBER) {
    this.user = user;
    this.group = group;
    this.role = role;
  }
}

preserveEntityName(GroupMembership, 'GroupMembership');

export const GroupMembershipSchema = new EntitySchema<GroupMembership>({
  class: GroupMembership,
  name: 'GroupMembership',
  tableName: 'group_membership',
  indexes: [
    { properties: ['user', 'group'] },
    { properties: ['group', 'role'] },
  ],
  uniques: [{ properties: ['user', 'group'] }],
  properties: {
    id: { type: 'uuid', primary: true },
    user: { kind: 'm:1', entity: () => User, index: true },
    group: { kind: 'm:1', entity: () => Group, index: true },
    role: { enum: true, items: () => GroupRole, default: GroupRole.MEMBER },
    perGroupDisplayName: { type: 'string', nullable: true },
    perGroupAvatarUrl: { type: 'string', nullable: true },
    joinedAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
