import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Group } from '../group/Group.entity';
import { User } from '../user/User.entity';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

export enum EventMembershipMode {
  ALL_MEMBERS = 'ALL_MEMBERS',
  SELECTED_USERS = 'SELECTED_USERS',
}

export enum EventListMode {
  ONE_LIST_PER_MEMBER = 'ONE_LIST_PER_MEMBER',
  SINGLE_SHARED_LIST = 'SINGLE_SHARED_LIST',
}

export enum ConfettiStyle {
  NONE = 'none',
  CONFETTI_PINK = 'confetti-pink',
  CONFETTI_BLUE = 'confetti-blue',
  CONFETTI_MULTI = 'confetti-multi',
  SNOWFALL = 'snowfall',
  LEAVES = 'leaves',
}

export interface EventBannerPosition {
  y: number;
}

export class Event {
  id: string = randomUUID();
  group!: Group;
  createdBy?: User;
  name!: string;
  description?: string;
  icon?: string;
  startDate!: Date;
  endDate?: Date;
  bannerUrl?: string;
  bannerOriginalUrl?: string;
  bannerPosition?: EventBannerPosition;
  membershipMode: EventMembershipMode = EventMembershipMode.ALL_MEMBERS;
  listMode: EventListMode = EventListMode.ONE_LIST_PER_MEMBER;
  isActive: boolean = true;
  showSpendingRatioBar: boolean = false;
  confettiStyle: ConfettiStyle = ConfettiStyle.CONFETTI_MULTI;
  reminderSent7Days: boolean = false;
  reminderSent1Day: boolean = false;
  createdAt: Date = new Date();
  updatedAt: Date = new Date();
  deletedAt?: Date;

  constructor(group: Group, name: string, startDate: Date, createdBy?: User) {
    this.group = group;
    this.name = name;
    this.startDate = startDate;
    this.createdBy = createdBy;
  }
}

preserveEntityName(Event, 'Event');

export const EventSchema = new EntitySchema<Event>({
  class: Event,
  name: 'Event',
  tableName: 'event',
  properties: {
    id: { type: 'uuid', primary: true },
    group: { kind: 'm:1', entity: () => Group, index: true },
    createdBy: { kind: 'm:1', entity: () => User, nullable: true },
    name: { type: 'string' },
    description: { type: 'string', nullable: true },
    icon: { type: 'string', nullable: true },
    startDate: { type: 'date', index: true },
    endDate: { type: 'date', nullable: true },
    bannerUrl: { type: 'string', nullable: true },
    bannerOriginalUrl: { type: 'string', nullable: true },
    bannerPosition: { type: 'jsonb', nullable: true },
    membershipMode: {
      enum: true,
      items: () => EventMembershipMode,
      default: EventMembershipMode.ALL_MEMBERS,
    },
    listMode: {
      enum: true,
      items: () => EventListMode,
      default: EventListMode.ONE_LIST_PER_MEMBER,
    },
    isActive: { type: 'boolean', default: true, index: true },
    showSpendingRatioBar: { type: 'boolean', default: false },
    confettiStyle: {
      enum: true,
      items: () => ConfettiStyle,
      default: ConfettiStyle.CONFETTI_MULTI,
    },
    reminderSent7Days: { type: 'boolean', default: false },
    reminderSent1Day: { type: 'boolean', default: false },
    createdAt: { type: 'datetime', onCreate: () => new Date() },
    updatedAt: { type: 'datetime', onUpdate: () => new Date() },
    deletedAt: { type: 'timestamp', nullable: true },
  },
});
