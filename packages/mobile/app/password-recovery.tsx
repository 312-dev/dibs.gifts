import { Stack, router, useLocalSearchParams } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  View as RNView,
} from 'react-native';
import { useState, useEffect } from 'react';
import { Text, Icon, Button } from '@/components/ui';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { spacing, borderRadius } from '@dibgifts/shared';

type Step = 'request' | 'verify';

export default function PasswordRecoveryScreen() {
  const colors = useThemeColors();
  const { token } = useLocalSearchParams<{ token?: string }>();

  const [step, setStep] = useState<Step>(token ? 'verify' : 'request');
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState(token || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [emailSent, setEmailSent] = useState(false);

  // Token validation query
  const tokenQuery = trpc.user.checkPasswordResetToken.useQuery(
    { token: resetToken },
    { enabled: step === 'verify' && resetToken.length > 0 }
  );

  // Mutations
  const initiateResetMutation = trpc.user.initiatePasswordReset.useMutation({
    onSuccess: () => {
      setEmailSent(true);
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const verifyResetMutation = trpc.user.verifyPasswordReset.useMutation({
    onSuccess: () => {
      Alert.alert(
        'Password Reset',
        'Your password has been reset successfully. You can now sign in with your new password.',
        [
          {
            text: 'Sign In',
            onPress: () => router.replace('/(auth)/login'),
          },
        ]
      );
    },
    onError: (error) => Alert.alert('Error', error.message),
  });

  const handleRequestReset = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }
    initiateResetMutation.mutate({ email: email.trim() });
  };

  const handleVerifyReset = () => {
    if (!resetToken.trim()) {
      Alert.alert('Error', 'Please enter the reset code from your email');
      return;
    }
    if (!newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all password fields');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }
    if (newPassword.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }
    verifyResetMutation.mutate({
      token: resetToken.trim(),
      newPassword,
      confirmPassword,
    });
  };

  // If user came with token from deep link, verify it
  useEffect(() => {
    if (token) {
      setResetToken(token);
      setStep('verify');
    }
  }, [token]);

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Reset Password',
          headerLeft: () => (
            <Pressable onPress={() => router.back()} style={styles.headerButton}>
              <Icon name="arrow-left" size="md" customColor={colors.primary} />
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {step === 'request' ? (
            emailSent ? (
              // Email sent confirmation
              <RNView style={styles.centerContainer}>
                <RNView style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
                  <Icon name="envelope" size="xl" customColor={colors.primary} />
                </RNView>
                <Text variant="h2" style={styles.title}>Check Your Email</Text>
                <Text variant="body" color="muted" style={styles.description}>
                  If an account exists for {email}, we've sent a password reset link. Please check your email and click the link to reset your password.
                </Text>
                <Pressable
                  style={[styles.secondaryButton, { borderColor: colors.primary }]}
                  onPress={() => setStep('verify')}
                >
                  <Text variant="body" weight="semibold" color="primary">
                    I have a reset code
                  </Text>
                </Pressable>
                <Pressable
                  style={styles.linkButton}
                  onPress={() => {
                    setEmailSent(false);
                    setEmail('');
                  }}
                >
                  <Text variant="body" color="primary">
                    Send to a different email
                  </Text>
                </Pressable>
              </RNView>
            ) : (
              // Request reset form
              <RNView style={styles.formContainer}>
                <RNView style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
                  <Icon name="lock" size="xl" customColor={colors.primary} />
                </RNView>
                <Text variant="h2" style={styles.title}>Forgot Password?</Text>
                <Text variant="body" color="muted" style={styles.description}>
                  Enter your email address and we'll send you a link to reset your password.
                </Text>

                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                  placeholder="Email address"
                  placeholderTextColor={colors.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                />

                <Button
                  variant="primary"
                  onPress={handleRequestReset}
                  disabled={initiateResetMutation.isPending}
                  loading={initiateResetMutation.isPending}
                  fullWidth
                  style={styles.submitButton}
                >
                  Send Reset Link
                </Button>

                <Pressable
                  style={styles.linkButton}
                  onPress={() => setStep('verify')}
                >
                  <Text variant="body" color="primary">
                    Already have a reset code?
                  </Text>
                </Pressable>
              </RNView>
            )
          ) : (
            // Verify and set new password
            <RNView style={styles.formContainer}>
              <RNView style={[styles.iconCircle, { backgroundColor: colors.primary + '15' }]}>
                <Icon name="key" size="xl" customColor={colors.primary} />
              </RNView>
              <Text variant="h2" style={styles.title}>Reset Your Password</Text>
              <Text variant="body" color="muted" style={styles.description}>
                Enter your reset code and create a new password.
              </Text>

              {tokenQuery.data?.valid === false && (
                <RNView style={[styles.errorBanner, { backgroundColor: colors.error + '20' }]}>
                  <Icon name="exclamation-circle" size="sm" customColor={colors.error} />
                  <Text variant="body" style={{ color: colors.error, flex: 1 }}>
                    {tokenQuery.data.reason || 'Invalid or expired reset link'}
                  </Text>
                </RNView>
              )}

              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="Reset code from email"
                placeholderTextColor={colors.textMuted}
                value={resetToken}
                onChangeText={setResetToken}
                autoCapitalize="none"
                autoCorrect={false}
              />

              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="New password"
                placeholderTextColor={colors.textMuted}
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
                autoCapitalize="none"
              />

              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="Confirm new password"
                placeholderTextColor={colors.textMuted}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                autoCapitalize="none"
              />

              <Text variant="caption" color="muted" style={styles.hint}>
                Password must be at least 8 characters with uppercase, number, and special character.
              </Text>

              <Button
                variant="primary"
                onPress={handleVerifyReset}
                disabled={verifyResetMutation.isPending || tokenQuery.data?.valid === false}
                loading={verifyResetMutation.isPending}
                fullWidth
                style={styles.submitButton}
              >
                Reset Password
              </Button>

              <Pressable
                style={styles.linkButton}
                onPress={() => {
                  setStep('request');
                  setResetToken('');
                  setNewPassword('');
                  setConfirmPassword('');
                }}
              >
                <Text variant="body" color="primary">
                  Need a new reset link?
                </Text>
              </Pressable>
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
  scrollView: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: spacing[6],
    justifyContent: 'center',
  },
  headerButton: {
    marginLeft: spacing[2],
    padding: spacing[2],
  },
  centerContainer: {
    alignItems: 'center',
  },
  formContainer: {
    alignItems: 'center',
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
    marginBottom: spacing[3],
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: spacing[8],
    maxWidth: 300,
  },
  input: {
    width: '100%',
    height: 52,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    marginBottom: spacing[4],
    fontSize: 16,
  },
  hint: {
    marginBottom: spacing[4],
    marginTop: -spacing[2],
    textAlign: 'center',
  },
  submitButton: {
    marginBottom: spacing[4],
  },
  secondaryButton: {
    width: '100%',
    height: 52,
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing[4],
  },
  linkButton: {
    padding: spacing[3],
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderRadius: borderRadius.md,
    marginBottom: spacing[4],
    gap: spacing[2.5],
    width: '100%',
  },
});
