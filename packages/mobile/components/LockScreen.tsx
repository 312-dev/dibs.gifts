import { StyleSheet, Pressable, View as RNView } from 'react-native';
import { Text, Icon, Button } from './ui';
import { useThemeColors } from '@/hooks/useThemeColors';
import { useBiometricAuth } from '@/lib/BiometricContext';
import { useEffect } from 'react';
import { spacing, borderRadius } from '@dibgifts/shared';

export function LockScreen() {
  const colors = useThemeColors();
  const { authenticate, biometricType, isAuthenticated, isEnabled, isLoading } = useBiometricAuth();

  // Auto-authenticate when the lock screen appears
  useEffect(() => {
    if (isEnabled && !isAuthenticated && !isLoading) {
      authenticate();
    }
  }, [isEnabled, isAuthenticated, isLoading, authenticate]);

  // Don't show lock screen if not needed
  if (isLoading || !isEnabled || isAuthenticated) {
    return null;
  }

  const handleUnlock = async () => {
    await authenticate();
  };

  const iconName = biometricType === 'Face ID' ? 'user-circle' : 'fingerprint';

  return (
    <RNView style={[styles.container, { backgroundColor: colors.background }]}>
      <RNView style={styles.content}>
        <RNView style={[styles.iconContainer, { backgroundColor: colors.primary + '15' }]}>
          <Icon name={iconName as any} size="xl" customColor={colors.primary} style={{ transform: [{ scale: 2.5 }] }} />
        </RNView>

        <Text variant="h1" style={styles.title}>Dibgifts is Locked</Text>
        <Text variant="body" color="muted" style={styles.subtitle}>
          Use {biometricType || 'biometrics'} to unlock
        </Text>

        <Pressable
          style={[styles.unlockButton, { backgroundColor: colors.primary }]}
          onPress={handleUnlock}
        >
          <Icon name={iconName as any} size="md" customColor="#fff" />
          <Text variant="body" weight="semibold" style={styles.unlockButtonText}>
            Unlock with {biometricType || 'Biometrics'}
          </Text>
        </Pressable>
      </RNView>
    </RNView>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 9999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  content: {
    alignItems: 'center',
    padding: spacing[8],
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  title: {
    marginBottom: spacing[2],
  },
  subtitle: {
    marginBottom: spacing[8],
  },
  unlockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[4],
    borderRadius: borderRadius.lg,
  },
  unlockButtonText: {
    color: '#fff',
  },
});
