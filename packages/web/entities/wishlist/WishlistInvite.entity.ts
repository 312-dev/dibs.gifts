import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Wishlist } from './Wishlist.entity';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export enum WishlistInviteStatus {
  PENDING = 'PENDING',
  ACCEPTED = 'ACCEPTED',
  DECLINED = 'DECLINED',
  EXPIRED = 'EXPIRED',
}

export class WishlistInvite {
  id: string = randomUUID();
  wishlist!: Wishlist;
  invitedEmail!: string;
  invitedUser?: User;
  invitedBy!: User;
  token!: string;
  status: WishlistInviteStatus = WishlistInviteStatus.PENDING;
  expiresAt!: Date;
  createdAt: Date = new Date();
  respondedAt?: Date;

  constructor(
    wishlist: Wishlist,
    invitedEmail: string,
    invitedBy: User,
    token: string,
    expiresAt: Date
  ) {
    this.wishlist = wishlist;
    this.invitedEmail = invitedEmail;
    this.invitedBy = invitedBy;
    this.token = token;
    this.expiresAt = expiresAt;
  }
}

preserveEntityName(WishlistInvite, 'WishlistInvite');

export const WishlistInviteSchema = new EntitySchema<WishlistInvite>({
  class: WishlistInvite,
  name: 'WishlistInvite',
  tableName: 'wishlist_invite',
  indexes: [
    { properties: ['token'], options: { unique: true } },
    { properties: ['invitedEmail', 'status'] },
    { properties: ['wishlist', 'status'] },
  ],
  properties: {
    id: { type: 'uuid', primary: true },
    wishlist: { kind: 'm:1', entity: () => Wishlist, deleteRule: 'cascade', index: true },
    invitedEmail: { type: 'string' },
    invitedUser: { kind: 'm:1', entity: () => User, nullable: true, index: true },
    invitedBy: { kind: 'm:1', entity: () => User },
    token: { type: 'string', length: 64 },
    status: {
      enum: true,
      items: () => WishlistInviteStatus,
      default: WishlistInviteStatus.PENDING,
    },
    expiresAt: { type: 'datetime' },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
    respondedAt: { type: 'datetime', nullable: true },
  },
});
