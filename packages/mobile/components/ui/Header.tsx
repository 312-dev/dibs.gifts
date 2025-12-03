/**
 * Header Component - Screen headers
 *
 * Customizable header component for screen navigation.
 */

import React from 'react';
import {
  View,
  Pressable,
  StyleSheet,
  ViewStyle,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { spacing } from '@dibgifts/shared';

export interface HeaderProps {
  /** Title text */
  title?: string;
  /** Subtitle text */
  subtitle?: string;
  /** Left button/icon */
  left?: React.ReactNode;
  /** Right button/icon */
  right?: React.ReactNode;
  /** Show back button */
  showBack?: boolean;
  /** Custom back handler */
  onBack?: () => void;
  /** Large title style */
  large?: boolean;
  /** Transparent background */
  transparent?: boolean;
  /** Border at bottom */
  border?: boolean;
  /** Center title */
  centerTitle?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function Header({
  title,
  subtitle,
  left,
  right,
  showBack = false,
  onBack,
  large = false,
  transparent = false,
  border = true,
  centerTitle = true,
  style,
}: HeaderProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const handleBack = () => {
    if (onBack) {
      onBack();
    } else if (router.canGoBack()) {
      router.back();
    }
  };

  const BackButton = (
    <Pressable
      onPress={handleBack}
      style={({ pressed }) => [
        styles.backButton,
        { opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <Text variant="body" color="primary" style={styles.backText}>
        ‹ Back
      </Text>
    </Pressable>
  );

  if (large) {
    return (
      <View
        style={[
          styles.largeContainer,
          {
            paddingTop: insets.top,
            backgroundColor: transparent ? 'transparent' : colors.background,
            borderBottomColor: border ? colors.border : 'transparent',
            borderBottomWidth: border ? 1 : 0,
          },
          style,
        ]}
      >
        <View style={styles.largeTop}>
          {showBack ? BackButton : left}
          {right && <View style={styles.right}>{right}</View>}
        </View>
        <View style={styles.largeTitle}>
          {title && <Text variant="h2">{title}</Text>}
          {subtitle && (
            <Text variant="body" color="muted">
              {subtitle}
            </Text>
          )}
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: insets.top,
          backgroundColor: transparent ? 'transparent' : colors.background,
          borderBottomColor: border ? colors.border : 'transparent',
          borderBottomWidth: border ? 1 : 0,
        },
        style,
      ]}
    >
      <View style={styles.content}>
        <View style={styles.left}>
          {showBack ? BackButton : left}
        </View>

        <View style={[styles.center, !centerTitle && styles.centerLeft]}>
          {title && (
            <Text variant="h6" numberOfLines={1}>
              {title}
            </Text>
          )}
          {subtitle && (
            <Text variant="caption" color="muted" numberOfLines={1}>
              {subtitle}
            </Text>
          )}
        </View>

        <View style={styles.right}>{right}</View>
      </View>
    </View>
  );
}

// Header Button helper
export interface HeaderButtonProps {
  /** Icon or text */
  children: React.ReactNode;
  /** Press handler */
  onPress: () => void;
  /** Disabled state */
  disabled?: boolean;
}

export function HeaderButton({ children, onPress, disabled }: HeaderButtonProps) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.headerButton,
        { opacity: pressed ? 0.7 : disabled ? 0.5 : 1 },
      ]}
    >
      {typeof children === 'string' ? (
        <Text variant="body" color="primary">
          {children}
        </Text>
      ) : (
        children
      )}
    </Pressable>
  );
}

// Search Header variant
export interface SearchHeaderProps {
  /** Search value */
  value: string;
  /** On change handler */
  onChangeText: (text: string) => void;
  /** Placeholder text */
  placeholder?: string;
  /** On submit handler */
  onSubmit?: () => void;
  /** Show cancel button */
  showCancel?: boolean;
  /** On cancel handler */
  onCancel?: () => void;
}

export function SearchHeader({
  value,
  onChangeText,
  placeholder = 'Search...',
  onSubmit,
  showCancel = false,
  onCancel,
}: SearchHeaderProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.searchContainer,
        {
          paddingTop: insets.top + spacing[2],
          backgroundColor: colors.background,
          borderBottomColor: colors.border,
        },
      ]}
    >
      <View style={[styles.searchInput, { backgroundColor: colors.base200 }]}>
        <Text color="muted" style={styles.searchIcon}>🔍</Text>
        {/* Note: Using native TextInput would be better here */}
        <Text
          color={value ? 'default' : 'muted'}
          style={styles.searchPlaceholder}
        >
          {value || placeholder}
        </Text>
      </View>
      {showCancel && (
        <Pressable onPress={onCancel} style={styles.cancelButton}>
          <Text color="primary">Cancel</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: spacing[2],
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingHorizontal: spacing[4],
  },
  left: {
    minWidth: 60,
    alignItems: 'flex-start',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerLeft: {
    alignItems: 'flex-start',
    paddingLeft: spacing[2],
  },
  right: {
    minWidth: 60,
    alignItems: 'flex-end',
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backText: {
    fontSize: 17,
  },
  largeContainer: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
  },
  largeTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 44,
  },
  largeTitle: {
    paddingTop: spacing[2],
    gap: spacing[1],
  },
  headerButton: {
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[1],
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[2],
    borderBottomWidth: 1,
  },
  searchInput: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    borderRadius: 8,
    paddingHorizontal: spacing[3],
  },
  searchIcon: {
    marginRight: spacing[2],
  },
  searchPlaceholder: {
    flex: 1,
  },
  cancelButton: {
    marginLeft: spacing[3],
    paddingVertical: spacing[2],
  },
});

export default Header;
