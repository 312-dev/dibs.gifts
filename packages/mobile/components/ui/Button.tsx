/**
 * Button Component - Themed button with variants
 *
 * A comprehensive button component matching the web app design system.
 * Supports multiple variants, sizes, and states.
 */

import React from 'react';
import {
  Pressable,
  PressableProps,
  StyleSheet,
  ViewStyle,
  TextStyle,
  ActivityIndicator,
  View,
} from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { textStyles, fontFamilies } from '@/constants/Typography';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

// Button variants
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'ghost'
  | 'outline'
  | 'link'
  | 'error'
  | 'success'
  | 'warning'
  | 'info';

// Button sizes
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg';

// Button shapes
export type ButtonShape = 'default' | 'pill' | 'square' | 'circle';

export interface ButtonProps extends Omit<PressableProps, 'style'> {
  /** Button text */
  children?: React.ReactNode;
  /** Visual variant */
  variant?: ButtonVariant;
  /** Size variant */
  size?: ButtonSize;
  /** Button shape */
  shape?: ButtonShape;
  /** Show loading spinner */
  loading?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Full width button */
  fullWidth?: boolean;
  /** Left icon component */
  leftIcon?: React.ReactNode;
  /** Right icon component */
  rightIcon?: React.ReactNode;
  /** Icon only button (for square/circle shapes) */
  iconOnly?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
  /** Custom text styles */
  textStyle?: TextStyle | TextStyle[];
}

// Size configurations
const sizeConfig = {
  xs: {
    height: 28,
    paddingHorizontal: spacing[2],
    fontSize: 12,
    iconSize: 14,
    borderRadius: borderRadius.sm,
  },
  sm: {
    height: 32,
    paddingHorizontal: spacing[3],
    fontSize: 13,
    iconSize: 16,
    borderRadius: borderRadius.DEFAULT,
  },
  md: {
    height: 40,
    paddingHorizontal: spacing[4],
    fontSize: 14,
    iconSize: 18,
    borderRadius: borderRadius.DEFAULT,
  },
  lg: {
    height: 48,
    paddingHorizontal: spacing[5],
    fontSize: 16,
    iconSize: 20,
    borderRadius: borderRadius.md,
  },
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  shape = 'default',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  iconOnly = false,
  style,
  textStyle,
  onPress,
  ...props
}: ButtonProps) {
  const colors = useThemeColors();
  const config = sizeConfig[size];

  // Get variant colors
  const getVariantStyles = (pressed: boolean): { container: ViewStyle; text: TextStyle } => {
    const opacity = pressed ? 0.8 : 1;
    const disabledOpacity = disabled ? 0.5 : 1;

    switch (variant) {
      case 'primary':
        return {
          container: {
            backgroundColor: colors.primary,
            opacity: opacity * disabledOpacity,
          },
          text: { color: colors.primaryContent },
        };

      case 'secondary':
        return {
          container: {
            backgroundColor: colors.secondary,
            opacity: opacity * disabledOpacity,
          },
          text: { color: colors.secondaryContent },
        };

      case 'accent':
        return {
          container: {
            backgroundColor: colors.accent,
            opacity: opacity * disabledOpacity,
          },
          text: { color: colors.accentContent },
        };

      case 'ghost':
        return {
          container: {
            backgroundColor: pressed ? colors.base200 : 'transparent',
            opacity: disabledOpacity,
          },
          text: { color: colors.text },
        };

      case 'outline':
        return {
          container: {
            backgroundColor: pressed ? colors.base200 : 'transparent',
            borderWidth: 1,
            borderColor: colors.border,
            opacity: disabledOpacity,
          },
          text: { color: colors.text },
        };

      case 'link':
        return {
          container: {
            backgroundColor: 'transparent',
            opacity: disabledOpacity,
          },
          text: {
            color: colors.primary,
            textDecorationLine: pressed ? 'underline' : 'none',
          },
        };

      case 'error':
        return {
          container: {
            backgroundColor: colors.error,
            opacity: opacity * disabledOpacity,
          },
          text: { color: colors.errorContent },
        };

      case 'success':
        return {
          container: {
            backgroundColor: colors.success,
            opacity: opacity * disabledOpacity,
          },
          text: { color: colors.successContent },
        };

      case 'warning':
        return {
          container: {
            backgroundColor: colors.warning,
            opacity: opacity * disabledOpacity,
          },
          text: { color: colors.warningContent },
        };

      case 'info':
        return {
          container: {
            backgroundColor: colors.info,
            opacity: opacity * disabledOpacity,
          },
          text: { color: colors.infoContent },
        };

      default:
        return {
          container: {
            backgroundColor: colors.primary,
            opacity: opacity * disabledOpacity,
          },
          text: { color: colors.primaryContent },
        };
    }
  };

  // Get shape styles
  const getShapeStyles = (): ViewStyle => {
    switch (shape) {
      case 'pill':
        return { borderRadius: config.height / 2 };
      case 'square':
        return {
          borderRadius: config.borderRadius,
          width: config.height,
          paddingHorizontal: 0,
        };
      case 'circle':
        return {
          borderRadius: config.height / 2,
          width: config.height,
          paddingHorizontal: 0,
        };
      default:
        return { borderRadius: config.borderRadius };
    }
  };

  // Determine text color for loading spinner
  const getSpinnerColor = (): string => {
    if (variant === 'ghost' || variant === 'outline' || variant === 'link') {
      return colors.text;
    }
    return colors.primaryContent;
  };

  return (
    <Pressable
      onPress={disabled || loading ? undefined : onPress}
      disabled={disabled || loading}
      {...props}
    >
      {({ pressed }) => {
        const variantStyles = getVariantStyles(pressed);
        const shapeStyles = getShapeStyles();

        return (
          <View
            style={[
              styles.container,
              {
                height: config.height,
                paddingHorizontal: config.paddingHorizontal,
              },
              shapeStyles,
              variantStyles.container,
              fullWidth && styles.fullWidth,
              style,
            ]}
          >
            {loading ? (
              <ActivityIndicator
                size="small"
                color={getSpinnerColor()}
              />
            ) : (
              <>
                {leftIcon && (
                  <View style={styles.iconLeft}>{leftIcon}</View>
                )}
                {children && !iconOnly && (
                  <Text
                    style={[
                      styles.text,
                      { fontSize: config.fontSize },
                      variantStyles.text,
                      textStyle as TextStyle,
                    ].filter(Boolean) as TextStyle[]}
                  >
                    {children}
                  </Text>
                )}
                {iconOnly && children}
                {rightIcon && (
                  <View style={styles.iconRight}>{rightIcon}</View>
                )}
              </>
            )}
          </View>
        );
      }}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullWidth: {
    width: '100%',
  },
  text: {
    fontFamily: fontFamilies.sans,
    fontWeight: '600',
    textAlign: 'center',
  },
  iconLeft: {
    marginRight: spacing[2],
  },
  iconRight: {
    marginLeft: spacing[2],
  },
});

// Convenience components
export function PrimaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button variant="primary" {...props} />;
}

export function SecondaryButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button variant="secondary" {...props} />;
}

export function GhostButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button variant="ghost" {...props} />;
}

export function OutlineButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button variant="outline" {...props} />;
}

export function LinkButton(props: Omit<ButtonProps, 'variant'>) {
  return <Button variant="link" {...props} />;
}

export function IconButton(props: Omit<ButtonProps, 'iconOnly'>) {
  return <Button iconOnly shape="circle" {...props} />;
}

export default Button;
