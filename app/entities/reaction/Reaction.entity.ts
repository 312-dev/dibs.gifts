import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Item } from '../item/Item.entity';
import { User } from '../user/User.entity';
import { Group } from '../group/Group.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class Reaction {
  id: string = randomUUID();
  item!: Item;
  user!: User;
  group!: Group;
  emoji!: string;
  createdAt: Date = new Date();

  constructor(item: Item, user: User, group: Group, emoji: string) {
    this.item = item;
    this.user = user;
    this.group = group;
    this.emoji = emoji;
  }
}

preserveEntityName(Reaction, 'Reaction');

export const ReactionSchema = new EntitySchema<Reaction>({
  class: Reaction,
  name: 'Reaction',
  tableName: 'reaction',
  properties: {
    id: { type: 'uuid', primary: true },
    item: { kind: 'm:1', entity: () => Item },
    user: { kind: 'm:1', entity: () => User },
    group: { kind: 'm:1', entity: () => Group },
    emoji: { type: 'string' },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
