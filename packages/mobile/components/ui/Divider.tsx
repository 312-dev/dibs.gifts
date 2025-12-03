/**
 * Divider Component - Visual separator
 *
 * A simple divider component for separating content sections.
 */

import React from 'react';
import { View, ViewStyle, StyleSheet } from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { spacing } from '@dibgifts/shared';

export type DividerOrientation = 'horizontal' | 'vertical';

export interface DividerProps {
  /** Orientation */
  orientation?: DividerOrientation;
  /** Text label in the middle */
  label?: string;
  /** Custom color */
  color?: string;
  /** Thickness in pixels */
  thickness?: number;
  /** Spacing around divider */
  spacing?: number;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function Divider({
  orientation = 'horizontal',
  label,
  color,
  thickness = 1,
  spacing: spacingValue = 0,
  style,
}: DividerProps) {
  const colors = useThemeColors();
  const dividerColor = color || colors.border;

  if (orientation === 'vertical') {
    return (
      <View
        style={[
          styles.vertical,
          {
            width: thickness,
            backgroundColor: dividerColor,
            marginHorizontal: spacingValue,
          },
          style,
        ]}
      />
    );
  }

  if (label) {
    return (
      <View
        style={[
          styles.labelContainer,
          { marginVertical: spacingValue },
          style,
        ]}
      >
        <View
          style={[
            styles.line,
            { backgroundColor: dividerColor, height: thickness },
          ]}
        />
        <Text variant="caption" color="muted" style={styles.label}>
          {label}
        </Text>
        <View
          style={[
            styles.line,
            { backgroundColor: dividerColor, height: thickness },
          ]}
        />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.horizontal,
        {
          height: thickness,
          backgroundColor: dividerColor,
          marginVertical: spacingValue,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  horizontal: {
    width: '100%',
  },
  vertical: {
    alignSelf: 'stretch',
  },
  labelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  line: {
    flex: 1,
  },
  label: {
    paddingHorizontal: spacing[3],
  },
});

export default Divider;
