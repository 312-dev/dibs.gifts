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

@Entity({ tableName: 'event' })
export class Event {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => Group)
  group!: Group;

  @Property({ type: 'string' })
  name!: string;

  @Property({ type: 'string', nullable: true })
  description?: string;

  @Property({ type: 'string', nullable: true })
  icon?: string; // Emoji icon for the event

  @Property({ type: 'date' })
  startDate!: Date;

  @Property({ type: 'date', nullable: true })
  endDate?: Date;

  @Property({ type: 'string', nullable: true })
  bannerUrl?: string;

  @Property({ type: 'string', nullable: true })
  bannerOriginalUrl?: string; // Full uncropped banner for repositioning

  @Property({ type: 'jsonb', nullable: true })
  bannerPosition?: {
    y: number; // Vertical offset percentage (0-100)
  };

  @Enum(() => EventMembershipMode)
  membershipMode: EventMembershipMode = EventMembershipMode.ALL_MEMBERS;

  @Property({ type: 'boolean', default: true })
  isActive: boolean = true;

  @Property({ type: 'boolean', default: false })
  showSpendingRatioBar: boolean = false;

  @Enum({ items: () => ConfettiStyle, default: ConfettiStyle.CONFETTI_MULTI })
  confettiStyle: ConfettiStyle = ConfettiStyle.CONFETTI_MULTI;

  @Property({ type: 'datetime', onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ type: 'datetime', onUpdate: () => new Date() })
  updatedAt: Date = new Date();

  @Property({ nullable: true, type: 'timestamp' })
  deletedAt?: Date;

  constructor(group: Group, name: string, startDate: Date) {
    this.group = group;
    this.name = name;
    this.startDate = startDate;
  }
}
