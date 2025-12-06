/**
 * RoleBadge Component - Role indicator with icon
 *
 * Displays a user's role in a group with an appropriate icon and color.
 * Only shows for owner and admin roles (members have no visible badge).
 */

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { Icon } from './Icon';
import { spacing, borderRadius } from '@dibgifts/shared';

export type RoleType = 'owner' | 'admin' | 'member';

export interface RoleBadgeProps {
  /** Role type */
  role: RoleType;
  /** Compact mode (icon only) */
  compact?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

interface RoleConfig {
  color: string;
  icon: React.ComponentProps<typeof Icon>['name'];
  label: string;
}

export function RoleBadge({
  role,
  compact = false,
  style,
}: RoleBadgeProps) {
  const colors = useThemeColors();

  // Don't show badge for regular members
  if (role === 'member') {
    return null;
  }

  const roleConfig: Record<Exclude<RoleType, 'member'>, RoleConfig> = {
    owner: {
      color: colors.primary,
      icon: 'star',
      label: 'Owner',
    },
    admin: {
      color: colors.secondary,
      icon: 'shield',
      label: 'Admin',
    },
  };

  const config = roleConfig[role];
  const bgColor = config.color + '15'; // 15% opacity

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: bgColor },
        compact && styles.badgeCompact,
        style,
      ]}
    >
      <Icon
        name={config.icon}
        size="xs"
        customColor={config.color}
      />
      {!compact && (
        <Text
          variant="caption"
          weight="semibold"
          style={{ color: config.color }}
        >
          {config.label}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingVertical: spacing[1],
    paddingHorizontal: spacing[2],
    borderRadius: borderRadius.sm,
  },
  badgeCompact: {
    paddingHorizontal: spacing[1.5],
  },
});

export default RoleBadge;
