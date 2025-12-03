/**
 * BottomSheet Component - Modal from bottom
 *
 * A bottom sheet modal component for actions and content.
 */

import React, { useCallback, useEffect, useRef } from 'react';
import {
  View,
  Modal,
  Pressable,
  StyleSheet,
  Animated,
  PanResponder,
  Dimensions,
  ViewStyle,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { spacing, borderRadius } from '@dibgifts/shared';

const { height: SCREEN_HEIGHT } = Dimensions.get('window');

export interface BottomSheetProps {
  /** Whether the sheet is visible */
  visible: boolean;
  /** Callback when sheet is closed */
  onClose: () => void;
  /** Title */
  title?: string;
  /** Subtitle */
  subtitle?: string;
  /** Content */
  children?: React.ReactNode;
  /** Height as percentage of screen (0-1) */
  height?: number;
  /** Show drag handle */
  showHandle?: boolean;
  /** Close on backdrop press */
  closeOnBackdrop?: boolean;
  /** Enable drag to dismiss */
  dragToDismiss?: boolean;
  /** Custom styles */
  style?: ViewStyle | ViewStyle[];
}

export function BottomSheet({
  visible,
  onClose,
  title,
  subtitle,
  children,
  height = 0.5,
  showHandle = true,
  closeOnBackdrop = true,
  dragToDismiss = true,
  style,
}: BottomSheetProps) {
  const colors = useThemeColors();
  const translateY = useRef(new Animated.Value(SCREEN_HEIGHT)).current;
  const sheetHeight = SCREEN_HEIGHT * height;

  useEffect(() => {
    if (visible) {
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 20,
        stiffness: 150,
      }).start();
    } else {
      Animated.timing(translateY, {
        toValue: SCREEN_HEIGHT,
        duration: 250,
        useNativeDriver: true,
      }).start();
    }
  }, [visible, translateY]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => dragToDismiss,
      onMoveShouldSetPanResponder: (_, gestureState) =>
        dragToDismiss && Math.abs(gestureState.dy) > 5,
      onPanResponderMove: (_, gestureState) => {
        if (gestureState.dy > 0) {
          translateY.setValue(gestureState.dy);
        }
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dy > sheetHeight * 0.3 || gestureState.vy > 0.5) {
          onClose();
        } else {
          Animated.spring(translateY, {
            toValue: 0,
            useNativeDriver: true,
          }).start();
        }
      },
    })
  ).current;

  const handleBackdropPress = useCallback(() => {
    if (closeOnBackdrop) {
      onClose();
    }
  }, [closeOnBackdrop, onClose]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <Pressable style={styles.backdrop} onPress={handleBackdropPress} />

        <Animated.View
          style={[
            styles.sheet,
            {
              height: sheetHeight,
              backgroundColor: colors.surface,
              transform: [{ translateY }],
            },
            style,
          ]}
          {...panResponder.panHandlers}
        >
          {showHandle && (
            <View style={styles.handleContainer}>
              <View style={[styles.handle, { backgroundColor: colors.border }]} />
            </View>
          )}

          {(title || subtitle) && (
            <View style={styles.header}>
              {title && <Text variant="h5">{title}</Text>}
              {subtitle && (
                <Text variant="bodySm" color="muted">
                  {subtitle}
                </Text>
              )}
            </View>
          )}

          <View style={styles.content}>{children}</View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// Action Sheet variant with predefined actions
export interface ActionSheetAction {
  label: string;
  onPress: () => void;
  destructive?: boolean;
  disabled?: boolean;
  icon?: React.ReactNode;
}

export interface ActionSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  message?: string;
  actions: ActionSheetAction[];
  cancelLabel?: string;
}

export function ActionSheet({
  visible,
  onClose,
  title,
  message,
  actions,
  cancelLabel = 'Cancel',
}: ActionSheetProps) {
  const colors = useThemeColors();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      height={0.4}
      showHandle={false}
    >
      {(title || message) && (
        <View style={styles.actionSheetHeader}>
          {title && (
            <Text variant="h6" center>
              {title}
            </Text>
          )}
          {message && (
            <Text variant="bodySm" color="muted" center>
              {message}
            </Text>
          )}
        </View>
      )}

      <View style={styles.actionSheetActions}>
        {actions.map((action, index) => (
          <Pressable
            key={index}
            style={({ pressed }) => [
              styles.actionSheetButton,
              { backgroundColor: pressed ? colors.base200 : 'transparent' },
              action.disabled && { opacity: 0.5 },
            ]}
            onPress={() => {
              action.onPress();
              onClose();
            }}
            disabled={action.disabled}
          >
            {action.icon && (
              <View style={styles.actionIcon}>{action.icon}</View>
            )}
            <Text
              variant="body"
              color={action.destructive ? 'error' : 'default'}
            >
              {action.label}
            </Text>
          </Pressable>
        ))}
      </View>

      <View style={[styles.cancelSection, { borderTopColor: colors.border }]}>
        <Pressable
          style={({ pressed }) => [
            styles.actionSheetButton,
            { backgroundColor: pressed ? colors.base200 : 'transparent' },
          ]}
          onPress={onClose}
        >
          <Text variant="body" weight="semibold">
            {cancelLabel}
          </Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  sheet: {
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    overflow: 'hidden',
  },
  handleContainer: {
    alignItems: 'center',
    paddingVertical: spacing[2],
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  header: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[3],
    gap: spacing[1],
  },
  content: {
    flex: 1,
    paddingHorizontal: spacing[4],
  },
  actionSheetHeader: {
    paddingVertical: spacing[4],
    gap: spacing[1],
  },
  actionSheetActions: {
    flex: 1,
  },
  actionSheetButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing[4],
    paddingHorizontal: spacing[4],
  },
  actionIcon: {
    marginRight: spacing[3],
  },
  cancelSection: {
    borderTopWidth: 1,
    marginTop: spacing[2],
  },
});

export default BottomSheet;
