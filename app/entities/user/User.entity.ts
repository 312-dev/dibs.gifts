import { EntitySchema } from '@mikro-orm/core';
import { randomUUID } from 'crypto';
import { preserveEntityName } from '../_helpers/preserve-entity-name';

// Re-export SystemRole from shared types to maintain backwards compatibility
export { SystemRole } from '@/shared/types/system-role';
import { SystemRole } from '@/shared/types/system-role';

// Type definitions for JSON fields
export interface ShippingAddress {
  encrypted: string;
}

export interface NotificationPreferences {
  email: string[];
  push: string[];
}

export interface SpendLimits {
  [userId: string]: {
    limit: number;
    enabled: boolean;
    createdAt: string;
  };
}

export interface HomePagePreference {
  type: 'dashboard' | 'wishlists' | 'groups' | 'group';
  groupId?: string;
}

export interface PaymentMethods {
  venmo?: string;
  paypal?: string;
  zelle?: string;
  cashapp?: string;
}

export interface EmailPreferences {
  groupDibJoined?: boolean;
  groupDibLeft?: boolean;
  groupDibPurchased?: boolean;
  groupDibDeadline?: boolean;
  contributionChanged?: boolean;
  priceChanged?: boolean;
}

export type AvatarStyle = 'thumbs' | 'avataaars' | 'bottts' | 'lorelei';
export type ThemePreference = 'light' | 'dark' | 'system';

export class User {
  id: string = randomUUID();
  email!: string;
  displayName!: string;
  birthDate!: Date;
  shippingAddress!: ShippingAddress;
  customAvatarUrl?: string;
  originalAvatarUrl?: string;
  generatedAvatarUrl?: string;
  avatarStyle: AvatarStyle = 'thumbs';
  avatarSeed?: string;
  themePreference: ThemePreference = 'system';
  giftPreferences?: string;
  allowOfflistIdeas: boolean = true;
  hasCompletedOnboarding: boolean = false;
  showAge: boolean = false;
  notificationPreferences?: NotificationPreferences;
  spendLimits?: SpendLimits;
  homePagePreference?: HomePagePreference;
  paymentMethods?: PaymentMethods;
  paymentMethodsEncrypted: boolean = false;
  emailPreferences?: EmailPreferences;
  createdAt: Date = new Date();
  updatedAt: Date = new Date();
  emailVerified?: Date;
  passwordHash?: string;
  sessionVersion: number = 0;
  bookmarkletToken?: string;
  bookmarkletTokenCreatedAt?: Date;
  privacyConsentTimestamp?: Date;
  emailConsentTimestamp?: Date;
  deletedAt?: Date;
  deletionScheduledFor?: Date;

  // Admin system fields
  systemRole: SystemRole = SystemRole.USER;
  systemRoleAssignedAt?: Date;
  systemRoleAssignedBy?: string;
  suspendedAt?: Date;
  suspendedReason?: string;
  suspendedBy?: string;

  // Placeholder user fields
  isPlaceholder: boolean = false;
  placeholderCreatedAt?: Date;

  constructor(email: string, displayName: string, birthDate: Date) {
    this.email = email;
    this.displayName = displayName;
    this.birthDate = birthDate;
  }
}

preserveEntityName(User, 'User');

export const UserSchema = new EntitySchema<User>({
  class: User,
  name: 'User',
  tableName: 'user',
  properties: {
    id: { type: 'uuid', primary: true },
    email: { type: 'string', unique: true },
    displayName: { type: 'string' },
    birthDate: { type: 'date' },
    shippingAddress: { type: 'jsonb' },
    customAvatarUrl: { type: 'string', nullable: true },
    originalAvatarUrl: { type: 'string', nullable: true },
    generatedAvatarUrl: { type: 'string', nullable: true },
    avatarStyle: { type: 'string', default: 'thumbs' },
    avatarSeed: { type: 'string', nullable: true },
    themePreference: { type: 'string', default: 'system' },
    giftPreferences: { type: 'text', nullable: true },
    allowOfflistIdeas: { type: 'boolean', default: true },
    hasCompletedOnboarding: { type: 'boolean', default: false },
    showAge: { type: 'boolean', default: false },
    notificationPreferences: { type: 'jsonb', nullable: true },
    spendLimits: { type: 'jsonb', nullable: true },
    homePagePreference: { type: 'jsonb', nullable: true },
    paymentMethods: { type: 'jsonb', nullable: true },
    paymentMethodsEncrypted: { type: 'boolean', default: false },
    emailPreferences: { type: 'jsonb', nullable: true },
    createdAt: { type: 'datetime', onCreate: () => new Date(), index: true },
    updatedAt: { type: 'datetime', onUpdate: () => new Date() },
    emailVerified: { type: 'timestamp', nullable: true },
    passwordHash: { type: 'text', nullable: true },
    sessionVersion: { type: 'integer', default: 0 },
    bookmarkletToken: { type: 'string', nullable: true },
    bookmarkletTokenCreatedAt: { type: 'timestamp', nullable: true },
    privacyConsentTimestamp: { type: 'timestamp', nullable: true },
    emailConsentTimestamp: { type: 'timestamp', nullable: true },
    deletedAt: { type: 'timestamp', nullable: true, index: true },
    deletionScheduledFor: { type: 'timestamp', nullable: true },
    // Admin system fields
    systemRole: { enum: true, items: () => SystemRole, default: SystemRole.USER, index: true },
    systemRoleAssignedAt: { type: 'timestamp', nullable: true },
    systemRoleAssignedBy: { type: 'string', nullable: true },
    suspendedAt: { type: 'timestamp', nullable: true, index: true },
    suspendedReason: { type: 'text', nullable: true },
    suspendedBy: { type: 'string', nullable: true },
    // Placeholder user fields
    isPlaceholder: { type: 'boolean', default: false, index: true },
    placeholderCreatedAt: { type: 'timestamp', nullable: true },
  },
});
