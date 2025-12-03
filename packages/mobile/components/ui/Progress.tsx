/**
 * Progress - A progress bar component
 *
 * Usage:
 * ```tsx
 * <Progress value={50} />
 * <Progress value={75} color="success" />
 * <Progress value={25} size="lg" />
 * ```
 */

import { StyleSheet, View as RNView, ViewStyle } from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { borderRadius } from '@dibgifts/shared';

export type ProgressSize = 'sm' | 'md' | 'lg';
export type ProgressColor = 'primary' | 'secondary' | 'success' | 'warning' | 'error';

export interface ProgressProps {
  /** Progress value from 0 to 100 */
  value: number;
  /** Size of the progress bar */
  size?: ProgressSize;
  /** Color variant */
  color?: ProgressColor;
  /** Optional additional style */
  style?: ViewStyle;
}

const sizeHeights: Record<ProgressSize, number> = {
  sm: 4,
  md: 8,
  lg: 12,
};

export function Progress({
  value,
  size = 'md',
  color = 'primary',
  style,
}: ProgressProps) {
  const colors = useThemeColors();

  const height = sizeHeights[size];
  const clampedValue = Math.min(100, Math.max(0, value));

  const getProgressColor = () => {
    switch (color) {
      case 'secondary': return colors.secondary;
      case 'success': return colors.success;
      case 'warning': return colors.warning;
      case 'error': return colors.error;
      default: return colors.primary;
    }
  };

  return (
    <RNView
      style={[
        styles.container,
        { height, backgroundColor: colors.base200 },
        style,
      ]}
    >
      <RNView
        style={[
          styles.fill,
          {
            width: `${clampedValue}%`,
            height,
            backgroundColor: getProgressColor(),
          },
        ]}
      />
    </RNView>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    borderRadius: borderRadius.full,
    overflow: 'hidden',
  },
  fill: {
    borderRadius: borderRadius.full,
  },
});
