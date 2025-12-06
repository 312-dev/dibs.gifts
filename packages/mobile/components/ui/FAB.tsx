/**
 * FAB (Floating Action Button) Component
 *
 * A floating action button that stays fixed at the bottom of the screen.
 * Supports primary and secondary actions with haptic feedback.
 */

import React from 'react';
import { View, Pressable, StyleSheet, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Icon, IconProps } from './Icon';
import { Text } from './Text';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface FABAction {
  /** Icon name */
  icon: IconProps['name'];
  /** Action label (for accessibility) */
  label: string;
  /** Press handler */
  onPress: () => void;
  /** Is this the primary action */
  primary?: boolean;
}

export interface FABProps {
  /** Actions to display */
  actions: FABAction[];
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

function FABButton({
  action,
  colors,
}: {
  action: FABAction;
  colors: ReturnType<typeof useThemeColors>;
}) {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.9, { damping: 15, stiffness: 400 });
    Haptics.impactAsync(
      action.primary
        ? Haptics.ImpactFeedbackStyle.Medium
        : Haptics.ImpactFeedbackStyle.Light
    );
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  return (
    <AnimatedPressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={action.onPress}
      accessibilityRole="button"
      accessibilityLabel={action.label}
      style={[
        animatedStyle,
        styles.fabButton,
        action.primary
          ? { backgroundColor: colors.primary }
          : {
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.border,
            },
        action.primary ? styles.fabPrimary : styles.fabSecondary,
      ]}
    >
      <Icon
        name={action.icon}
        size={action.primary ? 'lg' : 'md'}
        customColor={action.primary ? '#ffffff' : colors.primary}
      />
    </AnimatedPressable>
  );
}

export function FAB({ actions, style }: FABProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  // Separate primary and secondary actions
  const primaryAction = actions.find((a) => a.primary);
  const secondaryActions = actions.filter((a) => !a.primary);

  // Account for tab bar height (~49pt) + safe area + padding
  const TAB_BAR_HEIGHT = 60;

  return (
    <View
      style={[
        styles.container,
        { bottom: insets.bottom + TAB_BAR_HEIGHT + spacing[4] },
        style,
      ]}
    >
      {secondaryActions.map((action, index) => (
        <FABButton key={index} action={action} colors={colors} />
      ))}
      {primaryAction && (
        <FABButton action={primaryAction} colors={colors} />
      )}
    </View>
  );
}

/**
 * Simple single FAB button
 */
export interface SimpleFABProps {
  /** Icon name */
  icon: IconProps['name'];
  /** Action label (for accessibility) */
  label: string;
  /** Press handler */
  onPress: () => void;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function SimpleFAB({ icon, label, onPress, style }: SimpleFABProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const scale = useSharedValue(1);

  // Account for tab bar height (~49pt) + safe area + padding
  const TAB_BAR_HEIGHT = 60;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePressIn = () => {
    scale.value = withSpring(0.9, { damping: 15, stiffness: 400 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 15, stiffness: 400 });
  };

  return (
    <AnimatedPressable
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        animatedStyle,
        styles.simpleFab,
        { backgroundColor: colors.primary, bottom: insets.bottom + TAB_BAR_HEIGHT + spacing[4] },
        style,
      ]}
    >
      <Icon name={icon} size="lg" customColor="#ffffff" />
    </AnimatedPressable>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    right: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    zIndex: 100,
  },
  fabButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
    ...shadows.md,
  },
  fabPrimary: {
    width: 56,
    height: 56,
  },
  fabSecondary: {
    width: 44,
    height: 44,
  },
  simpleFab: {
    position: 'absolute',
    right: spacing[4],
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: borderRadius.full,
    ...shadows.md,
    zIndex: 100,
  },
});

export default FAB;
