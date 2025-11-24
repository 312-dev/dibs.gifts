import { Entity, PrimaryKey, Property, ManyToOne, Unique } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Item } from '../item/Item.entity';
import { User } from '../user/User.entity';
import { Group } from '../group/Group.entity';

/**
 * Tracks when a user last read comments on an item within a group.
 * Used to determine unread badge counts.
 */
@Entity({ tableName: 'comment_read' })
@Unique({ properties: ['item', 'user', 'group'] })
export class CommentRead {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => Item)
  item!: Item;

  @ManyToOne(() => User)
  user!: User;

  @ManyToOne(() => Group)
  group!: Group;

  @Property({ type: 'datetime' })
  lastReadAt: Date = new Date();

  constructor(item: Item, user: User, group: Group) {
    this.item = item;
    this.user = user;
    this.group = group;
    this.lastReadAt = new Date();
  }
}
