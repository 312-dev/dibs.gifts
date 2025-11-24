import { EntitySchema } from '@mikro-orm/core';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class Session {
  id!: number;
  sessionToken!: string;
  user!: User;
  expires!: Date;
}

preserveEntityName(Session, 'Session');

export const SessionSchema = new EntitySchema<Session>({
  class: Session,
  name: 'Session',
  tableName: 'session',
  properties: {
    id: { type: 'integer', primary: true },
    sessionToken: { type: 'string', unique: true },
    user: { kind: 'm:1', entity: () => User, deleteRule: 'cascade' },
    expires: { type: 'timestamp' },
  },
});
