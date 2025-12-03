import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { GroupInvite } from '../group_invite/GroupInvite.entity';
import { User } from '../user/User.entity';
import { Event } from '../event/Event.entity';
import { Wishlist, WishlistType } from './Wishlist.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export enum PendingWishlistStatus {
  PENDING = 'PENDING',
  ORPHANED = 'ORPHANED',
  CONVERTED = 'CONVERTED',
  DELETED = 'DELETED',
}

export class PendingWishlist {
  id: string = randomUUID();
  invite!: GroupInvite;
  type!: WishlistType;
  name!: string;
  description?: string;
  event?: Event;
  status: PendingWishlistStatus = PendingWishlistStatus.PENDING;
  createdBy!: User;
  createdAt: Date = new Date();
  orphanedAt?: Date;
  convertedAt?: Date;
  convertedToWishlist?: Wishlist;
  deletedAt?: Date;
  deletedBy?: User;

  constructor(invite: GroupInvite, type: WishlistType, name: string, createdBy: User) {
    this.invite = invite;
    this.type = type;
    this.name = name;
    this.createdBy = createdBy;
  }
}

preserveEntityName(PendingWishlist, 'PendingWishlist');

export const PendingWishlistSchema = new EntitySchema<PendingWishlist>({
  class: PendingWishlist,
  name: 'PendingWishlist',
  tableName: 'pending_wishlist',
  properties: {
    id: { type: 'uuid', primary: true },
    invite: {
      kind: 'm:1',
      entity: () => GroupInvite,
      deleteRule: 'cascade',
      index: true,
    },
    type: { enum: true, items: () => WishlistType },
    name: { type: 'string', length: 100 },
    description: { type: 'text', nullable: true },
    event: {
      kind: 'm:1',
      entity: () => Event,
      nullable: true,
      index: true,
    },
    status: {
      enum: true,
      items: () => PendingWishlistStatus,
      default: PendingWishlistStatus.PENDING,
      index: true,
    },
    createdBy: { kind: 'm:1', entity: () => User, index: true },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
    orphanedAt: { type: 'datetime', nullable: true },
    convertedAt: { type: 'datetime', nullable: true },
    convertedToWishlist: {
      kind: 'm:1',
      entity: () => Wishlist,
      nullable: true,
    },
    deletedAt: { type: 'datetime', nullable: true },
    deletedBy: {
      kind: 'm:1',
      entity: () => User,
      nullable: true,
    },
  },
});
