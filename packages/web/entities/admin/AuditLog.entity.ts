import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { SupportCode } from './SupportCode.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

// Re-export AuditAction from shared types to maintain backwards compatibility
export { AuditAction } from '@/shared/types/audit-action';
import { AuditAction } from '@/shared/types/audit-action';

export class AuditLog {
  id: string = randomUUID();
  actor!: User;
  action!: AuditAction;
  targetType!: string;
  targetId?: string;
  targetLabel?: string;
  affectedUser?: User;
  supportCode?: SupportCode;
  metadata?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  requiredReauth: boolean = false;
  createdAt: Date = new Date();

  constructor(
    actor: User,
    action: AuditAction,
    targetType: string,
    targetId?: string,
    metadata?: Record<string, unknown>
  ) {
    this.actor = actor;
    this.action = action;
    this.targetType = targetType;
    this.targetId = targetId;
    this.metadata = metadata;
  }
}

preserveEntityName(AuditLog, 'AuditLog');

export const AuditLogSchema = new EntitySchema<AuditLog>({
  class: AuditLog,
  name: 'AuditLog',
  tableName: 'audit_log',
  indexes: [
    { properties: ['actor'] },
    { properties: ['action'] },
    { properties: ['targetType', 'targetId'] },
    { properties: ['createdAt'] },
    { properties: ['supportCode'] },
  ],
  properties: {
    id: { type: 'uuid', primary: true },
    actor: { kind: 'm:1', entity: () => User },
    action: { enum: true, items: () => AuditAction },
    targetType: { type: 'string', length: 50 },
    targetId: { type: 'string', length: 255, nullable: true },
    targetLabel: { type: 'string', length: 500, nullable: true },
    affectedUser: { kind: 'm:1', entity: () => User, nullable: true },
    supportCode: { kind: 'm:1', entity: () => SupportCode, nullable: true },
    metadata: { type: 'jsonb', nullable: true },
    ipAddress: { type: 'string', length: 45, nullable: true },
    userAgent: { type: 'text', nullable: true },
    requiredReauth: { type: 'boolean', default: false },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
  },
});
