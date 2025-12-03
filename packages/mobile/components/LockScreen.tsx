import { StyleSheet, TouchableOpacity, View as RNView } from 'react-native';
import { Text, View } from './Themed';
import { useColorScheme } from './useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { useBiometricAuth } from '@/lib/BiometricContext';
import { useEffect } from 'react';

export function LockScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
      <View style={styles.content}>
        <View style={[styles.iconContainer, { backgroundColor: colors.tint + '15' }]}>
          <FontAwesome name={iconName as any} size={64} color={colors.tint} />
        </View>

        <Text style={styles.title}>Dibgifts is Locked</Text>
        <Text style={[styles.subtitle, { color: colors.text + '70' }]}>
          Use {biometricType || 'biometrics'} to unlock
        </Text>

        <TouchableOpacity
          style={[styles.unlockButton, { backgroundColor: colors.tint }]}
          onPress={handleUnlock}
          activeOpacity={0.8}
        >
          <FontAwesome name={iconName as any} size={20} color="#fff" />
          <Text style={styles.unlockButtonText}>Unlock with {biometricType || 'Biometrics'}</Text>
        </TouchableOpacity>
      </View>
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
    padding: 32,
  },
  iconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 32,
  },
  unlockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 16,
    borderRadius: 12,
  },
  unlockButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
