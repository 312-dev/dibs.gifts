import { Entity, PrimaryKey, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Group } from '../group/Group.entity';
import { User } from '../user/User.entity';

export enum InviteType {
  CODE = 'CODE',
  LINK = 'LINK',
  EMAIL = 'EMAIL',
}

@Entity({ tableName: 'group_invite' })
export class GroupInvite {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  // @ts-expect-error - MikroORM onDelete option
  @ManyToOne(() => Group, { onDelete: 'cascade' })
  group!: Group;

  @Property({ type: 'string' })
  token!: string; // For CODE: plaintext code, For LINK: plaintext token

  @Enum(() => InviteType)
  type!: InviteType; // CODE | LINK | EMAIL

  @ManyToOne(() => User)
  createdBy!: User;

  @Property({ type: 'string', nullable: true })
  emailInvitedUser?: string; // For email invites only

  @Property({ type: 'integer', default: 0 })
  usedCount: number = 0;

  @Property({ type: 'integer', nullable: true })
  maxUses?: number; // null = unlimited

  @Property({ type: 'datetime' })
  expiresAt!: Date; // 30 days from creation

  @Property({ type: 'boolean', default: true })
  isActive: boolean = true;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ type: 'datetime', nullable: true })
  lastUsedAt?: Date;

  constructor(group: Group, token: string, type: InviteType, createdBy: User, expiresAt: Date) {
    this.group = group;
    this.token = token;
    this.type = type;
    this.createdBy = createdBy;
    this.expiresAt = expiresAt;
  }
}
