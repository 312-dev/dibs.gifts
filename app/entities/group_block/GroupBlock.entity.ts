import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Group } from '../group/Group.entity';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class GroupBlock {
  id: string = randomUUID();
  group!: Group;
  blockedUser!: User;
  blockedBy!: User;
  createdAt: Date = new Date();

  constructor(group: Group, blockedUser: User, blockedBy: User) {
    this.group = group;
    this.blockedUser = blockedUser;
    this.blockedBy = blockedBy;
  }
}

preserveEntityName(GroupBlock, 'GroupBlock');

export const GroupBlockSchema = new EntitySchema<GroupBlock>({
  class: GroupBlock,
  name: 'GroupBlock',
  tableName: 'group_block',
  properties: {
    id: { type: 'uuid', primary: true },
    group: { kind: 'm:1', entity: () => Group, deleteRule: 'cascade' },
    blockedUser: { kind: 'm:1', entity: () => User, deleteRule: 'cascade' },
    blockedBy: { kind: 'm:1', entity: () => User },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
