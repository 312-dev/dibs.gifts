import type { User } from "@/entities/user/User.entity";
import type { GroupMembership } from "@/entities/group/GroupMembership.entity";
import { getAvatarUrl, type AvatarStyle } from "./avatar";

/**
 * Get the effective display name for a user in a specific group context.
 *
 * Priority:
 * 1. Per-group display name (if set via GroupMembership)
 * 2. Global display name (fallback)
 *
 * This protects user identity by showing group-specific names instead of
 * exposing the true global identity.
 *
 * @param user - The user entity
 * @param membership - Optional GroupMembership for this user in the current group
 * @returns The effective display name to show
 */
export function getEffectiveDisplayName(
  user: User,
  membership?: GroupMembership | null
): string {
  // Use per-group display name if available
  if (membership?.perGroupDisplayName) {
    return membership.perGroupDisplayName;
  }

  // Fallback to global display name
  return user.displayName;
}

/**
 * Get the effective avatar URL for a user in a specific group context.
 *
 * Priority:
 * 1. Per-group avatar URL (if set via GroupMembership)
 * 2. Global custom avatar URL
 * 3. Global generated avatar URL
 * 4. Fallback: generate on-the-fly from user ID + style + color
 *
 * This protects user identity by showing group-specific avatars instead of
 * exposing the true global identity.
 *
 * @param user - The user entity with avatar fields
 * @param membership - Optional GroupMembership for this user in the current group
 * @returns The effective avatar URL to display
 */
export function getEffectiveAvatarUrl(
  user: {
    customAvatarUrl?: string | null;
    generatedAvatarUrl?: string | null;
    avatarStyle?: AvatarStyle;
    avatarSeed?: string | null;
    id: string;
    profileColor?: string | null;
  },
  membership?: GroupMembership | null
): string {
  // Use per-group avatar if available
  if (membership?.perGroupAvatarUrl) {
    return membership.perGroupAvatarUrl;
  }

  // Fallback to global avatar logic
  return getAvatarUrl(user);
}

/**
 * Type-safe wrapper for user display in group contexts.
 * Returns an object with effective display name and avatar URL.
 *
 * @param user - The user entity
 * @param membership - Optional GroupMembership for this user in the current group
 * @returns Object with effectiveDisplayName and effectiveAvatarUrl
 */
export function getEffectiveUserDisplay(
  user: User & {
    customAvatarUrl?: string | null;
    generatedAvatarUrl?: string | null;
    avatarStyle?: AvatarStyle;
    avatarSeed?: string | null;
    profileColor?: string | null;
  },
  membership?: GroupMembership | null
) {
  return {
    effectiveDisplayName: getEffectiveDisplayName(user, membership),
    effectiveAvatarUrl: getEffectiveAvatarUrl(user, membership),
  };
}
