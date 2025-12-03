/**
 * Switch/Toggle Component - Boolean toggle
 *
 * Toggle switch for boolean settings.
 */

import React from 'react';
import {
  Switch as RNSwitch,
  View,
  Pressable,
  StyleSheet,
  ViewStyle,
  Platform,
} from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { spacing } from '@dibgifts/shared';

export interface SwitchProps {
  /** Current value */
  value: boolean;
  /** Change handler */
  onValueChange: (value: boolean) => void;
  /** Disabled state */
  disabled?: boolean;
  /** Label text */
  label?: string;
  /** Description text */
  description?: string;
  /** Label position */
  labelPosition?: 'left' | 'right';
  /** Custom colors */
  activeColor?: string;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function Switch({
  value,
  onValueChange,
  disabled = false,
  label,
  description,
  labelPosition = 'left',
  activeColor,
  style,
}: SwitchProps) {
  const colors = useThemeColors();
  const trackColor = {
    false: colors.base300,
    true: activeColor || colors.primary,
  };

  const switchComponent = (
    <RNSwitch
      value={value}
      onValueChange={disabled ? undefined : onValueChange}
      disabled={disabled}
      trackColor={trackColor}
      thumbColor={Platform.OS === 'android' ? colors.surface : undefined}
      ios_backgroundColor={colors.base300}
    />
  );

  if (!label && !description) {
    return switchComponent;
  }

  return (
    <Pressable
      onPress={() => !disabled && onValueChange(!value)}
      disabled={disabled}
      style={[
        styles.container,
        labelPosition === 'right' && styles.containerReverse,
        disabled && styles.disabled,
        style,
      ]}
    >
      {labelPosition === 'left' && (
        <View style={styles.labelContainer}>
          {label && (
            <Text variant="body" color={disabled ? 'disabled' : 'default'}>
              {label}
            </Text>
          )}
          {description && (
            <Text variant="bodySm" color="muted">
              {description}
            </Text>
          )}
        </View>
      )}

      {switchComponent}

      {labelPosition === 'right' && (
        <View style={styles.labelContainer}>
          {label && (
            <Text variant="body" color={disabled ? 'disabled' : 'default'}>
              {label}
            </Text>
          )}
          {description && (
            <Text variant="bodySm" color="muted">
              {description}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

// Checkbox Component
export interface CheckboxProps {
  /** Current value */
  checked: boolean;
  /** Change handler */
  onCheckedChange: (checked: boolean) => void;
  /** Disabled state */
  disabled?: boolean;
  /** Label text */
  label?: string;
  /** Description text */
  description?: string;
  /** Indeterminate state */
  indeterminate?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function Checkbox({
  checked,
  onCheckedChange,
  disabled = false,
  label,
  description,
  indeterminate = false,
  style,
}: CheckboxProps) {
  const colors = useThemeColors();

  const getCheckboxStyle = (): ViewStyle => {
    if (checked || indeterminate) {
      return {
        backgroundColor: colors.primary,
        borderColor: colors.primary,
      };
    }
    return {
      backgroundColor: 'transparent',
      borderColor: colors.border,
    };
  };

  return (
    <Pressable
      onPress={() => !disabled && onCheckedChange(!checked)}
      disabled={disabled}
      style={[styles.checkboxContainer, disabled && styles.disabled, style]}
    >
      <View style={[styles.checkbox, getCheckboxStyle()]}>
        {checked && (
          <Text style={{ color: colors.primaryContent, fontSize: 12 }}>✓</Text>
        )}
        {indeterminate && !checked && (
          <View style={[styles.indeterminate, { backgroundColor: colors.primaryContent }]} />
        )}
      </View>

      {(label || description) && (
        <View style={styles.checkboxLabel}>
          {label && (
            <Text variant="body" color={disabled ? 'disabled' : 'default'}>
              {label}
            </Text>
          )}
          {description && (
            <Text variant="bodySm" color="muted">
              {description}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

// Radio Button
export interface RadioProps {
  /** Current value */
  selected: boolean;
  /** Change handler */
  onSelect: () => void;
  /** Disabled state */
  disabled?: boolean;
  /** Label text */
  label?: string;
  /** Description text */
  description?: string;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function Radio({
  selected,
  onSelect,
  disabled = false,
  label,
  description,
  style,
}: RadioProps) {
  const colors = useThemeColors();

  return (
    <Pressable
      onPress={() => !disabled && onSelect()}
      disabled={disabled}
      style={[styles.checkboxContainer, disabled && styles.disabled, style]}
    >
      <View
        style={[
          styles.radio,
          {
            borderColor: selected ? colors.primary : colors.border,
          },
        ]}
      >
        {selected && (
          <View
            style={[
              styles.radioInner,
              { backgroundColor: colors.primary },
            ]}
          />
        )}
      </View>

      {(label || description) && (
        <View style={styles.checkboxLabel}>
          {label && (
            <Text variant="body" color={disabled ? 'disabled' : 'default'}>
              {label}
            </Text>
          )}
          {description && (
            <Text variant="bodySm" color="muted">
              {description}
            </Text>
          )}
        </View>
      )}
    </Pressable>
  );
}

// Radio Group
export interface RadioGroupProps<T> {
  /** Current value */
  value: T;
  /** Change handler */
  onValueChange: (value: T) => void;
  /** Options */
  options: Array<{
    value: T;
    label: string;
    description?: string;
    disabled?: boolean;
  }>;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function RadioGroup<T>({
  value,
  onValueChange,
  options,
  style,
}: RadioGroupProps<T>) {
  return (
    <View style={[styles.radioGroup, style]}>
      {options.map((option, index) => (
        <Radio
          key={index}
          selected={value === option.value}
          onSelect={() => onValueChange(option.value)}
          label={option.label}
          description={option.description}
          disabled={option.disabled}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing[2],
  },
  containerReverse: {
    flexDirection: 'row-reverse',
    justifyContent: 'flex-end',
    gap: spacing[3],
  },
  labelContainer: {
    flex: 1,
    gap: spacing[0.5],
  },
  disabled: {
    opacity: 0.5,
  },
  checkboxContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: spacing[2],
  },
  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxLabel: {
    flex: 1,
    marginLeft: spacing[3],
    gap: spacing[0.5],
  },
  indeterminate: {
    width: 10,
    height: 2,
    borderRadius: 1,
  },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  radioGroup: {
    gap: spacing[1],
  },
});

export default Switch;
