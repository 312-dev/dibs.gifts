/**
 * PriceInput Component - Currency input field
 *
 * Specialized input for entering prices/monetary values.
 */

import React, { useState, useCallback } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  ViewStyle,
  Pressable,
} from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { fontFamilies, fontSizes } from '@/constants/Typography';
import { spacing, borderRadius } from '@dibgifts/shared';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';

const currencySymbols: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'C$',
  AUD: 'A$',
};

export interface PriceInputProps {
  /** Current value in cents */
  value: number;
  /** Change handler (value in cents) */
  onChangeValue: (value: number) => void;
  /** Currency code */
  currency?: CurrencyCode;
  /** Placeholder text */
  placeholder?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Label text */
  label?: string;
  /** Helper text */
  helperText?: string;
  /** Error state */
  error?: boolean;
  /** Large display mode */
  large?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function PriceInput({
  value,
  onChangeValue,
  currency = 'USD',
  placeholder = '0.00',
  disabled = false,
  label,
  helperText,
  error = false,
  large = false,
  style,
}: PriceInputProps) {
  const colors = useThemeColors();
  const [isFocused, setIsFocused] = useState(false);
  const [displayValue, setDisplayValue] = useState(
    value > 0 ? (value / 100).toFixed(2) : ''
  );

  const handleChangeText = useCallback((text: string) => {
    // Remove non-numeric characters except decimal
    const cleaned = text.replace(/[^0-9.]/g, '');

    // Only allow one decimal point
    const parts = cleaned.split('.');
    let formatted = parts[0];
    if (parts.length > 1) {
      formatted += '.' + parts[1].slice(0, 2); // Max 2 decimal places
    }

    setDisplayValue(formatted);

    // Convert to cents
    const numericValue = parseFloat(formatted) || 0;
    const cents = Math.round(numericValue * 100);
    onChangeValue(cents);
  }, [onChangeValue]);

  const handleBlur = useCallback(() => {
    setIsFocused(false);
    // Format on blur
    if (displayValue) {
      const numericValue = parseFloat(displayValue) || 0;
      setDisplayValue(numericValue.toFixed(2));
    }
  }, [displayValue]);

  const symbol = currencySymbols[currency];

  return (
    <View style={[styles.container, style]}>
      {label && (
        <Text variant="label" style={styles.label}>
          {label}
        </Text>
      )}

      <View
        style={[
          styles.inputContainer,
          large && styles.inputContainerLarge,
          {
            backgroundColor: colors.input,
            borderColor: error
              ? colors.error
              : isFocused
                ? colors.inputFocus
                : colors.inputBorder,
          },
          disabled && styles.disabled,
        ]}
      >
        <Text
          variant={large ? 'h3' : 'body'}
          color={disabled ? 'disabled' : 'muted'}
          style={styles.currencySymbol}
        >
          {symbol}
        </Text>

        <TextInput
          value={displayValue}
          onChangeText={handleChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          placeholder={placeholder}
          placeholderTextColor={colors.textHint}
          keyboardType="decimal-pad"
          editable={!disabled}
          style={[
            styles.input,
            large && styles.inputLarge,
            {
              color: disabled ? colors.textDisabled : colors.text,
            },
          ]}
        />
      </View>

      {helperText && (
        <Text
          variant="caption"
          color={error ? 'error' : 'muted'}
          style={styles.helperText}
        >
          {helperText}
        </Text>
      )}
    </View>
  );
}

// Quick Amount Buttons
export interface QuickAmountProps {
  amounts: number[]; // in cents
  onSelect: (amount: number) => void;
  currency?: CurrencyCode;
}

export function QuickAmounts({ amounts, onSelect, currency = 'USD' }: QuickAmountProps) {
  const colors = useThemeColors();
  const symbol = currencySymbols[currency];

  return (
    <View style={styles.quickAmounts}>
      {amounts.map((amount) => (
        <Pressable
          key={amount}
          onPress={() => onSelect(amount)}
          style={({ pressed }) => [
            styles.quickAmount,
            {
              backgroundColor: pressed ? colors.base300 : colors.base200,
            },
          ]}
        >
          <Text variant="bodySm">
            {symbol}
            {(amount / 100).toFixed(0)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

// Price Display (read-only formatted price)
export interface PriceDisplayProps {
  /** Value in cents */
  value: number;
  /** Currency code */
  currency?: CurrencyCode;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
  /** Strikethrough (for original prices) */
  strikethrough?: boolean;
  /** Custom color */
  color?: 'default' | 'muted' | 'success' | 'error';
}

export function PriceDisplay({
  value,
  currency = 'USD',
  size = 'md',
  strikethrough = false,
  color = 'default',
}: PriceDisplayProps) {
  const symbol = currencySymbols[currency];
  const formattedValue = (value / 100).toFixed(2);

  const variant = size === 'sm' ? 'bodySm' : size === 'lg' ? 'h4' : 'body';

  return (
    <Text
      variant={variant}
      color={color}
      strikethrough={strikethrough}
    >
      {symbol}
      {formattedValue}
    </Text>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  label: {
    marginBottom: spacing[1],
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 48,
    borderWidth: 1,
    borderRadius: borderRadius.DEFAULT,
    paddingHorizontal: spacing[3],
  },
  inputContainerLarge: {
    height: 64,
    paddingHorizontal: spacing[4],
  },
  currencySymbol: {
    marginRight: spacing[1],
  },
  input: {
    flex: 1,
    fontFamily: fontFamilies.sans,
    fontSize: fontSizes.base,
    paddingVertical: 0,
  },
  inputLarge: {
    fontSize: fontSizes['2xl'],
    fontWeight: '600',
  },
  disabled: {
    opacity: 0.5,
  },
  helperText: {
    marginTop: spacing[1],
  },
  quickAmounts: {
    flexDirection: 'row',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  quickAmount: {
    paddingVertical: spacing[2],
    paddingHorizontal: spacing[3],
    borderRadius: borderRadius.DEFAULT,
  },
});

export default PriceInput;
