/**
 * Input Component - Themed text input with variants
 *
 * A comprehensive text input component matching the web app design system.
 * Supports multiple variants, sizes, states, and icons.
 */

import React, { useState, forwardRef } from 'react';
import {
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
  TextStyle,
  StyleSheet,
  Pressable,
} from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { fontFamilies, fontSizes } from '@/constants/Typography';
import { spacing, borderRadius } from '@dibgifts/shared';

// Input variants
export type InputVariant = 'default' | 'filled' | 'ghost';

// Input sizes
export type InputSize = 'sm' | 'md' | 'lg';

// Input states
export type InputState = 'default' | 'error' | 'success' | 'warning';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  /** Visual variant */
  variant?: InputVariant;
  /** Size variant */
  size?: InputSize;
  /** Input state */
  state?: InputState;
  /** Label text */
  label?: string;
  /** Helper/error text */
  helperText?: string;
  /** Left icon/element */
  leftElement?: React.ReactNode;
  /** Right icon/element */
  rightElement?: React.ReactNode;
  /** Disabled state */
  disabled?: boolean;
  /** Full width input */
  fullWidth?: boolean;
  /** Container style */
  containerStyle?: ViewStyle | ViewStyle[];
  /** Input style override */
  style?: TextStyle | TextStyle[];
}

// Size configurations
const sizeConfig = {
  sm: {
    height: 32,
    paddingHorizontal: spacing[3],
    fontSize: fontSizes.sm,
    borderRadius: borderRadius.DEFAULT,
  },
  md: {
    height: 40,
    paddingHorizontal: spacing[3],
    fontSize: fontSizes.base,
    borderRadius: borderRadius.DEFAULT,
  },
  lg: {
    height: 48,
    paddingHorizontal: spacing[4],
    fontSize: fontSizes.lg,
    borderRadius: borderRadius.md,
  },
};

export const Input = forwardRef<TextInput, InputProps>(({
  variant = 'default',
  size = 'md',
  state = 'default',
  label,
  helperText,
  leftElement,
  rightElement,
  disabled = false,
  fullWidth = true,
  containerStyle,
  style,
  onFocus,
  onBlur,
  ...props
}, ref) => {
  const colors = useThemeColors();
  const [isFocused, setIsFocused] = useState(false);
  const config = sizeConfig[size];

  // Handle focus state
  const handleFocus = (e: any) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const handleBlur = (e: any) => {
    setIsFocused(false);
    onBlur?.(e);
  };

  // Get variant styles
  const getVariantStyles = (): ViewStyle => {
    switch (variant) {
      case 'filled':
        return {
          backgroundColor: colors.base200,
          borderWidth: 0,
        };
      case 'ghost':
        return {
          backgroundColor: 'transparent',
          borderWidth: 0,
        };
      default:
        return {
          backgroundColor: colors.input,
          borderWidth: 1,
          borderColor: colors.inputBorder,
        };
    }
  };

  // Get state border color
  const getStateBorderColor = (): string | undefined => {
    if (isFocused) {
      switch (state) {
        case 'error':
          return colors.error;
        case 'success':
          return colors.success;
        case 'warning':
          return colors.warning;
        default:
          return colors.inputFocus;
      }
    }

    switch (state) {
      case 'error':
        return colors.error;
      case 'success':
        return colors.success;
      case 'warning':
        return colors.warning;
      default:
        return undefined;
    }
  };

  // Get helper text color
  const getHelperTextColor = (): 'muted' | 'error' | 'success' | 'warning' => {
    switch (state) {
      case 'error':
        return 'error';
      case 'success':
        return 'success';
      case 'warning':
        return 'warning';
      default:
        return 'muted';
    }
  };

  const stateBorderColor = getStateBorderColor();
  const variantStyles = getVariantStyles();

  const inputContainerStyle: ViewStyle = {
    ...variantStyles,
    height: config.height,
    borderRadius: config.borderRadius,
    ...(stateBorderColor && { borderColor: stateBorderColor, borderWidth: 1 }),
    ...(disabled && { opacity: 0.5 }),
  };

  return (
    <View style={[fullWidth && styles.fullWidth, containerStyle]}>
      {label && (
        <Text
          variant="label"
          color={disabled ? 'disabled' : 'default'}
          style={styles.label}
        >
          {label}
        </Text>
      )}

      <View style={[styles.inputContainer, inputContainerStyle]}>
        {leftElement && (
          <View style={styles.leftElement}>{leftElement}</View>
        )}

        <TextInput
          ref={ref}
          style={[
            styles.input,
            {
              fontSize: config.fontSize,
              color: disabled ? colors.textDisabled : colors.text,
              paddingHorizontal: leftElement || rightElement ? spacing[2] : config.paddingHorizontal,
            },
            style,
          ]}
          placeholderTextColor={colors.textHint}
          editable={!disabled}
          onFocus={handleFocus}
          onBlur={handleBlur}
          {...props}
        />

        {rightElement && (
          <View style={styles.rightElement}>{rightElement}</View>
        )}
      </View>

      {helperText && (
        <Text
          variant="caption"
          color={getHelperTextColor()}
          style={styles.helperText}
        >
          {helperText}
        </Text>
      )}
    </View>
  );
});

Input.displayName = 'Input';

// Password input variant
export interface PasswordInputProps extends Omit<InputProps, 'secureTextEntry'> {
  /** Custom show/hide icon */
  showIcon?: React.ReactNode;
  hideIcon?: React.ReactNode;
}

export const PasswordInput = forwardRef<TextInput, PasswordInputProps>(({
  showIcon,
  hideIcon,
  ...props
}, ref) => {
  const [showPassword, setShowPassword] = useState(false);
  const colors = useThemeColors();

  return (
    <Input
      ref={ref}
      secureTextEntry={!showPassword}
      rightElement={
        <Pressable
          onPress={() => setShowPassword(!showPassword)}
          style={styles.passwordToggle}
        >
          <Text color="muted" size="sm">
            {showPassword ? 'Hide' : 'Show'}
          </Text>
        </Pressable>
      }
      {...props}
    />
  );
});

PasswordInput.displayName = 'PasswordInput';

// Search input variant
export interface SearchInputProps extends InputProps {
  /** onClear callback */
  onClear?: () => void;
}

export const SearchInput = forwardRef<TextInput, SearchInputProps>(({
  onClear,
  value,
  ...props
}, ref) => {
  const colors = useThemeColors();

  return (
    <Input
      ref={ref}
      value={value}
      placeholder="Search..."
      returnKeyType="search"
      autoCapitalize="none"
      autoCorrect={false}
      rightElement={
        value && onClear ? (
          <Pressable onPress={onClear} style={styles.clearButton}>
            <Text color="muted" size="xs">✕</Text>
          </Pressable>
        ) : undefined
      }
      {...props}
    />
  );
});

SearchInput.displayName = 'SearchInput';

const styles = StyleSheet.create({
  fullWidth: {
    width: '100%',
  },
  label: {
    marginBottom: spacing[1],
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    overflow: 'hidden',
  },
  input: {
    flex: 1,
    fontFamily: fontFamilies.sans,
    paddingVertical: 0, // Let height control vertical size
  },
  leftElement: {
    paddingLeft: spacing[3],
  },
  rightElement: {
    paddingRight: spacing[3],
  },
  helperText: {
    marginTop: spacing[1],
  },
  passwordToggle: {
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
  },
  clearButton: {
    padding: spacing[1],
  },
});

export default Input;
