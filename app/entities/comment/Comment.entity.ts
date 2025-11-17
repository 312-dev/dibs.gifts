import { Entity, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Item } from '../item/Item.entity';
import { User } from '../user/User.entity';
import { Group } from '../group/Group.entity';

@Entity()
export class Comment {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => Item)
  item!: Item;

  @ManyToOne(() => User)
  user!: User;

  @ManyToOne(() => Group)
  group!: Group;

  @Property({ type: 'text' })
  content!: string;

  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date();

  constructor(item: Item, user: User, group: Group, content: string) {
    this.item = item;
    this.user = user;
    this.group = group;
    this.content = content;
  }
}
