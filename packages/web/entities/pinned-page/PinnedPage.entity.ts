import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class PinnedPage {
  id: string = randomUUID();
  user!: User;
  path!: string;
  title!: string;
  sortOrder: number = 0;
  createdAt: Date = new Date();

  constructor(user: User, path: string, title: string) {
    this.user = user;
    this.path = path;
    this.title = title;
  }
}

preserveEntityName(PinnedPage, 'PinnedPage');

export const PinnedPageSchema = new EntitySchema<PinnedPage>({
  class: PinnedPage,
  name: 'PinnedPage',
  tableName: 'pinned_page',
  properties: {
    id: { type: 'uuid', primary: true },
    user: { kind: 'm:1', entity: () => User },
    path: { type: 'string' },
    title: { type: 'string' },
    sortOrder: { type: 'integer', default: 0 },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
  indexes: [
    // Ensure unique pins per user+path
    { properties: ['user', 'path'], options: { unique: true } },
  ],
});
