import { Entity, PrimaryKey, Property, ManyToOne } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { Group } from '../group/Group.entity';

@Entity()
export class Event {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @ManyToOne(() => Group)
  group!: Group;

  @Property()
  name!: string;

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

  @Property({ default: true })
  isActive: boolean = true;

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
