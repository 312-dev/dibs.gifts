import { Stack, router } from 'expo-router';
import { StyleSheet, ScrollView, Switch, Linking, Alert, ActivityIndicator, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import { Text, View } from '@/components/Themed';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import Constants from 'expo-constants';
import { useBiometricAuth } from '@/lib/BiometricContext';

export default function SettingsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Account Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account</Text>
          <View style={[styles.card, { borderColor: colors.text + '15' }]}>
            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => router.push('/account')}
              activeOpacity={0.7}
            >
              <View style={styles.rowLeft}>
                <FontAwesome name="user-circle" size={20} color={colors.text} style={styles.icon} />
                <Text style={styles.rowText}>Account Settings</Text>
              </View>
              <FontAwesome name="chevron-right" size={14} color={colors.text + '40'} />
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: colors.text + '10' }]} />

            <TouchableOpacity
              style={styles.linkRow}
              onPress={() => router.push('/edit-profile')}
              activeOpacity={0.7}
            >
              <View style={styles.rowLeft}>
                <FontAwesome name="pencil" size={20} color={colors.text} style={styles.icon} />
                <Text style={styles.rowText}>Edit Profile</Text>
              </View>
              <FontAwesome name="chevron-right" size={14} color={colors.text + '40'} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Appearance Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <View style={[styles.card, { borderColor: colors.text + '15' }]}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <FontAwesome name="moon-o" size={20} color={colors.text} style={styles.icon} />
                <Text style={styles.rowText}>Dark Mode</Text>
              </View>
              <Text style={[styles.rowValue, { color: colors.text + '60' }]}>
                {colorScheme === 'dark' ? 'On' : 'Off'}
              </Text>
            </View>
            <Text style={[styles.hint, { color: colors.text + '50' }]}>
              Follows your device settings
            </Text>
          </View>
        </View>

        {/* Notifications Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={[styles.card, { borderColor: colors.text + '15' }]}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <FontAwesome name="bell" size={20} color={colors.text} style={styles.icon} />
                <Text style={styles.rowText}>Push Notifications</Text>
              </View>
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: '#767577', true: colors.tint + '60' }}
                thumbColor={notificationsEnabled ? colors.tint : '#f4f3f4'}
              />
            </View>
          </View>
        </View>

        {/* Security Section */}
        {isSupported && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Security</Text>
            <View style={[styles.card, { borderColor: colors.text + '15' }]}>
              <View style={styles.row}>
                <View style={styles.rowLeft}>
                  <FontAwesome
                    name={biometricType === 'Face ID' ? 'user-circle' : 'hand-stop-o'}
                    size={20}
                    color={colors.text}
                    style={styles.icon}
                  />
                  <Text style={styles.rowText}>
                    {biometricType || 'Biometric'} Lock
                  </Text>
                </View>
                {biometricLoading || isTogglingBiometric ? (
                  <ActivityIndicator size="small" color={colors.tint} />
                ) : (
                  <Switch
                    value={isEnabled}
                    onValueChange={handleBiometricToggle}
                    trackColor={{ false: '#767577', true: colors.tint + '60' }}
                    thumbColor={isEnabled ? colors.tint : '#f4f3f4'}
                  />
                )}
              </View>
              <Text style={[styles.hint, { color: colors.text + '50' }]}>
                Require {biometricType || 'biometrics'} to unlock the app
              </Text>
            </View>
          </View>
        )}

        {/* About Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          <View style={[styles.card, { borderColor: colors.text + '15' }]}>
            <View style={styles.row}>
              <View style={styles.rowLeft}>
                <FontAwesome name="info-circle" size={20} color={colors.text} style={styles.icon} />
                <Text style={styles.rowText}>Version</Text>
              </View>
              <Text style={[styles.rowValue, { color: colors.text + '60' }]}>{appVersion}</Text>
            </View>
          </View>
        </View>

        {/* Legal Section */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Legal</Text>
          <View style={[styles.card, { borderColor: colors.text + '15' }]}>
            <View
              style={styles.linkRow}
              onTouchEnd={() => Linking.openURL('https://dibgifts.com/privacy')}
            >
              <View style={styles.rowLeft}>
                <FontAwesome name="lock" size={20} color={colors.text} style={styles.icon} />
                <Text style={styles.rowText}>Privacy Policy</Text>
              </View>
              <FontAwesome name="external-link" size={14} color={colors.text + '40'} />
            </View>

            <View style={[styles.divider, { backgroundColor: colors.text + '10' }]} />

            <View
              style={styles.linkRow}
              onTouchEnd={() => Linking.openURL('https://dibgifts.com/terms')}
            >
              <View style={styles.rowLeft}>
                <FontAwesome name="file-text-o" size={20} color={colors.text} style={styles.icon} />
                <Text style={styles.rowText}>Terms of Service</Text>
              </View>
              <FontAwesome name="external-link" size={14} color={colors.text + '40'} />
            </View>
          </View>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={[styles.footerText, { color: colors.text + '40' }]}>
            Made with care for gift-givers everywhere
          </Text>
          <Text style={[styles.footerText, { color: colors.text + '30' }]}>
            dibgifts.com
          </Text>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 40,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    opacity: 0.5,
    marginBottom: 8,
    marginLeft: 4,
  },
  card: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 12,
  },
  rowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  icon: {
    width: 28,
    textAlign: 'center',
    marginRight: 12,
  },
  rowText: {
    fontSize: 16,
  },
  rowValue: {
    fontSize: 16,
  },
  hint: {
    fontSize: 12,
    paddingHorizontal: 12,
    paddingBottom: 8,
    marginTop: -4,
  },
  divider: {
    height: 1,
    marginHorizontal: 12,
  },
  footer: {
    alignItems: 'center',
    paddingTop: 16,
    gap: 4,
  },
  footerText: {
    fontSize: 12,
  },
});
