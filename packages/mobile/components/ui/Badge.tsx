/**
 * Badge Component - Small status indicator
 *
 * A badge component for displaying status, counts, or labels.
 * Supports multiple color variants and sizes.
 */

import React from 'react';
import {
  View,
  ViewProps,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { spacing, borderRadius } from '@dibgifts/shared';
import { fontSizes } from '@/constants/Typography';

// Badge color variants
export type BadgeVariant =
  | 'default'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'neutral'
  | 'ghost'
  | 'outline';

// Badge sizes
export type BadgeSize = 'xs' | 'sm' | 'md' | 'lg';

export interface BadgeProps extends ViewProps {
  /** Badge text/content */
  children?: React.ReactNode;
  /** Color variant */
  variant?: BadgeVariant;
  /** Size variant */
  size?: BadgeSize;
  /** Dot badge (no content, just indicator) */
  dot?: boolean;
  /** Pill shape (fully rounded) */
  pill?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

// Size configurations
const sizeConfig = {
  xs: {
    height: 16,
    paddingHorizontal: spacing[1],
    fontSize: 10,
    dotSize: 6,
    borderRadius: borderRadius.sm,
  },
  sm: {
    height: 20,
    paddingHorizontal: spacing[2],
    fontSize: 11,
    dotSize: 8,
    borderRadius: borderRadius.sm,
  },
  md: {
    height: 24,
    paddingHorizontal: spacing[2],
    fontSize: 12,
    dotSize: 10,
    borderRadius: borderRadius.DEFAULT,
  },
  lg: {
    height: 28,
    paddingHorizontal: spacing[3],
    fontSize: 14,
    dotSize: 12,
    borderRadius: borderRadius.DEFAULT,
  },
};

export function Badge({
  children,
  variant = 'default',
  size = 'md',
  dot = false,
  pill = false,
  style,
  ...props
}: BadgeProps) {
  const colors = useThemeColors();
  const config = sizeConfig[size];

  // Get variant styles
  const getVariantStyles = (): { container: ViewStyle; textColor: string } => {
    switch (variant) {
      case 'primary':
        return {
          container: { backgroundColor: colors.primary },
          textColor: colors.primaryContent,
        };

      case 'secondary':
        return {
          container: { backgroundColor: colors.secondary },
          textColor: colors.secondaryContent,
        };

      case 'accent':
        return {
          container: { backgroundColor: colors.accent },
          textColor: colors.accentContent,
        };

      case 'success':
        return {
          container: { backgroundColor: colors.success },
          textColor: colors.successContent,
        };

      case 'warning':
        return {
          container: { backgroundColor: colors.warning },
          textColor: colors.warningContent,
        };

      case 'error':
        return {
          container: { backgroundColor: colors.error },
          textColor: colors.errorContent,
        };

      case 'info':
        return {
          container: { backgroundColor: colors.info },
          textColor: colors.infoContent,
        };

      case 'neutral':
        return {
          container: { backgroundColor: colors.neutral },
          textColor: colors.neutralContent,
        };

      case 'ghost':
        return {
          container: { backgroundColor: colors.base200 },
          textColor: colors.text,
        };

      case 'outline':
        return {
          container: {
            backgroundColor: 'transparent',
            borderWidth: 1,
            borderColor: colors.border,
          },
          textColor: colors.text,
        };

      default:
        return {
          container: { backgroundColor: colors.base300 },
          textColor: colors.baseContent,
        };
    }
  };

  const variantStyles = getVariantStyles();

  // Dot badge
  if (dot) {
    return (
      <View
        style={[
          styles.dot,
          {
            width: config.dotSize,
            height: config.dotSize,
            borderRadius: config.dotSize / 2,
          },
          variantStyles.container,
          style,
        ]}
        {...props}
      />
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          height: config.height,
          paddingHorizontal: config.paddingHorizontal,
          borderRadius: pill ? config.height / 2 : config.borderRadius,
        },
        variantStyles.container,
        style,
      ]}
      {...props}
    >
      {typeof children === 'string' || typeof children === 'number' ? (
        <Text
          style={[
            styles.text,
            { fontSize: config.fontSize, color: variantStyles.textColor },
          ]}
        >
          {children}
        </Text>
      ) : (
        children
      )}
    </View>
  );
}

// Notification badge (for icons)
export interface NotificationBadgeProps {
  /** Count to display */
  count?: number;
  /** Maximum count before showing + */
  max?: number;
  /** Show badge even when count is 0 */
  showZero?: boolean;
  /** Position relative to children */
  children?: React.ReactNode;
  /** Offset from top-right corner */
  offset?: { x?: number; y?: number };
}

export function NotificationBadge({
  count = 0,
  max = 99,
  showZero = false,
  children,
  offset = { x: -8, y: -4 },
}: NotificationBadgeProps) {
  const colors = useThemeColors();
  const shouldShow = showZero || count > 0;
  const displayCount = count > max ? `${max}+` : count;

  if (!children) {
    // Just the badge
    if (!shouldShow) return null;

    return (
      <Badge variant="error" size="xs" pill>
        {displayCount}
      </Badge>
    );
  }

  return (
    <View style={styles.notificationContainer}>
      {children}
      {shouldShow && (
        <View
          style={[
            styles.notificationBadge,
            {
              right: offset.x,
              top: offset.y,
            },
          ]}
        >
          <Badge variant="error" size="xs" pill>
            {displayCount}
          </Badge>
        </View>
      )}
    </View>
  );
}

// Status badge with specific status semantics
export type StatusType = 'online' | 'offline' | 'away' | 'busy' | 'dnd';

export interface StatusBadgeProps extends Omit<BadgeProps, 'variant' | 'dot'> {
  status: StatusType;
}

export function StatusBadge({ status, size = 'sm', ...props }: StatusBadgeProps) {
  const colors = useThemeColors();

  const statusColors: Record<StatusType, string> = {
    online: colors.success,
    offline: colors.textDisabled,
    away: colors.warning,
    busy: colors.error,
    dnd: colors.error,
  };

  return (
    <View
      style={[
        styles.dot,
        {
          width: sizeConfig[size].dotSize,
          height: sizeConfig[size].dotSize,
          borderRadius: sizeConfig[size].dotSize / 2,
          backgroundColor: statusColors[status],
        },
      ]}
      {...props}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
  },
  text: {
    fontWeight: '600',
    textAlign: 'center',
  },
  dot: {},
  notificationContainer: {
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    zIndex: 1,
  },
});

export default Badge;
