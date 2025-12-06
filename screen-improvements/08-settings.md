# Settings Screen Improvement Plan

## Current State Analysis

**File:** `packages/mobile/app/settings.tsx`

The Settings screen displays:
- Account section (Account Settings, Edit Profile)
- Appearance section (Dark Mode - system only)
- Notifications section (toggle)
- Security section (Biometric lock)
- About section (Version)
- Legal section (Privacy, Terms)
- Footer

### Current Issues
1. Appearance is read-only (no theme selection)
2. Notifications toggle doesn't persist/configure
3. Security section only shows if biometrics supported
4. Missing data management options
5. Missing help/debug options
6. No feedback/rate app option

---

## Proposed Improvements

### 1. Theme Selection (Full Control)

**Proposed:** Allow users to choose theme preference

```tsx
function AppearanceSection() {
  const { colorScheme, setColorScheme } = useColorScheme();

  const options = [
    { value: 'system', label: 'System', icon: 'mobile' },
    { value: 'light', label: 'Light', icon: 'sun-o' },
    { value: 'dark', label: 'Dark', icon: 'moon-o' },
  ];

  return (
    <SettingsSection title="Appearance">
      <View style={styles.themeOptions}>
        {options.map((option) => (
          <Pressable
            key={option.value}
            style={[
              styles.themeOption,
              colorScheme === option.value && styles.themeOptionActive,
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setColorScheme(option.value);
            }}
          >
            <Icon
              name={option.icon}
              size="lg"
              color={colorScheme === option.value ? 'primary' : 'muted'}
            />
            <Text
              variant="caption"
              weight="medium"
              color={colorScheme === option.value ? 'primary' : 'muted'}
            >
              {option.label}
            </Text>
            {colorScheme === option.value && (
              <Animated.View
                entering={FadeIn}
                style={styles.themeCheckmark}
              >
                <Icon name="check" size="xs" color="primary" />
              </Animated.View>
            )}
          </Pressable>
        ))}
      </View>
    </SettingsSection>
  );
}
```

---

### 2. Enhanced Notifications Settings

**Proposed:** Full notification configuration

```tsx
function NotificationsSection() {
  const { settings, updateSettings } = useNotificationSettings();

  return (
    <SettingsSection title="Notifications">
      <SettingsCard>
        <SettingsRow
          icon="bell"
          iconColor={colors.primary}
          title="Push Notifications"
          subtitle="Receive alerts on your device"
          rightElement={
            <Switch
              value={settings.pushEnabled}
              onValueChange={(value) => updateSettings({ pushEnabled: value })}
            />
          }
        />

        {settings.pushEnabled && (
          <>
            <Divider />
            <SettingsRow
              icon="hand-paper-o"
              iconColor={colors.success}
              title="New Dibs"
              subtitle="When someone dibs an item"
              rightElement={
                <Switch
                  value={settings.dibNotifications}
                  onValueChange={(v) => updateSettings({ dibNotifications: v })}
                />
              }
            />

            <Divider />
            <SettingsRow
              icon="comment"
              iconColor={colors.info}
              title="Comments"
              subtitle="New comments on your items"
              rightElement={
                <Switch
                  value={settings.commentNotifications}
                  onValueChange={(v) => updateSettings({ commentNotifications: v })}
                />
              }
            />

            <Divider />
            <SettingsRow
              icon="users"
              iconColor={colors.secondary}
              title="Group Activity"
              subtitle="Updates from your groups"
              rightElement={
                <Switch
                  value={settings.groupNotifications}
                  onValueChange={(v) => updateSettings({ groupNotifications: v })}
                />
              }
            />
          </>
        )}
      </SettingsCard>

      <SettingsCard>
        <SettingsRow
          icon="envelope"
          iconColor={colors.warning}
          title="Email Notifications"
          onPress={() => router.push('/notification-settings')}
          chevron
        />
      </SettingsCard>
    </SettingsSection>
  );
}
```

---

### 3. Data & Privacy Section

**Proposed:** Add data management options

