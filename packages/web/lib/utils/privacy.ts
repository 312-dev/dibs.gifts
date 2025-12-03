import { User, SystemRole } from '@/entities/user/User.entity';
import { Group } from '@/entities/group/Group.entity';
import { Event, EventMembershipMode, EventListMode, ConfettiStyle } from '@/entities/event/Event.entity';
import { decryptPaymentMethods, PaymentMethods } from './encryption';

/**
 * Get decrypted payment methods from a user, handling both encrypted and legacy plaintext data.
 */
export function getDecryptedPaymentMethods(user: User): PaymentMethods {
  if (!user.paymentMethods) {
    return {};
  }

  if (user.paymentMethodsEncrypted) {
    return decryptPaymentMethods(user.paymentMethods as unknown as { encrypted: string });
  }

  // Legacy plaintext data
  return user.paymentMethods;
}

/**
 * Masks an email address for display to admins.
 * Example: "grayson@gmail.com" → "g***n@g***l.com"
 */
export function maskEmail(email: string): string {
  const atIndex = email.indexOf('@');
  if (atIndex === -1) return email;

  const [local, domain] = email.split('@');
  const lastDotIndex = domain.lastIndexOf('.');
  const domainName = lastDotIndex > 0 ? domain.substring(0, lastDotIndex) : domain;
  const tld = lastDotIndex > 0 ? domain.substring(lastDotIndex) : '';

  const maskPart = (str: string): string => {
    if (str.length <= 1) return str;
    if (str.length === 2) return str[0] + '*';
    return str[0] + '*'.repeat(Math.min(str.length - 2, 3)) + str[str.length - 1];
  };

  return `${maskPart(local)}@${maskPart(domainName)}${tld}`;
}

/**
 * User status as visible to admins
 */
export type UserStatus = 'active' | 'suspended' | 'pending_deletion';

/**
 * Admin view of a user - safe to expose in admin UI
 */
export interface AdminUserView {
  id: string;
  displayName: string;
  maskedEmail: string;
  createdAt: Date;
  updatedAt: Date;
  status: UserStatus;
  hasPassword: boolean;
  hasAddress: boolean;
  hasPaymentMethods: boolean;
  emailVerified: boolean;
  systemRole: SystemRole;
  suspendedAt?: Date;
  suspendedReason?: string;
}

/**
 * Converts a User entity to an admin-safe view that masks sensitive data.
 */
export function userToAdminView(user: User): AdminUserView {
  let status: UserStatus = 'active';
  if (user.deletedAt || user.deletionScheduledFor) {
    status = 'pending_deletion';
  } else if (user.suspendedAt) {
    status = 'suspended';
  }

  const decryptedPaymentMethods = getDecryptedPaymentMethods(user);
  const hasPaymentMethods = !!(
    decryptedPaymentMethods.venmo ||
    decryptedPaymentMethods.paypal ||
    decryptedPaymentMethods.zelle ||
    decryptedPaymentMethods.cashapp
  );

  return {
    id: user.id,
    displayName: user.displayName,
    maskedEmail: maskEmail(user.email),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    status,
    hasPassword: !!user.passwordHash,
    hasAddress: !!user.shippingAddress?.encrypted,
    hasPaymentMethods,
    emailVerified: !!user.emailVerified,
    systemRole: user.systemRole || SystemRole.USER,
    suspendedAt: user.suspendedAt,
    suspendedReason: user.suspendedReason,
  };
}

/**
 * Extended admin view with additional details for user detail page
 */
export interface AdminUserDetailView extends AdminUserView {
  birthDate?: Date;
  showAge: boolean;
  themePreference: string;
  hasCompletedOnboarding: boolean;
  privacyConsentTimestamp?: Date;
  emailConsentTimestamp?: Date;
  deletionScheduledFor?: Date;
  systemRoleAssignedAt?: Date;
  systemRoleAssignedBy?: string;
  suspendedBy?: string;
}

/**
 * Converts a User entity to an extended admin-safe view for detail pages.
 */
