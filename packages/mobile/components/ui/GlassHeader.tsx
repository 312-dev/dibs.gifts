/**
 * GlassHeader - iOS Liquid Glass style header component
 *
 * Use this component at the top of screens that need a header with the liquid glass effect.
 * Works with NativeTabs which handles the tab bar but not headers.
 */

import React from 'react';
import { View, StyleSheet, Platform, Pressable, ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Text } from './Text';
import { Icon } from './Icon';
import { useThemeColors, useIsDarkMode } from '@/hooks/useThemeColors';
import { spacing } from '@dibgifts/shared';

interface GlassHeaderProps {
  title: string;
  showBackButton?: boolean;
  rightActions?: React.ReactNode;
  style?: ViewStyle;
}

export function GlassHeader({
  title,
  showBackButton = false,
  rightActions,
  style,
}: GlassHeaderProps) {
  const colors = useThemeColors();
  const isDarkMode = useIsDarkMode();
  const insets = useSafeAreaInsets();

  const headerContent = (
    <View style={[styles.content, { paddingTop: insets.top }]}>
      <View style={styles.leftSection}>
        {showBackButton && (
          <Pressable
            onPress={() => router.back()}
            style={styles.backButton}
            hitSlop={8}
          >
            <Icon name="chevron-left" size="md" customColor={colors.primary} />
          </Pressable>
        )}
      </View>

      <View style={styles.titleSection}>
        <Text variant="h4" weight="semibold" style={{ color: colors.text }}>
          {title}
        </Text>
      </View>

      <View style={styles.rightSection}>
        {rightActions}
      </View>
    </View>
  );

  if (Platform.OS === 'ios') {
    return (
      <BlurView
        tint={isDarkMode ? 'systemMaterialDark' : 'systemMaterial'}
        intensity={100}
        style={[styles.container, style]}
      >
        {headerContent}
      </BlurView>
    );
  }

  return (
    <View style={[styles.container, styles.androidContainer, { backgroundColor: colors.background }, style]}>
      {headerContent}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
  },
  androidContainer: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
    minHeight: 44,
  },
  leftSection: {
    flex: 1,
    alignItems: 'flex-start',
  },
  titleSection: {
    flex: 2,
    alignItems: 'center',
  },
  rightSection: {
    flex: 1,
    alignItems: 'flex-end',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: spacing[3],
  },
  backButton: {
    padding: spacing[1],
  },
});

export default GlassHeader;
