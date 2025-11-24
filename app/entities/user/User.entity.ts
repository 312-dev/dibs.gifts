import {
  Entity,
  PrimaryKey,
  Property,
  Unique,
} from '@mikro-orm/core';
import { randomUUID } from 'crypto';

@Entity({ tableName: 'user' })
export class User {
  @PrimaryKey({ type: 'uuid' })
  id: string = randomUUID();

  @Property({ type: 'string' })
  @Unique()
  email!: string;

  @Property({ type: 'string' })
  displayName!: string;

  @Property({ type: 'date' })
  birthDate!: Date;

  @Property({ type: 'jsonb' })
  shippingAddress!: {
    encrypted: string; // Encrypted JSON string
  };

  @Property({ type: 'string', nullable: true })
  customAvatarUrl?: string;

  @Property({ type: 'string', nullable: true })
  originalAvatarUrl?: string; // Uncropped original for re-cropping

  @Property({ type: 'string', nullable: true })
  generatedAvatarUrl?: string;

  @Property({ type: 'string', default: 'thumbs' })
  avatarStyle: 'thumbs' | 'avataaars' | 'bottts' | 'lorelei' = 'thumbs';

  @Property({ type: 'string', nullable: true })
  avatarSeed?: string; // Random seed for avatar generation

  @Property({ type: 'string', default: 'system' })
  themePreference: 'light' | 'dark' | 'system' = 'system';

  @Property({ type: 'text', nullable: true })
  giftPreferences?: string;

  @Property({ type: 'boolean', default: true })
  allowOfflistIdeas: boolean = true;

  @Property({ type: 'boolean', default: false })
  hasCompletedOnboarding: boolean = false;

  @Property({ type: 'boolean', default: false })
  showAge: boolean = false;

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

  @Property({ type: 'jsonb', nullable: true })
  homePagePreference?: {
    type: 'dashboard' | 'wishlists' | 'groups' | 'group';
    groupId?: string; // Only used when type is 'group'
  };

  @Property({ type: 'jsonb', nullable: true })
  paymentMethods?: {
    venmo?: string;
    paypal?: string;
    zelle?: string;
    cashapp?: string;
  };

  @Property({ type: 'jsonb', nullable: true })
  emailPreferences?: {
    groupDibJoined?: boolean;
    groupDibLeft?: boolean;
    groupDibPurchased?: boolean;
    groupDibDeadline?: boolean;
    contributionChanged?: boolean;
    priceChanged?: boolean;
  };

  @Property({ type: 'datetime', onCreate: () => new Date() })
  createdAt: Date = new Date();

  @Property({ type: 'datetime', onUpdate: () => new Date() })
  updatedAt: Date = new Date();

  @Property({ nullable: true, type: 'timestamp' })
  emailVerified?: Date;

  // Optional password authentication - users can set a password or use magic link
  @Property({ nullable: true, type: 'text' })
  passwordHash?: string;

  // Session version - incremented on password change to invalidate old sessions
  // When JWT's sessionVersion doesn't match, the session is rejected
  @Property({ type: 'integer', default: 0 })
  sessionVersion: number = 0;

  // Bookmarklet token for unauthenticated item addition
  @Property({ type: 'string', nullable: true })
  bookmarkletToken?: string;

  // Timestamp when bookmarklet token was created/regenerated (expires after 90 days)
  @Property({ nullable: true, type: 'timestamp' })
  bookmarkletTokenCreatedAt?: Date;

  // GDPR Consent timestamps
  @Property({ nullable: true, type: 'timestamp' })
  privacyConsentTimestamp?: Date;

  @Property({ nullable: true, type: 'timestamp' })
  emailConsentTimestamp?: Date;

  // GDPR Account deletion - soft delete with recovery period
  @Property({ nullable: true, type: 'timestamp' })
  deletedAt?: Date;

  @Property({ nullable: true, type: 'timestamp' })
  deletionScheduledFor?: Date; // When permanent deletion will occur (7 days after deletedAt)

  constructor(email: string, displayName: string, birthDate: Date) {
    this.email = email;
    this.displayName = displayName;
    this.birthDate = birthDate;
  }
}
