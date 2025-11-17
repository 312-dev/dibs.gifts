import { Entity, PrimaryKey, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Group } from '../group/Group.entity';
import { User } from '../user/User.entity';

export enum InviteType {
  CODE = 'CODE',
  LINK = 'LINK',
  EMAIL = 'EMAIL',
}

@Entity()
export class GroupInvite {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  // @ts-expect-error - MikroORM onDelete option
  @ManyToOne(() => Group, { onDelete: 'cascade' })
  group!: Group;

  @Property()
  token!: string; // For CODE: plaintext code, For LINK: plaintext token

  @Enum(() => InviteType)
  type!: InviteType; // CODE | LINK | EMAIL

  @ManyToOne(() => User)
  createdBy!: User;

  @Property({ nullable: true })
  emailInvitedUser?: string; // For email invites only

  @Property({ default: 0 })
  usedCount: number = 0;

  @Property({ nullable: true })
  maxUses?: number; // null = unlimited

  @Property()
  expiresAt!: Date; // 30 days from creation

  @Property({ default: true })
  isActive: boolean = true;

  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ nullable: true })
  lastUsedAt?: Date;

  constructor(group: Group, token: string, type: InviteType, createdBy: User, expiresAt: Date) {
    this.group = group;
    this.token = token;
    this.type = type;
    this.createdBy = createdBy;
    this.expiresAt = expiresAt;
  }
}