```tsx
function DataPrivacySection() {
  return (
    <SettingsSection title="Data & Privacy">
      <SettingsCard>
        <SettingsRow
          icon="download"
          iconColor={colors.primary}
          title="Export My Data"
          subtitle="Download all your data"
          onPress={handleExportData}
          chevron
        />

        <Divider />

        <SettingsRow
          icon="refresh"
          iconColor={colors.info}
          title="Clear Cache"
          subtitle={`${cacheSize} MB used`}
          onPress={handleClearCache}
          chevron
        />

        <Divider />

        <SettingsRow
          icon="trash-o"
          iconColor={colors.error}
          title="Delete Account"
          subtitle="Permanently delete your account"
          onPress={handleDeleteAccount}
          chevron
          destructive
        />
      </SettingsCard>
    </SettingsSection>
  );
}
```

---

### 4. Enhanced Security Section

```tsx
function SecuritySection() {
  const { isSupported, isEnabled, biometricType, enableBiometric, disableBiometric } = useBiometricAuth();
  const [autoLock, setAutoLock] = useState('5min');

  return (
    <SettingsSection title="Security">
      <SettingsCard>
        {/* Biometric Auth */}
        {isSupported && (
          <>
            <SettingsRow
              icon={biometricType === 'Face ID' ? 'user-circle' : 'hand-stop-o'}
              iconColor={colors.primary}
              title={`${biometricType || 'Biometric'} Lock`}
              subtitle={`Unlock with ${biometricType}`}
              rightElement={
                <Switch
                  value={isEnabled}
                  onValueChange={async (value) => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    if (value) await enableBiometric();
                    else await disableBiometric();
                  }}
                />
              }
            />
            <Divider />
          </>
        )}

        {/* Auto-Lock Timer */}
        <SettingsRow
          icon="clock-o"
          iconColor={colors.secondary}
          title="Auto-Lock"
          subtitle="Lock app after inactivity"
          rightElement={
            <Picker
              selectedValue={autoLock}
              onValueChange={setAutoLock}
              style={styles.picker}
            >
              <Picker.Item label="Immediately" value="immediate" />
              <Picker.Item label="1 minute" value="1min" />
              <Picker.Item label="5 minutes" value="5min" />
              <Picker.Item label="15 minutes" value="15min" />
              <Picker.Item label="Never" value="never" />
            </Picker>
          }
        />

        <Divider />

        {/* Active Sessions */}
        <SettingsRow
          icon="mobile"
          iconColor={colors.info}
          title="Active Sessions"
          subtitle="Manage logged-in devices"
          onPress={() => router.push('/account/sessions')}
          chevron
        />
      </SettingsCard>
    </SettingsSection>
  );
}
```

---

### 5. Support & Feedback Section

```tsx
function SupportSection() {
  return (
    <SettingsSection title="Support">
      <SettingsCard>
        <SettingsRow
          icon="question-circle"
          iconColor={colors.success}
          title="Help Center"
          subtitle="FAQ and guides"
          onPress={() => router.push('/help')}
          chevron
        />

        <Divider />

        <SettingsRow
          icon="comment"
          iconColor={colors.primary}
          title="Send Feedback"
          subtitle="Report bugs or suggest features"
          onPress={handleFeedback}
          chevron
        />

        <Divider />

        <SettingsRow
          icon="star"
          iconColor={colors.warning}
          title="Rate Dibgifts"
          subtitle="Love the app? Leave a review!"
          onPress={handleRateApp}
          chevron
        />

        <Divider />

        <SettingsRow
          icon="envelope"
          iconColor={colors.info}
          title="Contact Support"
          subtitle="Get help from our team"
          onPress={() => Linking.openURL('mailto:support@dibgifts.com')}
          chevron
        />
      </SettingsCard>
    </SettingsSection>
  );
}
```

---

### 6. Debug/Developer Section (Conditional)

**Proposed:** Show debug info in development or when enabled

