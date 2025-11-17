import {
  Entity,
  PrimaryKey,
  Property,
  Unique,
} from '@mikro-orm/core';
import { randomUUID } from 'crypto';

@Entity()
export class User {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @Property()
  @Unique()
  email!: string;

  @Property()
  displayName!: string;

  @Property({ type: 'date' })
  birthDate!: Date;

  @Property({ type: 'jsonb' })
  shippingAddress!: {
    encrypted: string; // Encrypted JSON string
  };

  @Property({ nullable: true })
  profileColor?: string;

  @Property({ nullable: true })
  customAvatarUrl?: string;

  @Property({ nullable: true })
  originalAvatarUrl?: string; // Uncropped original for re-cropping

  @Property({ nullable: true })
  generatedAvatarUrl?: string;

  @Property({ default: 'thumbs' })
  avatarStyle: 'thumbs' | 'avataaars' | 'bottts' | 'lorelei' = 'thumbs';

  @Property({ nullable: true })
  avatarSeed?: string; // Random seed for avatar generation

  @Property({ nullable: true })
  bannerImageUrl?: string;

  @Property({ nullable: true })
  bannerImageOriginalUrl?: string; // Full uncropped banner for repositioning

  @Property({ type: 'jsonb', nullable: true })
  bannerPosition?: {
    y: number; // Vertical offset percentage (0-100)
  };

  @Property({ default: 'system' })
  themePreference: 'light' | 'dark' | 'system' = 'system';

  @Property({ type: 'text', nullable: true })
  giftPreferences?: string;

  @Property({ default: false })
  isProfilePublic: boolean = false;

  @Property({ default: true })
  allowOfflistIdeas: boolean = true;

  @Property({ default: false })
  hasCompletedOnboarding: boolean = false;

  @Property({ type: 'jsonb', nullable: true })
  notificationPreferences?: {
    email: string[];
    push: string[];
  };

  @Property({ type: 'jsonb', nullable: true })
  spendLimits?: {
    [userId: string]: {
      limit: number;
      enabled: boolean;
      createdAt: string;
    };
  };

  @Property({ onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ onUpdate: () => new Date() })
  updatedAt: Date = new Date();

  @Property({ nullable: true, type: 'timestamp' })
  emailVerified?: Date;

  constructor(email: string, displayName: string, birthDate: Date) {
    this.email = email;
    this.displayName = displayName;
    this.birthDate = birthDate;
  }
}
