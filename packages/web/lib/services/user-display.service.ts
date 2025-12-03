import type { User } from '@/entities/user/User.entity';
import type { GroupMembership } from '@/entities/group/GroupMembership.entity';
import { getEffectiveUserDisplay, getEffectiveDisplayName, getEffectiveAvatarUrl } from '../utils/identity';
import { getAvatarUrl } from '../utils/avatar';

/**
 * User Display DTO - Standard format for user information in API responses
 */
export interface UserDisplayDTO {
  id: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
}

/**
 * Effective User Display DTO - Includes group-aware display information
 */
export interface EffectiveUserDisplayDTO extends UserDisplayDTO {
  effectiveDisplayName: string;
  effectiveAvatarUrl: string;
}

/**
 * Build a standard user display DTO from a User entity
 * @param user - The user entity
 * @returns UserDisplayDTO with id, displayName, email, avatarUrl
 */
export function buildUserDisplayDTO(user: User): UserDisplayDTO {
  return {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    avatarUrl: getAvatarUrl(user),
  };
}

/**
 * Build an effective user display DTO with group-aware information
 * This includes both global and effective (group-specific) display fields
 *
 * @param user - The user entity
 * @param membership - Optional group membership for context-aware display
 * @returns EffectiveUserDisplayDTO with effective display name and avatar
 */
export function buildEffectiveUserDisplayDTO(
  user: User,
  membership?: GroupMembership | null
): EffectiveUserDisplayDTO {
  const effectiveDisplay = getEffectiveUserDisplay(user, membership);

  return {
    id: user.id,
    displayName: user.displayName,
    email: user.email,
    avatarUrl: getAvatarUrl(user),
    effectiveDisplayName: effectiveDisplay.effectiveDisplayName,
    effectiveAvatarUrl: effectiveDisplay.effectiveAvatarUrl,
  };
}

/**
 * Add effective user display fields to an existing object
 * This is a helper for inline transformation in router responses
 *
 * @param prefix - Field name prefix (e.g., 'owner', 'user', 'initiator')
 * @param user - The user entity
 * @param membership - Optional group membership
 * @returns Object with prefixed effective display fields
 *
 * @example
 * ```ts
 * return {
 *   ...wishlist,
 *   ...addEffectiveDisplayFields('owner', wishlist.owner, ownerMembership),
 *   // Results in: ownerEffectiveDisplayName, ownerEffectiveAvatarUrl
 * };
 * ```
 */
export function addEffectiveDisplayFields<T extends string>(
  prefix: T,
  user: User,
  membership?: GroupMembership | null
): {
  [K in `${T}EffectiveDisplayName`]: string;
} & {
  [K in `${T}EffectiveAvatarUrl`]: string;
} {
  const effectiveDisplay = getEffectiveUserDisplay(user, membership);

  return {
    [`${prefix}EffectiveDisplayName`]: effectiveDisplay.effectiveDisplayName,
    [`${prefix}EffectiveAvatarUrl`]: effectiveDisplay.effectiveAvatarUrl,
  } as any;
}

/**
 * Build a member display object with per-group customization
 * Common pattern for group/event member lists
 *
 * @param membership - The group membership entity
 * @returns Member display object with per-group fields
 */
export function buildMemberDisplayFromMembership(membership: GroupMembership): {
  id: string;
  displayName: string | null;
  email: string;
  avatarUrl: string | null;
  perGroupDisplayName: string | null;
  perGroupAvatarUrl: string | null;
  role?: string;
} {
  return {
    id: membership.user.id,
    displayName: membership.user.displayName ?? null,
    email: membership.user.email,
    avatarUrl: membership.user.customAvatarUrl || membership.user.generatedAvatarUrl || null,
    perGroupDisplayName: membership.perGroupDisplayName ?? null,
    perGroupAvatarUrl: membership.perGroupAvatarUrl ?? null,
  };
}

/**
 * Build a simple user reference with just basic info
 * Used when only minimal user data is needed in responses
 *
 * @param user - The user entity
 * @returns Minimal user object with id, displayName, avatarUrl
 */
export function buildUserReference(user: User): {
  id: string;
  displayName: string;
  avatarUrl: string | null;
} {
  return {
    id: user.id,
    displayName: user.displayName,
    avatarUrl: getAvatarUrl(user),
  };
}

/**
 * Build a collaborator display object
 * Common pattern for wishlist collaborators
 *
 * @param user - The user entity
 * @param addedAt - When the collaborator was added
 * @returns Collaborator display object
 */
export function buildCollaboratorDisplay(user: User, addedAt: Date): {
  id: string;
  displayName: string;
  avatarUrl: string | null;
  addedAt: Date;
} {
  return {
    id: user.id,
    displayName: user.displayName ?? user.email,
    avatarUrl: getAvatarUrl(user),
    addedAt,
  };
}
