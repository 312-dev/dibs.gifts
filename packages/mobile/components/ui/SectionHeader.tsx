/**
 * SectionHeader Component - Section title with optional count
 *
 * Used in SectionList components to display section titles.
 */

import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { Badge } from './Badge';
import { spacing } from '@dibgifts/shared';

export interface SectionHeaderProps {
  /** Section title */
  title: string;
  /** Item count (optional) */
  count?: number;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
  /** Sticky header background */
  sticky?: boolean;
}

export function SectionHeader({
  title,
  count,
  style,
  sticky = false,
}: SectionHeaderProps) {
  const colors = useThemeColors();

  return (
    <View
      style={[
        styles.container,
        sticky && { backgroundColor: colors.background },
        style,
      ]}
    >
      <Text variant="label" weight="semibold" color="muted">
        {title}
      </Text>
      {count !== undefined && count > 0 && (
        <Badge variant="ghost" size="xs" pill>
          {count}
        </Badge>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[1],
  },
});

export default SectionHeader;
