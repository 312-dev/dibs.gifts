import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export class ArticleFeedback {
  id: string = randomUUID();
  articleSlug!: string;
  helpful!: boolean;
  feedback?: string;
  user?: User;
  sessionId?: string;
  createdAt: Date = new Date();

  constructor(articleSlug: string, helpful: boolean) {
    this.articleSlug = articleSlug;
    this.helpful = helpful;
  }
}

preserveEntityName(ArticleFeedback, 'ArticleFeedback');

export const ArticleFeedbackSchema = new EntitySchema<ArticleFeedback>({
  class: ArticleFeedback,
  name: 'ArticleFeedback',
  tableName: 'article_feedback',
  properties: {
    id: { type: 'uuid', primary: true },
    articleSlug: { type: 'string' },
    helpful: { type: 'boolean' },
    feedback: { type: 'text', nullable: true },
    user: { kind: 'm:1', entity: () => User, nullable: true },
    sessionId: { type: 'string', nullable: true },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
  indexes: [
    { properties: ['articleSlug'] },
    { properties: ['createdAt'] },
  ],
});
