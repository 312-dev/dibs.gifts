import { Entity, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { User } from '../user/User.entity';

@Entity({ tableName: 'group' })
export class Group {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @Property({ type: 'string' })
  name!: string;

  @Property({ type: 'text', nullable: true })
  description?: string;

  @Property({ type: 'string', nullable: true })
  avatarUrl?: string;

  @Property({ type: 'string', nullable: true })
  bannerUrl?: string;

  @Property({ type: 'string', nullable: true })
  bannerOriginalUrl?: string; // Full uncropped banner for repositioning

  @Property({ type: 'jsonb', nullable: true })
  bannerPosition?: {
    y: number; // Vertical offset percentage (0-100)
    x?: number; // Horizontal offset percentage (0-100)
    zoom?: number; // Zoom level (1-3)
    cropArea?: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  };

  @Property({ type: 'integer', nullable: true })
  bannerHeightPercent?: number; // Height percentage (100 = default, 130 = 30% taller)

  @Property({ type: 'jsonb', nullable: true })
  shippingAddress?: {
    encrypted: string;
  };

  @Property({ type: 'jsonb' })
  settings: {
    enableBirthdays?: boolean;
    dibsLockoutDays?: number;
    groupDibsEnabled?: boolean;
    groupDibsMinPrice?: number;
    spendLimitsEnabled?: boolean;
    defaultSpendLimit?: number;
    perMemberLimits?: {
      [userId: string]: number;
    };
    maxMembers?: number; // Default 50
    inviteCodesEnabled?: boolean; // Default true
    allowMemberInvites?: boolean; // Default false - only admins can invite members by default
    enableSpendingRatioBar?: boolean; // Default false - shows spending visualization on event pages
  } = {};

  @ManyToOne(() => User)
  superAdmin!: User;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ type: 'datetime', onUpdate: () => new Date() })
  updatedAt: Date = new Date();

  constructor(name: string, superAdmin: User) {
    this.name = name;
    this.superAdmin = superAdmin;
  }
}
