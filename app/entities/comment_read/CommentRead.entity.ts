import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Item } from '../item/Item.entity';
import { User } from '../user/User.entity';
import { Group } from '../group/Group.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class CommentRead {
  id: string = randomUUID();
  item!: Item;
  user!: User;
  group!: Group;
  lastReadAt: Date = new Date();

  constructor(item: Item, user: User, group: Group) {
    this.item = item;
    this.user = user;
    this.group = group;
    this.lastReadAt = new Date();
  }
}

preserveEntityName(CommentRead, 'CommentRead');

export const CommentReadSchema = new EntitySchema<CommentRead>({
  class: CommentRead,
  name: 'CommentRead',
  tableName: 'comment_read',
  uniques: [{ properties: ['item', 'user', 'group'] }],
  indexes: [{ properties: ['item', 'user'] }],
  properties: {
    id: { type: 'uuid', primary: true },
    item: { kind: 'm:1', entity: () => Item, deleteRule: 'cascade', index: true },
    user: { kind: 'm:1', entity: () => User, index: true },
    group: { kind: 'm:1', entity: () => Group, index: true },
    lastReadAt: { type: 'datetime' },
  },
});
