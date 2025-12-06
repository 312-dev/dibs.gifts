/**
 * GroupAvatar Component - Avatar for groups with initials
 *
 * Displays a group's avatar image or generates initials with a consistent
 * background color based on the group name.
 */

import React from 'react';
import { View, Image, StyleSheet, ViewStyle, ImageStyle, StyleProp } from 'react-native';
import { Text } from './Text';
import { borderRadius } from '@dibgifts/shared';

// Size configurations
export type GroupAvatarSize = 'sm' | 'md' | 'lg' | 'xl';

const sizeConfig: Record<GroupAvatarSize, { size: number; fontSize: number }> = {
  sm: { size: 32, fontSize: 12 },
  md: { size: 48, fontSize: 16 },
  lg: { size: 64, fontSize: 20 },
  xl: { size: 88, fontSize: 28 },
};

export interface GroupAvatarProps {
  /** Group name (used for initials and color) */
  name: string;
  /** Image URL (optional) */
  image?: string | null;
  /** Size variant */
  size?: GroupAvatarSize;
  /** Custom styles for the container view */
  style?: StyleProp<ViewStyle>;
}

/**
 * Generate initials from a group name
 */
function getInitials(name: string): string {
  return name
    .split(' ')
    .map((word) => word[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

/**
 * Generate a consistent HSL color from a string
 * Using HSL ensures good saturation and lightness for readability
 */
function stringToColor(str: string): string {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = str.charCodeAt(i) + ((hash << 5) - hash);
  }
  // Use the hash to generate a hue value (0-360)
  const hue = Math.abs(hash) % 360;
  // Keep saturation and lightness consistent for good contrast with white text
  return `hsl(${hue}, 65%, 55%)`;
}

export function GroupAvatar({
  name,
  image,
  size = 'md',
  style,
}: GroupAvatarProps) {
  const config = sizeConfig[size];
  const initials = getInitials(name);
  const backgroundColor = stringToColor(name);

  if (image) {
    return (
      <View style={style}>
        <Image
          source={{ uri: image }}
          style={[
            styles.imageAvatar,
            {
              width: config.size,
              height: config.size,
              borderRadius: borderRadius.md,
            },
          ]}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.avatar,
        {
          width: config.size,
          height: config.size,
          borderRadius: borderRadius.md,
          backgroundColor,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.initials,
          { fontSize: config.fontSize },
        ]}
      >
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageAvatar: {
    // Image styles
  },
  initials: {
    color: '#ffffff',
    fontWeight: '600',
  },
});

export default GroupAvatar;