```tsx
function DebugSection() {
  const [showDebug, setShowDebug] = useState(__DEV__);

  if (!showDebug) return null;

  return (
    <SettingsSection title="Developer">
      <SettingsCard>
        <SettingsRow
          icon="bug"
          iconColor={colors.error}
          title="Debug Info"
          onPress={() => router.push('/debug')}
          chevron
        />

        <Divider />

        <SettingsRow
          icon="refresh"
          iconColor={colors.warning}
          title="Reset Onboarding"
          onPress={handleResetOnboarding}
          chevron
        />

        <Divider />

        <SettingsRow
          icon="database"
          iconColor={colors.info}
          title="Clear All Data"
          onPress={handleClearAllData}
          chevron
          destructive
        />
      </SettingsCard>
    </SettingsSection>
  );
}
```

---

### 7. Reusable Settings Components

```tsx
// Settings Section
function SettingsSection({ title, children }) {
  return (
    <View style={styles.section}>
      <Text variant="overline" color="muted" style={styles.sectionTitle}>
        {title}
      </Text>
      {children}
    </View>
  );
}

// Settings Card
function SettingsCard({ children }) {
  const colors = useThemeColors();

  return (
    <Animated.View
      entering={FadeInDown}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
    >
      {children}
    </Animated.View>
  );
}

// Settings Row
function SettingsRow({
  icon,
  iconColor,
  title,
  subtitle,
  rightElement,
  onPress,
  chevron = false,
  destructive = false,
}) {
  const colors = useThemeColors();
  const scale = useSharedValue(1);

  const content = (
    <Animated.View style={[styles.row, { transform: [{ scale }] }]}>
      <View style={[styles.iconContainer, { backgroundColor: iconColor + '15' }]}>
        <Icon name={icon} size="md" customColor={iconColor} />
      </View>

      <View style={styles.rowContent}>
        <Text
          variant="body"
          weight="medium"
          style={destructive && { color: colors.error }}
        >
          {title}
        </Text>
        {subtitle && (
          <Text variant="caption" color="muted">{subtitle}</Text>
        )}
      </View>

      {rightElement}
      {chevron && <Icon name="chevron-right" size="xs" color="muted" />}
    </Animated.View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        onPressIn={() => scale.value = withSpring(0.98)}
        onPressOut={() => scale.value = withSpring(1)}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}
```

---

### 8. Complete Settings Screen Structure

```tsx
export default function SettingsScreen() {
  const colors = useThemeColors();

  return (
    <>
      <Stack.Screen options={{ title: 'Settings' }} />
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        <AccountSection />
        <AppearanceSection />
        <NotificationsSection />
        <SecuritySection />
        <DataPrivacySection />
        <SupportSection />
        <AboutSection />
        <LegalSection />
        <DebugSection />
        <SettingsFooter />
      </ScrollView>
    </>
  );
}
```

---

### 9. About Section Enhancement

```tsx
function AboutSection() {
  const appVersion = Constants.expoConfig?.version || '1.0.0';
  const buildNumber = Constants.expoConfig?.ios?.buildNumber || '1';

  return (
    <SettingsSection title="About">
      <SettingsCard>
        <SettingsRow
          icon="info-circle"
          iconColor={colors.primary}
          title="Version"
          rightElement={
            <Text variant="body" color="muted">
              {appVersion} ({buildNumber})
            </Text>
          }
        />

        <Divider />

        <SettingsRow
          icon="code"
          iconColor={colors.secondary}
          title="Open Source"
          subtitle="Libraries we use"
          onPress={() => router.push('/licenses')}
          chevron
        />

        <Divider />

        <SettingsRow
          icon="heart"
          iconColor={colors.error}
          title="Acknowledgements"
          onPress={() => router.push('/acknowledgements')}
          chevron
        />
      </SettingsCard>
    </SettingsSection>
  );
}
```

---

## Testing Checklist

- [ ] Theme selection persists and applies
- [ ] All notification toggles work
- [ ] Biometric toggle requires authentication
- [ ] Export data generates downloadable file
- [ ] Clear cache actually clears cache
- [ ] Delete account flow works with confirmation
- [ ] All external links open correctly
- [ ] Rate app opens store review
- [ ] Feedback opens email client
- [ ] Settings persist across app restarts
