import { Entity, PrimaryKey, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';
import { Event } from '../event/Event.entity';

export enum WishlistType {
  BIRTHDAY = 'BIRTHDAY',
  CUSTOM = 'CUSTOM',
  EVENT = 'EVENT',
}

export enum WishlistStatus {
  ACTIVE = 'ACTIVE',
  ARCHIVED = 'ARCHIVED',
}

export enum WishlistVisibility {
  PRIVATE = 'PRIVATE',
  PUBLIC = 'PUBLIC',
  SPECIFIC_GROUPS = 'SPECIFIC_GROUPS',
  ALL_MY_GROUPS = 'ALL_MY_GROUPS',
}

@Entity()
export class Wishlist {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => User)
  owner!: User;

  @ManyToOne(() => Event, { nullable: true })
  event?: Event;

  @Enum(() => WishlistType)
  type!: WishlistType;

  @Property()
  name!: string;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @Enum(() => WishlistVisibility)
  visibility: WishlistVisibility = WishlistVisibility.PRIVATE;

  @Property({ type: 'array', nullable: true })
  sharedWithGroupIds?: string[];

  @Enum(() => WishlistStatus)
  status: WishlistStatus = WishlistStatus.ACTIVE;

  @Property({ type: 'jsonb' })
  settings: {
    allowOfflistIdeas?: boolean;
    allowGroupDibs?: boolean;
    showShippingAddress?: boolean; // Only applies to personal (non-group) lists
  } = {
    allowOfflistIdeas: true,
    allowGroupDibs: false,
    showShippingAddress: false,
  };

  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date();

  @Property({ nullable: true, type: 'timestamp' })
  archivedAt?: Date;

  constructor(owner: User, type: WishlistType, name: string) {
    this.owner = owner;
    this.type = type;
    this.name = name;
  }
}
