import { EntitySchema, Collection } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Item } from '../item/Item.entity';
import { User } from '../user/User.entity';
import { Group } from '../group/Group.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class Comment {
  id: string = randomUUID();
  item!: Item;
  user!: User;
  group!: Group;
  content!: string;
  visibleToOwner: boolean = false;
  parentComment?: Comment;
  replyToUser?: User;
  replies = new Collection<Comment>(this);
  createdAt: Date = new Date();
  updatedAt: Date = new Date();

  constructor(
    item: Item,
    user: User,
    group: Group,
    content: string,
    visibleToOwner: boolean = false,
    parentComment?: Comment,
    replyToUser?: User
  ) {
    this.item = item;
    this.user = user;
    this.group = group;
    this.content = content;
    this.visibleToOwner = visibleToOwner;
    this.parentComment = parentComment;
    this.replyToUser = replyToUser;
  }
}

preserveEntityName(Comment, 'Comment');

export const CommentSchema = new EntitySchema<Comment>({
  class: Comment,
  name: 'Comment',
  tableName: 'comment',
  indexes: [
    { properties: ['item', 'group'] },
  ],
  properties: {
    id: { type: 'uuid', primary: true },
    item: { kind: 'm:1', entity: () => Item, deleteRule: 'cascade', index: true },
    user: { kind: 'm:1', entity: () => User, index: true },
    group: { kind: 'm:1', entity: () => Group, index: true },
    content: { type: 'text' },
    visibleToOwner: { type: 'boolean', default: false },
    parentComment: { kind: 'm:1', entity: () => Comment, nullable: true, index: true },
    replyToUser: { kind: 'm:1', entity: () => User, nullable: true },
    replies: { kind: '1:m', entity: () => Comment, mappedBy: 'parentComment' },
    createdAt: { type: 'datetime', onCreate: () => new Date(), index: true },
    updatedAt: { type: 'datetime', onUpdate: () => new Date() },
  },
});