export function userToAdminDetailView(user: User): AdminUserDetailView {
  const baseView = userToAdminView(user);

  return {
    ...baseView,
    birthDate: user.birthDate,
    showAge: user.showAge,
    themePreference: user.themePreference,
    hasCompletedOnboarding: user.hasCompletedOnboarding,
    privacyConsentTimestamp: user.privacyConsentTimestamp,
    emailConsentTimestamp: user.emailConsentTimestamp,
    deletionScheduledFor: user.deletionScheduledFor,
    systemRoleAssignedAt: user.systemRoleAssignedAt,
    systemRoleAssignedBy: user.systemRoleAssignedBy,
    suspendedBy: user.suspendedBy,
  };
}

/**
 * Generates a secure support code in format SUP-XXXXXX-XXX
 */
export function generateSupportCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Excluding confusing characters like 0/O, 1/I
  let result = 'SUP-';

  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  result += '-';

  for (let i = 0; i < 3; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return result;
}

// ============================================
// GROUP ADMIN VIEWS
// ============================================

/**
 * Admin view of a group - safe to expose in admin UI
 * Masks sensitive data like shipping addresses
 */
export interface AdminGroupView {
  id: string;
  name: string;
  description?: string;
  avatarUrl?: string;
  bannerUrl?: string;
  hasShippingAddress: boolean;
  settings: {
    enableBirthdays: boolean;
    groupDibsEnabled: boolean;
    spendLimitsEnabled: boolean;
    maxMembers?: number;
    inviteCodesEnabled: boolean;
    allowMemberInvites: boolean;
    allowMemberEventCreation: boolean;
  };
  superAdmin: {
    id: string;
    displayName: string;
    maskedEmail: string;
  };
  memberCount: number;
  eventCount: number;
  wishlistCount: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Converts a Group entity to an admin-safe view that masks sensitive data.
 */
export function groupToAdminView(
  group: Group,
  memberCount: number,
  eventCount: number,
  wishlistCount: number
): AdminGroupView {
  return {
    id: group.id,
    name: group.name,
    description: group.description,
    avatarUrl: group.avatarUrl,
    bannerUrl: group.bannerUrl,
    hasShippingAddress: !!group.shippingAddress?.encrypted,
    settings: {
      enableBirthdays: group.settings.enableBirthdays ?? false,
      groupDibsEnabled: group.settings.groupDibsEnabled ?? false,
      spendLimitsEnabled: group.settings.spendLimitsEnabled ?? false,
      maxMembers: group.settings.maxMembers,
      inviteCodesEnabled: group.settings.inviteCodesEnabled ?? true,
      allowMemberInvites: group.settings.allowMemberInvites ?? false,
      allowMemberEventCreation: group.settings.allowMemberEventCreation ?? false,
    },
    superAdmin: {
      id: group.superAdmin.id,
      displayName: group.superAdmin.displayName,
      maskedEmail: maskEmail(group.superAdmin.email),
    },
    memberCount,
    eventCount,
    wishlistCount,
    createdAt: group.createdAt,
    updatedAt: group.updatedAt,
  };
}

// ============================================
// EVENT ADMIN VIEWS
// ============================================

/**
 * Admin view of an event - safe to expose in admin UI
 */
export interface AdminEventView {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  startDate: Date;
  endDate?: Date;
  bannerUrl?: string;
  membershipMode: EventMembershipMode;
  listMode: EventListMode;
  isActive: boolean;
  confettiStyle: ConfettiStyle;
  group: {
    id: string;
    name: string;
  };
  createdBy?: {
    id: string;
    displayName: string;
    maskedEmail: string;
  };
  wishlistCount: number;
  participantCount: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt?: Date;
}

/**
 * Converts an Event entity to an admin-safe view.
 */
export function eventToAdminView(
  event: Event,
  wishlistCount: number,
  participantCount: number
): AdminEventView {
  return {
    id: event.id,
    name: event.name,
    description: event.description,
    icon: event.icon,
    startDate: event.startDate,
    endDate: event.endDate,
    bannerUrl: event.bannerUrl,
    membershipMode: event.membershipMode,
    listMode: event.listMode,
    isActive: event.isActive,
    confettiStyle: event.confettiStyle,
    group: {
      id: event.group.id,
      name: event.group.name,
    },
    createdBy: event.createdBy
      ? {
          id: event.createdBy.id,
          displayName: event.createdBy.displayName,
          maskedEmail: maskEmail(event.createdBy.email),
        }
      : undefined,
    wishlistCount,
    participantCount,
    createdAt: event.createdAt,
    updatedAt: event.updatedAt,
    deletedAt: event.deletedAt,
  };
}
