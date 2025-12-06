/**
 * Settings Screen - App settings and preferences
 */

import { Stack, router } from 'expo-router';
import { StyleSheet, ScrollView, Linking, Alert, ActivityIndicator, Pressable, View as RNView } from 'react-native';
import { useState } from 'react';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Switch, Divider } from '@/components/ui';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';
import Constants from 'expo-constants';
import { useBiometricAuth } from '@/lib/BiometricContext';

export default function SettingsScreen() {
  const colors = useThemeColors();
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const {
    isSupported,
    isEnabled,
    isLoading: biometricLoading,
    biometricType,
    enableBiometric,
    disableBiometric,
  } = useBiometricAuth();
  const [isTogglingBiometric, setIsTogglingBiometric] = useState(false);

  const appVersion = Constants.expoConfig?.version || '1.0.0';

  const handleBiometricToggle = async (value: boolean) => {
    setIsTogglingBiometric(true);
    try {
      if (value) {
        const success = await enableBiometric();
        if (!success) {
          Alert.alert(
            'Authentication Required',
            `Please authenticate with ${biometricType || 'biometrics'} to enable this feature.`
          );
        }
      } else {
        await disableBiometric();
      }
    } finally {
      setIsTogglingBiometric(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Settings' }} />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        {/* Account Section */}
        <RNView style={styles.section}>
          <Text variant="overline" color="muted" style={styles.sectionTitle}>Account</Text>
          <RNView style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Pressable
              style={styles.linkRow}
              onPress={() => router.push('/account')}
            >
              <RNView style={styles.rowLeft}>
                <Icon name="user-circle" size="md" color="default" style={styles.icon} />
                <Text variant="body">Account Settings</Text>
              </RNView>
              <Icon name="chevron-right" size="xs" color="muted" />
            </Pressable>

            <Divider style={styles.divider} />

            <Pressable
              style={styles.linkRow}
              onPress={() => router.push('/edit-profile')}
            >
              <RNView style={styles.rowLeft}>
                <Icon name="pencil" size="md" color="default" style={styles.icon} />
                <Text variant="body">Edit Profile</Text>
              </RNView>
              <Icon name="chevron-right" size="xs" color="muted" />
            </Pressable>
          </RNView>
        </RNView>

        {/* Appearance Section */}
        <RNView style={styles.section}>
          <Text variant="overline" color="muted" style={styles.sectionTitle}>Appearance</Text>
          <RNView style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <RNView style={styles.row}>
              <RNView style={styles.rowLeft}>
                <Icon name="moon-o" size="md" color="default" style={styles.icon} />
                <Text variant="body">Dark Mode</Text>
              </RNView>
              <Text variant="body" color="muted">System</Text>
            </RNView>
            <Text variant="caption" color="muted" style={styles.hint}>
              Follows your device settings
            </Text>
          </RNView>
        </RNView>

        {/* Notifications Section */}
        <RNView style={styles.section}>
          <Text variant="overline" color="muted" style={styles.sectionTitle}>Notifications</Text>
          <RNView style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <RNView style={styles.row}>
              <RNView style={styles.rowLeft}>
                <Icon name="bell" size="md" color="default" style={styles.icon} />
                <Text variant="body">Push Notifications</Text>
              </RNView>
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
              />
            </RNView>
          </RNView>
        </RNView>

        {/* Security Section */}
        {isSupported && (
          <RNView style={styles.section}>
            <Text variant="overline" color="muted" style={styles.sectionTitle}>Security</Text>
            <RNView style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <RNView style={styles.row}>
                <RNView style={styles.rowLeft}>
                  <Icon
                    name={biometricType === 'Face ID' ? 'user-circle' : 'hand-stop-o'}
                    size="md"
                    color="default"
                    style={styles.icon}
                  />
                  <Text variant="body">
                    {biometricType || 'Biometric'} Lock
                  </Text>
                </RNView>
                {biometricLoading || isTogglingBiometric ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : (
                  <Switch
                    value={isEnabled}
                    onValueChange={handleBiometricToggle}
                  />
                )}
              </RNView>
              <Text variant="caption" color="muted" style={styles.hint}>
                Require {biometricType || 'biometrics'} to unlock the app
              </Text>
            </RNView>
          </RNView>
        )}

        {/* About Section */}
        <RNView style={styles.section}>
          <Text variant="overline" color="muted" style={styles.sectionTitle}>About</Text>
          <RNView style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <RNView style={styles.row}>
              <RNView style={styles.rowLeft}>
                <Icon name="info-circle" size="md" color="default" style={styles.icon} />
                <Text variant="body">Version</Text>
              </RNView>
              <Text variant="body" color="muted">{appVersion}</Text>
            </RNView>
          </RNView>
        </RNView>

        {/* Legal Section */}
        <RNView style={styles.section}>
          <Text variant="overline" color="muted" style={styles.sectionTitle}>Legal</Text>
          <RNView style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Pressable
              style={styles.linkRow}
              onPress={() => Linking.openURL('https://dibgifts.com/privacy')}
            >
              <RNView style={styles.rowLeft}>
                <Icon name="lock" size="md" color="default" style={styles.icon} />
                <Text variant="body">Privacy Policy</Text>
              </RNView>
              <Icon name="external-link" size="xs" color="muted" />
            </Pressable>

            <Divider style={styles.divider} />

            <Pressable
              style={styles.linkRow}
              onPress={() => Linking.openURL('https://dibgifts.com/terms')}
            >
              <RNView style={styles.rowLeft}>
                <Icon name="file-text-o" size="md" color="default" style={styles.icon} />
                <Text variant="body">Terms of Service</Text>
              </RNView>
              <Icon name="external-link" size="xs" color="muted" />
            </Pressable>
          </RNView>
        </RNView>

        {/* Footer */}
        <RNView style={styles.footer}>
          <Text variant="caption" color="muted">
            Made with care for gift-givers everywhere
          </Text>
          <Text variant="caption" color="muted" style={{ opacity: 0.7 }}>
            dibgifts.com
          </Text>
        </RNView>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
    paddingBottom: spacing[10],
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionTitle: {
    marginBottom: spacing[2.5],
    marginLeft: spacing[1],
  },
  card: {
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    padding: spacing[1],
    ...shadows.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[3.5],
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[3.5],
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    width: 32,
    marginRight: spacing[3],
  },
  hint: {
    paddingHorizontal: spacing[3.5],
    paddingBottom: spacing[2.5],
    marginTop: -spacing[1],
  },
  divider: {
    marginHorizontal: spacing[3.5],
  },
  footer: {
    alignItems: 'center',
    paddingTop: spacing[6],
    gap: spacing[1],
  },
});
