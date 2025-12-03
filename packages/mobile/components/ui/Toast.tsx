/**
 * Toast Component - Notification messages
 *
 * Toast notifications for feedback and alerts.
 */

import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import {
  View,
  Animated,
  StyleSheet,
  Pressable,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text } from './Text';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

// Toast types
export type ToastType = 'info' | 'success' | 'warning' | 'error';

export interface ToastConfig {
  id: string;
  message: string;
  type: ToastType;
  duration: number;
  action?: {
    label: string;
    onPress: () => void;
  };
}

// Toast Context
interface ToastContextValue {
  show: (message: string, options?: Partial<Omit<ToastConfig, 'id' | 'message'>>) => void;
  success: (message: string, options?: Partial<Omit<ToastConfig, 'id' | 'message' | 'type'>>) => void;
  error: (message: string, options?: Partial<Omit<ToastConfig, 'id' | 'message' | 'type'>>) => void;
  warning: (message: string, options?: Partial<Omit<ToastConfig, 'id' | 'message' | 'type'>>) => void;
  info: (message: string, options?: Partial<Omit<ToastConfig, 'id' | 'message' | 'type'>>) => void;
  hide: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}

// Individual Toast component
interface ToastItemProps {
  config: ToastConfig;
  onHide: (id: string) => void;
}

function ToastItem({ config, onHide }: ToastItemProps) {
  const colors = useThemeColors();
  const translateY = useRef(new Animated.Value(-100)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Animate in
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 15,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start();

    // Auto hide
    const timer = setTimeout(() => {
      hideToast();
    }, config.duration);

    return () => clearTimeout(timer);
  }, []);

  const hideToast = useCallback(() => {
    Animated.parallel([
      Animated.timing(translateY, {
        toValue: -100,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => onHide(config.id));
  }, [config.id, onHide, translateY, opacity]);

  const getTypeStyles = (): { bg: string; text: string } => {
    switch (config.type) {
      case 'success':
        return { bg: colors.success, text: colors.successContent };
      case 'error':
        return { bg: colors.error, text: colors.errorContent };
      case 'warning':
        return { bg: colors.warning, text: colors.warningContent };
      default:
        return { bg: colors.info, text: colors.infoContent };
    }
  };

  const typeStyles = getTypeStyles();

  return (
    <Animated.View
      style={[
        styles.toast,
        {
          backgroundColor: typeStyles.bg,
          transform: [{ translateY }],
          opacity,
        },
      ]}
    >
      <Pressable onPress={hideToast} style={styles.toastContent}>
        <Text style={{ color: typeStyles.text, flex: 1 }}>{config.message}</Text>
        {config.action && (
          <Pressable
            onPress={() => {
              config.action?.onPress();
              hideToast();
            }}
            style={styles.actionButton}
          >
            <Text style={{ color: typeStyles.text }} weight="bold">
              {config.action.label}
            </Text>
          </Pressable>
        )}
      </Pressable>
    </Animated.View>
  );
}

// Toast Provider
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastConfig[]>([]);
  const insets = useSafeAreaInsets();

  const show = useCallback((message: string, options?: Partial<Omit<ToastConfig, 'id' | 'message'>>) => {
    const id = Date.now().toString();
    const toast: ToastConfig = {
      id,
      message,
      type: options?.type || 'info',
      duration: options?.duration || 3000,
      action: options?.action,
    };
    setToasts((prev) => [...prev, toast]);
  }, []);

  const hide = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const success = useCallback((message: string, options?: Partial<Omit<ToastConfig, 'id' | 'message' | 'type'>>) => {
    show(message, { ...options, type: 'success' });
  }, [show]);

  const error = useCallback((message: string, options?: Partial<Omit<ToastConfig, 'id' | 'message' | 'type'>>) => {
    show(message, { ...options, type: 'error' });
  }, [show]);

  const warning = useCallback((message: string, options?: Partial<Omit<ToastConfig, 'id' | 'message' | 'type'>>) => {
    show(message, { ...options, type: 'warning' });
  }, [show]);

  const info = useCallback((message: string, options?: Partial<Omit<ToastConfig, 'id' | 'message' | 'type'>>) => {
    show(message, { ...options, type: 'info' });
  }, [show]);

  return (
    <ToastContext.Provider value={{ show, success, error, warning, info, hide }}>
      {children}
      <View style={[styles.container, { top: insets.top + spacing[2] }]} pointerEvents="box-none">
        {toasts.map((toast) => (
          <ToastItem key={toast.id} config={toast} onHide={hide} />
        ))}
      </View>
    </ToastContext.Provider>
  );
}

// Alert component (inline, non-dismissible)
export type AlertType = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  type?: AlertType;
  title?: string;
  message: string;
  icon?: React.ReactNode;
  action?: {
    label: string;
    onPress: () => void;
  };
  style?: ViewStyle | ViewStyle[];
}

export function Alert({
  type = 'info',
  title,
  message,
  icon,
  action,
  style,
}: AlertProps) {
  const colors = useThemeColors();

  const getTypeStyles = () => {
    switch (type) {
      case 'success':
        return { bg: colors.success + '15', border: colors.success, text: colors.success };
      case 'error':
        return { bg: colors.error + '15', border: colors.error, text: colors.error };
      case 'warning':
        return { bg: colors.warning + '15', border: colors.warning, text: colors.warning };
      default:
        return { bg: colors.info + '15', border: colors.info, text: colors.info };
    }
  };

  const typeStyles = getTypeStyles();

  return (
    <View
      style={[
        styles.alert,
        {
          backgroundColor: typeStyles.bg,
          borderLeftColor: typeStyles.border,
        },
        style,
      ]}
    >
      {icon && <View style={styles.alertIcon}>{icon}</View>}
      <View style={styles.alertContent}>
        {title && (
          <Text variant="label" style={{ color: typeStyles.text }}>
            {title}
          </Text>
        )}
        <Text variant="bodySm" color="muted">
          {message}
        </Text>
      </View>
      {action && (
        <Pressable onPress={action.onPress} style={styles.alertAction}>
          <Text variant="label" color="primary">
            {action.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: spacing[4],
    right: spacing[4],
    zIndex: 9999,
  },
  toast: {
    marginBottom: spacing[2],
    borderRadius: borderRadius.md,
    ...shadows.lg,
  },
  toastContent: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[4],
  },
  actionButton: {
    marginLeft: spacing[3],
    paddingVertical: spacing[1],
    paddingHorizontal: spacing[2],
  },
  alert: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing[4],
    borderRadius: borderRadius.DEFAULT,
    borderLeftWidth: 4,
  },
  alertIcon: {
    marginRight: spacing[3],
  },
  alertContent: {
    flex: 1,
    gap: spacing[1],
  },
  alertAction: {
    marginLeft: spacing[3],
  },
});

export default ToastProvider;
