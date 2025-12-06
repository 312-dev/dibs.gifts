/**
 * Onboarding Screen - Setup wizard for new users
 */

import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  Linking,
  View as RNView,
} from 'react-native';
import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button, Progress, Switch } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

type OnboardingStep = 'welcome' | 'profile' | 'shipping' | 'completion';

interface OnboardingData {
  displayName: string;
  birthDate: string;
  giftPreferences: string;
  allowOfflistIdeas: boolean;
  privacyConsent: boolean;
  emailConsent: boolean;
  shippingAddress?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
}

export default function OnboardingScreen() {
  const colors = useThemeColors();
  const utils = trpc.useUtils();

  const [currentStep, setCurrentStep] = useState<OnboardingStep>('welcome');
  const [onboardingData, setOnboardingData] = useState<OnboardingData>({
    displayName: '',
    birthDate: '',
    giftPreferences: '',
    allowOfflistIdeas: true,
    privacyConsent: false,
    emailConsent: false,
  });

  // Date input state (MM/DD/YYYY format)
  const [dateInput, setDateInput] = useState('');

  const completeOnboardingMutation = trpc.onboarding.completeOnboarding.useMutation({
    onSuccess: () => {
      setCurrentStep('completion');
      // Navigate to main app after delay
      setTimeout(() => {
        utils.user.me.invalidate();
        utils.onboarding.checkOnboardingStatus.invalidate();
        router.replace('/(tabs)/home');
      }, 2000);
    },
    onError: (error) => {
      Alert.alert('Error', error.message || 'Failed to complete onboarding');
    },
  });

  const getProgressValue = () => {
    switch (currentStep) {
      case 'welcome': return 25;
      case 'profile': return 50;
      case 'shipping': return 75;
      case 'completion': return 100;
      default: return 0;
    }
  };

  const handleWelcomeContinue = () => {
    if (!onboardingData.privacyConsent) {
      Alert.alert('Required', 'Please accept the Privacy Policy and Terms of Service to continue');
      return;
    }
    setCurrentStep('profile');
  };

  const formatDateInput = (text: string) => {
    // Remove non-numeric characters
    const cleaned = text.replace(/\D/g, '');

    // Format as MM/DD/YYYY
    let formatted = '';
    if (cleaned.length > 0) {
      formatted = cleaned.substring(0, 2);
    }
    if (cleaned.length > 2) {
      formatted += '/' + cleaned.substring(2, 4);
    }
    if (cleaned.length > 4) {
      formatted += '/' + cleaned.substring(4, 8);
    }

    return formatted;
  };

  const parseDateToISO = (dateStr: string): string | null => {
    // Parse MM/DD/YYYY to YYYY-MM-DD
    const parts = dateStr.split('/');
    if (parts.length !== 3) return null;

    const [month, day, year] = parts;
    if (!month || !day || !year) return null;
    if (month.length !== 2 || day.length !== 2 || year.length !== 4) return null;

    const monthNum = parseInt(month, 10);
    const dayNum = parseInt(day, 10);
    const yearNum = parseInt(year, 10);

    // Basic validation
    if (monthNum < 1 || monthNum > 12) return null;
    if (dayNum < 1 || dayNum > 31) return null;
    if (yearNum < 1900 || yearNum > new Date().getFullYear()) return null;

    return `${year}-${month}-${day}`;
  };

  const handleDateChange = (text: string) => {
    const formatted = formatDateInput(text);
    setDateInput(formatted);

    // Try to parse complete date
    if (formatted.length === 10) {
      const isoDate = parseDateToISO(formatted);
      if (isoDate) {
        setOnboardingData(prev => ({ ...prev, birthDate: isoDate }));
      }
    } else {
      setOnboardingData(prev => ({ ...prev, birthDate: '' }));
    }
  };

  const handleProfileContinue = () => {
    if (!onboardingData.displayName.trim()) {
      Alert.alert('Required', 'Please enter your display name');
      return;
    }
    if (!onboardingData.birthDate) {
      Alert.alert('Required', 'Please enter a valid birth date (MM/DD/YYYY)');
      return;
    }
    setCurrentStep('shipping');
  };

  const handleSkipShipping = () => {
    completeOnboardingMutation.mutate(onboardingData);
  };

  const handleShippingContinue = () => {
    const addr = onboardingData.shippingAddress;
    if (!addr?.street || !addr?.city || !addr?.state || !addr?.zipCode || !addr?.country) {
      Alert.alert('Required', 'Please fill in all shipping address fields');
      return;
    }
    completeOnboardingMutation.mutate(onboardingData);
  };

  const handleBack = () => {
    if (currentStep === 'profile') setCurrentStep('welcome');
    else if (currentStep === 'shipping') setCurrentStep('profile');
  };

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        {/* Progress Bar */}
        {currentStep !== 'completion' && (
          <RNView style={styles.progressContainer}>
            <Progress value={getProgressValue()} />
          </RNView>
        )}

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Welcome Step */}
          {currentStep === 'welcome' && (
            <RNView style={styles.stepContent}>
              <RNView style={styles.header}>
                <RNView style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
                  <Icon name="gift" size="xl" customColor={colors.primary} />
                </RNView>
                <Text variant="h1" style={styles.title}>Welcome to Dibgifts!</Text>
                <Text variant="body" color="muted" style={styles.subtitle}>
                  Let's get you set up in just a few steps
                </Text>
              </RNView>

              {/* Features */}
              <RNView style={styles.features}>
                <RNView style={styles.featureRow}>
                  <RNView style={[styles.featureIcon, { backgroundColor: colors.primary + '15' }]}>
                    <Icon name="gift" size="sm" customColor={colors.primary} />
                  </RNView>
                  <RNView style={styles.featureText}>
                    <Text variant="body" weight="semibold">Create & Share Wishlists</Text>
                    <Text variant="caption" color="muted">
                      Make wishlists for birthdays, holidays, and special occasions
                    </Text>
                  </RNView>
                </RNView>

                <RNView style={styles.featureRow}>
                  <RNView style={[styles.featureIcon, { backgroundColor: colors.secondary + '15' }]}>
                    <Icon name="users" size="sm" customColor={colors.secondary} />
                  </RNView>
                  <RNView style={styles.featureText}>
                    <Text variant="body" weight="semibold">Connect with Family & Friends</Text>
                    <Text variant="caption" color="muted">
                      Create groups to share wishlists and coordinate gift-giving
                    </Text>
                  </RNView>
                </RNView>

                <RNView style={styles.featureRow}>
                  <RNView style={[styles.featureIcon, { backgroundColor: colors.accent + '15' }]}>
                    <Icon name="lock" size="sm" customColor={colors.accent} />
                  </RNView>
                  <RNView style={styles.featureText}>
                    <Text variant="body" weight="semibold">Private & Secure</Text>
                    <Text variant="caption" color="muted">
                      Your information is encrypted and private by default
                    </Text>
                  </RNView>
                </RNView>
              </RNView>

              {/* Consent Section */}
              <RNView style={[styles.consentSection, { borderTopColor: colors.border }]}>
                <Text variant="caption" color="muted" style={styles.consentTitle}>
                  Before continuing, please review and accept our terms:
                </Text>

                <Pressable
                  style={styles.checkboxRow}
                  onPress={() => setOnboardingData(prev => ({ ...prev, privacyConsent: !prev.privacyConsent }))}
                >
                  <RNView style={[
                    styles.checkbox,
                    { borderColor: colors.border },
                    onboardingData.privacyConsent && { backgroundColor: colors.primary, borderColor: colors.primary }
                  ]}>
                    {onboardingData.privacyConsent && (
                      <Icon name="check" size="xs" customColor="#fff" />
                    )}
                  </RNView>
                  <RNView style={styles.checkboxText}>
                    <Text variant="caption">
                      I have read and agree to the{' '}
                      <Text variant="caption" color="primary" onPress={() => Linking.openURL('https://dibgifts.com/privacy')}>
                        Privacy Policy
                      </Text>
                      {' '}and{' '}
                      <Text variant="caption" color="primary" onPress={() => Linking.openURL('https://dibgifts.com/terms')}>
                        Terms of Service
                      </Text>
                      . <Text variant="caption" style={{ color: colors.error }}>*</Text>
                    </Text>
                  </RNView>
                </Pressable>

                <Pressable
                  style={styles.checkboxRow}
                  onPress={() => setOnboardingData(prev => ({ ...prev, emailConsent: !prev.emailConsent }))}
                >
                  <RNView style={[
                    styles.checkbox,
                    { borderColor: colors.border },
                    onboardingData.emailConsent && { backgroundColor: colors.primary, borderColor: colors.primary }
                  ]}>
                    {onboardingData.emailConsent && (
                      <Icon name="check" size="xs" customColor="#fff" />
                    )}
                  </RNView>
                  <RNView style={styles.checkboxText}>
                    <Text variant="caption" color="muted">
                      I would like to receive email notifications about group activities, dibs, and updates.
                    </Text>
                  </RNView>
                </Pressable>
              </RNView>

              <Button
                variant="primary"
                onPress={handleWelcomeContinue}
                disabled={!onboardingData.privacyConsent}
                fullWidth
                style={styles.continueButton}
              >
                Get Started
              </Button>
            </RNView>
          )}

          {/* Profile Step */}
          {currentStep === 'profile' && (
            <RNView style={styles.stepContent}>
              <Pressable onPress={handleBack} style={styles.backButton}>
                <Icon name="arrow-left" size="md" customColor={colors.primary} />
              </Pressable>

              <RNView style={styles.header}>
                <Text variant="h2" style={styles.title}>Set Up Your Profile</Text>
                <Text variant="body" color="muted" style={styles.subtitle}>
                  Tell us a bit about yourself
                </Text>
              </RNView>

              <RNView style={styles.form}>
                <RNView style={styles.field}>
                  <Text variant="label" color="muted" style={styles.label}>Display Name *</Text>
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                    placeholder="How should we call you?"
                    placeholderTextColor={colors.textMuted}
                    value={onboardingData.displayName}
                    onChangeText={(text) => setOnboardingData(prev => ({ ...prev, displayName: text }))}
                    autoFocus
                  />
                </RNView>

                <RNView style={styles.field}>
                  <Text variant="label" color="muted" style={styles.label}>Birth Date *</Text>
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                    placeholder="MM/DD/YYYY"
                    placeholderTextColor={colors.textMuted}
                    value={dateInput}
                    onChangeText={handleDateChange}
                    keyboardType="number-pad"
                    maxLength={10}
                  />
                  <Text variant="caption" color="muted" style={styles.hint}>
                    Your birthday will be used to create your birthday wishlist
                  </Text>
                </RNView>

                <RNView style={styles.field}>
                  <Text variant="label" color="muted" style={styles.label}>Gift Preferences</Text>
                  <TextInput
                    style={[styles.input, styles.textArea, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                    placeholder="Things you like, hobbies, sizes, etc."
                    placeholderTextColor={colors.textMuted}
                    value={onboardingData.giftPreferences}
                    onChangeText={(text) => setOnboardingData(prev => ({ ...prev, giftPreferences: text }))}
                    multiline
                    numberOfLines={3}
                  />
                </RNView>

                <RNView style={styles.switchRow}>
                  <RNView style={styles.switchLabel}>
                    <Text variant="body" weight="medium">Allow Gift Suggestions</Text>
                    <Text variant="caption" color="muted">
                      Let others suggest gifts for your wishlists
                    </Text>
                  </RNView>
                  <Switch
                    value={onboardingData.allowOfflistIdeas}
                    onValueChange={(value) => setOnboardingData(prev => ({ ...prev, allowOfflistIdeas: value }))}
                  />
                </RNView>
              </RNView>

              <Button
                variant="primary"
                onPress={handleProfileContinue}
                fullWidth
                style={styles.continueButton}
              >
                Continue
              </Button>
            </RNView>
          )}

          {/* Shipping Step */}
          {currentStep === 'shipping' && (
            <RNView style={styles.stepContent}>
              <Pressable onPress={handleBack} style={styles.backButton}>
                <Icon name="arrow-left" size="md" customColor={colors.primary} />
              </Pressable>

              <RNView style={styles.header}>
                <RNView style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
                  <Icon name="map-marker" size="xl" customColor={colors.primary} />
                </RNView>
                <Text variant="h2" style={styles.title}>Shipping Address</Text>
                <Text variant="body" color="muted" style={styles.subtitle}>
                  Add your address so gifts can be sent directly to you (optional)
                </Text>
              </RNView>

              <RNView style={styles.form}>
                <RNView style={styles.field}>
                  <Text variant="label" color="muted" style={styles.label}>Street Address</Text>
                  <TextInput
                    style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                    placeholder="123 Main St"
                    placeholderTextColor={colors.textMuted}
                    value={onboardingData.shippingAddress?.street || ''}
                    onChangeText={(text) => setOnboardingData(prev => ({
                      ...prev,
                      shippingAddress: { ...prev.shippingAddress, street: text, city: prev.shippingAddress?.city || '', state: prev.shippingAddress?.state || '', zipCode: prev.shippingAddress?.zipCode || '', country: prev.shippingAddress?.country || '' }
                    }))}
                  />
                </RNView>

                <RNView style={styles.row}>
                  <RNView style={[styles.field, { flex: 2 }]}>
                    <Text variant="label" color="muted" style={styles.label}>City</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                      placeholder="City"
                      placeholderTextColor={colors.textMuted}
                      value={onboardingData.shippingAddress?.city || ''}
                      onChangeText={(text) => setOnboardingData(prev => ({
                        ...prev,
                        shippingAddress: { ...prev.shippingAddress, street: prev.shippingAddress?.street || '', city: text, state: prev.shippingAddress?.state || '', zipCode: prev.shippingAddress?.zipCode || '', country: prev.shippingAddress?.country || '' }
                      }))}
                    />
                  </RNView>
                  <RNView style={[styles.field, { flex: 1 }]}>
                    <Text variant="label" color="muted" style={styles.label}>State</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                      placeholder="ST"
                      placeholderTextColor={colors.textMuted}
                      value={onboardingData.shippingAddress?.state || ''}
                      onChangeText={(text) => setOnboardingData(prev => ({
                        ...prev,
                        shippingAddress: { ...prev.shippingAddress, street: prev.shippingAddress?.street || '', city: prev.shippingAddress?.city || '', state: text, zipCode: prev.shippingAddress?.zipCode || '', country: prev.shippingAddress?.country || '' }
                      }))}
                    />
                  </RNView>
                </RNView>

                <RNView style={styles.row}>
                  <RNView style={[styles.field, { flex: 1 }]}>
                    <Text variant="label" color="muted" style={styles.label}>ZIP Code</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                      placeholder="12345"
                      placeholderTextColor={colors.textMuted}
                      value={onboardingData.shippingAddress?.zipCode || ''}
                      onChangeText={(text) => setOnboardingData(prev => ({
                        ...prev,
                        shippingAddress: { ...prev.shippingAddress, street: prev.shippingAddress?.street || '', city: prev.shippingAddress?.city || '', state: prev.shippingAddress?.state || '', zipCode: text, country: prev.shippingAddress?.country || '' }
                      }))}
                      keyboardType="numeric"
                    />
                  </RNView>
                  <RNView style={[styles.field, { flex: 1 }]}>
                    <Text variant="label" color="muted" style={styles.label}>Country</Text>
                    <TextInput
                      style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                      placeholder="USA"
                      placeholderTextColor={colors.textMuted}
                      value={onboardingData.shippingAddress?.country || ''}
                      onChangeText={(text) => setOnboardingData(prev => ({
                        ...prev,
                        shippingAddress: { ...prev.shippingAddress, street: prev.shippingAddress?.street || '', city: prev.shippingAddress?.city || '', state: prev.shippingAddress?.state || '', zipCode: prev.shippingAddress?.zipCode || '', country: text }
                      }))}
                    />
                  </RNView>
                </RNView>
              </RNView>

              <RNView style={styles.buttonGroup}>
                <Button
                  variant="primary"
                  onPress={handleShippingContinue}
                  loading={completeOnboardingMutation.isPending}
                  disabled={completeOnboardingMutation.isPending}
                  fullWidth
                >
                  Save & Continue
                </Button>
                <Button
                  variant="ghost"
                  onPress={handleSkipShipping}
                  loading={completeOnboardingMutation.isPending}
                  disabled={completeOnboardingMutation.isPending}
                  fullWidth
                >
                  Skip for Now
                </Button>
              </RNView>
            </RNView>
          )}

          {/* Completion Step */}
          {currentStep === 'completion' && (
            <RNView style={styles.completionContent}>
              <RNView style={[styles.iconCircle, styles.successCircle, { backgroundColor: colors.success + '20' }]}>
                <Icon name="check" size="xl" customColor={colors.success} />
              </RNView>
              <Text variant="h1" style={styles.title}>You're All Set!</Text>
              <Text variant="body" color="muted" style={styles.subtitle}>
                Welcome to Dibgifts! Your profile has been set up and your birthday wishlist is ready.
              </Text>
              <Text variant="caption" color="muted" style={styles.redirectText}>
                Redirecting to the app...
              </Text>
            </RNView>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  progressContainer: {
    paddingTop: 60,
    paddingHorizontal: spacing[6],
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: spacing[6],
  },
  stepContent: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    marginBottom: spacing[8],
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  title: {
    marginBottom: spacing[2],
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    maxWidth: 300,
  },
  features: {
    marginBottom: spacing[6],
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing[4],
  },
  featureIcon: {
    width: 40,
    height: 40,
    borderRadius: borderRadius.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing[3],
  },
  featureText: {
    flex: 1,
  },
  consentSection: {
    borderTopWidth: 1,
    paddingTop: spacing[4],
    marginBottom: spacing[6],
  },
  consentTitle: {
    marginBottom: spacing[4],
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: spacing[3],
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing[3],
    marginTop: 2,
  },
  checkboxText: {
    flex: 1,
  },
  continueButton: {
    marginTop: 'auto',
  },
  backButton: {
    alignSelf: 'flex-start',
    padding: spacing[2],
    marginLeft: -spacing[2],
    marginBottom: spacing[2],
  },
  form: {
    marginBottom: spacing[6],
  },
  field: {
    marginBottom: spacing[4],
  },
  label: {
    marginBottom: spacing[2],
  },
  input: {
    height: 52,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    fontSize: 16,
  },
  textArea: {
    height: 100,
    paddingTop: spacing[3],
    textAlignVertical: 'top',
  },
  hint: {
    marginTop: spacing[1],
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing[2],
  },
  switchLabel: {
    flex: 1,
    marginRight: spacing[4],
  },
  row: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  buttonGroup: {
    gap: spacing[3],
  },
  completionContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  successCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  redirectText: {
    marginTop: spacing[4],
  },
});
