import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

/**
 * Tracks rate limit state for various actions.
 * Uses sliding window algorithm with database persistence.
 */
export class RateLimit {
  id: string = randomUUID();

  /** Identifier for the rate limit (e.g., IP address, user ID) */
  key!: string;

  /** The action being rate limited (e.g., 'password_reset', 'bookmarklet_validation') */
  action!: string;

  /** Number of requests in the current window */
  count: number = 1;

  /** Start of the current rate limit window */
  windowStart: Date = new Date();

  /** When this rate limit record expires (for cleanup) */
  expiresAt!: Date;

  constructor(key: string, action: string, expiresAt: Date) {
    this.key = key;
    this.action = action;
    this.expiresAt = expiresAt;
  }
}

preserveEntityName(RateLimit, 'RateLimit');

export const RateLimitSchema = new EntitySchema<RateLimit>({
  class: RateLimit,
  name: 'RateLimit',
  tableName: 'rate_limit',
  indexes: [
    { properties: ['key', 'action'], name: 'rate_limit_key_action_idx' },
    { properties: ['expiresAt'], name: 'rate_limit_expires_at_idx' },
  ],
  uniques: [
    { properties: ['key', 'action'], name: 'rate_limit_key_action_unique' },
  ],
  properties: {
    id: { type: 'uuid', primary: true },
    key: { type: 'string', length: 255 },
    action: { type: 'string', length: 50 },
    count: { type: 'integer', default: 1 },
    windowStart: { type: 'datetime', onCreate: () => new Date() },
    expiresAt: { type: 'datetime' },
  },
});
