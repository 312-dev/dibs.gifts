/**
 * Avatar Component - User profile image/initials display
 *
 * A comprehensive avatar component matching the web app design system.
 * Supports images, initials, and various sizes.
 */

import React from 'react';
import {
  View,
  Image,
  ImageSourcePropType,
  StyleSheet,
  ViewStyle,
  ImageStyle,
} from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { Badge, StatusBadge, StatusType } from './Badge';
import { spacing, borderRadius, componentSizes } from '@dibgifts/shared';
import { fontFamilies } from '@/constants/Typography';

// Avatar sizes
export type AvatarSize = 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';

// Avatar shapes
export type AvatarShape = 'circle' | 'rounded' | 'square';

export interface AvatarProps {
  /** Image source */
  source?: ImageSourcePropType | string;
  /** Fallback name for initials */
  name?: string;
  /** Size variant */
  size?: AvatarSize;
  /** Shape variant */
  shape?: AvatarShape;
  /** Show online/offline status */
  status?: StatusType;
  /** Show notification badge with count */
  badgeCount?: number;
  /** Custom background color (for initials) */
  backgroundColor?: string;
  /** Border color */
  borderColor?: string;
  /** Border width */
  borderWidth?: number;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

// Size configurations based on shared componentSizes
const sizeConfig = {
  xxs: {
    size: componentSizes.avatar.xxs,
    fontSize: 8,
    statusSize: 6,
    borderWidth: 1,
  },
  xs: {
    size: componentSizes.avatar.xs,
    fontSize: 10,
    statusSize: 8,
    borderWidth: 1,
  },
  sm: {
    size: componentSizes.avatar.sm,
    fontSize: 12,
    statusSize: 10,
    borderWidth: 2,
  },
  md: {
    size: componentSizes.avatar.md,
    fontSize: 14,
    statusSize: 12,
    borderWidth: 2,
  },
  lg: {
    size: componentSizes.avatar.lg,
    fontSize: 18,
    statusSize: 14,
    borderWidth: 2,
  },
  xl: {
    size: componentSizes.avatar.xl,
    fontSize: 24,
    statusSize: 16,
    borderWidth: 3,
  },
  xxl: {
    size: componentSizes.avatar.xxl,
    fontSize: 36,
    statusSize: 20,
    borderWidth: 3,
  },
};

// Generate initials from name
function getInitials(name: string): string {
  if (!name) return '?';

  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].charAt(0).toUpperCase();
  }
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

// Generate consistent color from name
function getColorFromName(name: string): string {
  const colors = [
    '#F87171', // red
    '#FB923C', // orange
    '#FBBF24', // amber
    '#A3E635', // lime
    '#34D399', // emerald
    '#22D3EE', // cyan
    '#60A5FA', // blue
    '#A78BFA', // violet
    '#F472B6', // pink
    '#94A3B8', // slate
  ];

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export function Avatar({
  source,
  name,
  size = 'md',
  shape = 'circle',
  status,
  badgeCount,
  backgroundColor,
  borderColor,
  borderWidth,
  style,
}: AvatarProps) {
  const colors = useThemeColors();
  const config = sizeConfig[size];

  // Determine border radius based on shape
  const getBorderRadius = (): number => {
    switch (shape) {
      case 'circle':
        return config.size / 2;
      case 'rounded':
        return borderRadius.md;
      case 'square':
        return borderRadius.sm;
      default:
        return config.size / 2;
    }
  };

  // Determine background color for initials
  const initialsBackground = backgroundColor || (name ? getColorFromName(name) : colors.neutral);

  // Parse image source
  const imageSource: ImageSourcePropType | undefined =
    typeof source === 'string'
      ? { uri: source }
      : source;

  const containerStyle: ViewStyle = {
    width: config.size,
    height: config.size,
    borderRadius: getBorderRadius(),
    backgroundColor: imageSource ? colors.base200 : initialsBackground,
    ...(borderColor && { borderColor, borderWidth: borderWidth ?? config.borderWidth }),
  };

  const content = imageSource ? (
    <Image
      source={imageSource}
      style={[
        styles.image,
        {
          width: config.size,
          height: config.size,
          borderRadius: getBorderRadius(),
        },
      ]}
      resizeMode="cover"
    />
  ) : (
    <View style={[styles.initialsContainer, containerStyle]}>
      <Text
        style={[
          styles.initials,
          { fontSize: config.fontSize, color: '#FFFFFF' },
        ]}
        weight="bold"
      >
        {getInitials(name || '')}
      </Text>
    </View>
  );

  // Wrap with status/badge if needed
  if (status || badgeCount !== undefined) {
    return (
      <View style={[styles.wrapper, style]}>
        <View style={[styles.container, containerStyle]}>
          {content}
        </View>
        {status && (
          <View
            style={[
              styles.statusBadge,
              {
                width: config.statusSize,
                height: config.statusSize,
                borderRadius: config.statusSize / 2,
                borderWidth: 2,
                borderColor: colors.background,
              },
            ]}
          >
            <StatusBadge status={status} size={size === 'xxs' || size === 'xs' ? 'xs' : 'sm'} />
          </View>
        )}
        {badgeCount !== undefined && badgeCount > 0 && (
          <View style={styles.countBadge}>
            <Badge variant="error" size="xs" pill>
              {badgeCount > 99 ? '99+' : badgeCount}
            </Badge>
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.container, containerStyle, style]}>
      {content}
    </View>
  );
}

// Avatar Group for displaying multiple avatars
export interface AvatarGroupProps {
  /** Array of avatar data */
  avatars: Array<{
    source?: ImageSourcePropType | string;
    name?: string;
  }>;
  /** Maximum avatars to show before count */
  max?: number;
  /** Size for all avatars */
  size?: AvatarSize;
  /** Overlap amount in pixels */
  overlap?: number;
}

export function AvatarGroup({
  avatars,
  max = 4,
  size = 'sm',
  overlap = 8,
}: AvatarGroupProps) {
  const colors = useThemeColors();
  const config = sizeConfig[size];
  const displayAvatars = avatars.slice(0, max);
  const remaining = avatars.length - max;

  return (
    <View style={styles.groupContainer}>
      {displayAvatars.map((avatar, index) => (
        <View
          key={index}
          style={[
            styles.groupAvatar,
            {
              marginLeft: index > 0 ? -overlap : 0,
              zIndex: displayAvatars.length - index,
            },
          ]}
        >
          <Avatar
            source={avatar.source}
            name={avatar.name}
            size={size}
            borderColor={colors.background}
            borderWidth={2}
          />
        </View>
      ))}
      {remaining > 0 && (
        <View
          style={[
            styles.groupAvatar,
            styles.remainingBadge,
            {
              marginLeft: -overlap,
              width: config.size,
              height: config.size,
              borderRadius: config.size / 2,
              backgroundColor: colors.neutral,
              borderWidth: 2,
              borderColor: colors.background,
            },
          ]}
        >
          <Text
            style={{ fontSize: config.fontSize * 0.8, color: colors.neutralContent }}
            weight="bold"
          >
            +{remaining}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'relative',
  },
  container: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  initialsContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initials: {
    fontFamily: fontFamilies.sans,
    textAlign: 'center',
  },
  statusBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
  },
  groupContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  groupAvatar: {},
  remainingBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default Avatar;
