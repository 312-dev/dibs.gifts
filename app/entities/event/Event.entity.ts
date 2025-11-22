import { Entity, PrimaryKey, Property, ManyToOne, Enum } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Group } from '../group/Group.entity';

export enum EventMembershipMode {
  ALL_MEMBERS = 'ALL_MEMBERS',
  SELECTED_USERS = 'SELECTED_USERS',
}

export enum ConfettiStyle {
  NONE = 'none',
  CONFETTI_PINK = 'confetti-pink',
  CONFETTI_BLUE = 'confetti-blue',
  CONFETTI_MULTI = 'confetti-multi',
  SNOWFALL = 'snowfall',
  LEAVES = 'leaves',
}

@Entity()
export class Event {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => Group)
  group!: Group;

  @Property()
  name!: string;

  @Property({ nullable: true })
  description?: string;

  @Property({ nullable: true })
  icon?: string; // Emoji icon for the event

  @Property({ type: 'date' })
  startDate!: Date;

  @Property({ type: 'date', nullable: true })
  endDate?: Date;

  @Property({ nullable: true })
  bannerUrl?: string;

  @Property({ nullable: true })
  bannerOriginalUrl?: string; // Full uncropped banner for repositioning

  @Property({ type: 'jsonb', nullable: true })
  bannerPosition?: {
    y: number; // Vertical offset percentage (0-100)
  };

  @Enum(() => EventMembershipMode)
  membershipMode: EventMembershipMode = EventMembershipMode.ALL_MEMBERS;

  @Property({ default: true })
  isActive: boolean = true;

  @Property({ default: false })
  showSpendingRatioBar: boolean = false;

  @Enum({ items: () => ConfettiStyle, default: ConfettiStyle.CONFETTI_MULTI })
  confettiStyle: ConfettiStyle = ConfettiStyle.CONFETTI_MULTI;

  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date();

  @Property({ nullable: true, type: 'timestamp' })
  deletedAt?: Date;

  constructor(group: Group, name: string, startDate: Date) {
    this.group = group;
    this.name = name;
    this.startDate = startDate;
  }
}
