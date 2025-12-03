/**
 * Text Component - Themed text with typography variants
 *
 * A comprehensive text component that supports all typography styles
 * from the design system with theme-aware colors.
 */

import React from 'react';
import {
  Text as RNText,
  TextProps as RNTextProps,
  StyleSheet,
  TextStyle,
} from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import {
  textStyles,
  fontFamilies,
  fontSizes,
  fontWeights,
  type TextStyleKey,
  type FontSize,
  type FontWeight,
} from '@/constants/Typography';

// Color variants
type ColorVariant =
  | 'default'
  | 'muted'
  | 'hint'
  | 'disabled'
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'info'
  | 'success'
  | 'warning'
  | 'error';

export interface TextProps extends Omit<RNTextProps, 'style'> {
  /** Pre-defined text style variant */
  variant?: TextStyleKey;
  /** Custom font size */
  size?: FontSize;
  /** Font weight */
  weight?: FontWeight;
  /** Text color variant */
  color?: ColorVariant;
  /** Custom color override */
  customColor?: string;
  /** Center text */
  center?: boolean;
  /** Right-align text */
  right?: boolean;
  /** Use heading font (Poppins) */
  heading?: boolean;
  /** Use mono font */
  mono?: boolean;
  /** Uppercase text */
  uppercase?: boolean;
  /** Strikethrough */
  strikethrough?: boolean;
  /** Underline */
  underline?: boolean;
  /** Italic */
  italic?: boolean;
  /** Additional styles */
  style?: TextStyle | TextStyle[];
  /** Children */
  children?: React.ReactNode;
}

export function Text({
  variant = 'body',
  size,
  weight,
  color = 'default',
  customColor,
  center,
  right,
  heading,
  mono,
  uppercase,
  strikethrough,
  underline,
  italic,
  style,
  children,
  ...props
}: TextProps) {
  const colors = useThemeColors();

  // Get base style from variant
  const baseStyle = textStyles[variant];

  // Determine text color
  const getTextColor = (): string => {
    if (customColor) return customColor;

    switch (color) {
      case 'muted':
        return colors.textMuted;
      case 'hint':
        return colors.textHint;
      case 'disabled':
        return colors.textDisabled;
      case 'primary':
        return colors.primary;
      case 'secondary':
        return colors.secondary;
      case 'accent':
        return colors.accent;
      case 'info':
        return colors.info;
      case 'success':
        return colors.success;
      case 'warning':
        return colors.warning;
      case 'error':
        return colors.error;
      default:
        return colors.text;
    }
  };

  // Build computed styles
  const computedStyle: TextStyle = {
    ...baseStyle,
    color: getTextColor(),
  };

  // Override font size if provided
  if (size) {
    computedStyle.fontSize = fontSizes[size];
    // Recalculate line height based on new size
    computedStyle.lineHeight = fontSizes[size] * 1.5;
  }

  // Override font weight if provided
  if (weight) {
    computedStyle.fontWeight = fontWeights[weight];
  }

  // Override font family if heading or mono
  if (heading) {
    computedStyle.fontFamily = fontFamilies.heading;
  } else if (mono) {
    computedStyle.fontFamily = fontFamilies.mono;
  }

  // Text alignment
  if (center) {
    computedStyle.textAlign = 'center';
  } else if (right) {
    computedStyle.textAlign = 'right';
  }

  // Text transforms
  if (uppercase) {
    computedStyle.textTransform = 'uppercase';
  }

  // Text decorations
  if (strikethrough && underline) {
    computedStyle.textDecorationLine = 'underline line-through';
  } else if (strikethrough) {
    computedStyle.textDecorationLine = 'line-through';
  } else if (underline) {
    computedStyle.textDecorationLine = 'underline';
  }

  // Font style
  if (italic) {
    computedStyle.fontStyle = 'italic';
  }

  return (
    <RNText style={[computedStyle, style]} {...props}>
      {children}
    </RNText>
  );
}

// Convenience components for common text styles
export function Heading1(props: Omit<TextProps, 'variant'>) {
  return <Text variant="h1" {...props} />;
}

export function Heading2(props: Omit<TextProps, 'variant'>) {
  return <Text variant="h2" {...props} />;
}

export function Heading3(props: Omit<TextProps, 'variant'>) {
  return <Text variant="h3" {...props} />;
}

export function Heading4(props: Omit<TextProps, 'variant'>) {
  return <Text variant="h4" {...props} />;
}

export function Heading5(props: Omit<TextProps, 'variant'>) {
  return <Text variant="h5" {...props} />;
}

export function Heading6(props: Omit<TextProps, 'variant'>) {
  return <Text variant="h6" {...props} />;
}

export function BodyText(props: Omit<TextProps, 'variant'>) {
  return <Text variant="body" {...props} />;
}

export function Caption(props: Omit<TextProps, 'variant'>) {
  return <Text variant="caption" {...props} />;
}

export function Label(props: Omit<TextProps, 'variant'>) {
  return <Text variant="label" {...props} />;
}

export function Code(props: Omit<TextProps, 'variant'>) {
  return <Text variant="code" {...props} />;
}

export default Text;
