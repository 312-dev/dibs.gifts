import { Stack, router, useLocalSearchParams } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useState, useEffect } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type Step = 'request' | 'verify';

export default function PasswordRecoveryScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
            <TouchableOpacity onPress={() => router.back()} style={{ marginLeft: 8 }}>
              <FontAwesome name="arrow-left" size={20} color={colors.tint} />
            </TouchableOpacity>
          ),
        }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {step === 'request' ? (
            emailSent ? (
              // Email sent confirmation
              <View style={styles.centerContainer}>
                <View style={[styles.iconCircle, { backgroundColor: colors.tint + '15' }]}>
                  <FontAwesome name="envelope" size={40} color={colors.tint} />
                </View>
                <Text style={styles.title}>Check Your Email</Text>
                <Text style={[styles.description, { color: colors.text + '70' }]}>
                  If an account exists for {email}, we've sent a password reset link. Please check your email and click the link to reset your password.
                </Text>
                <TouchableOpacity
                  style={[styles.secondaryButton, { borderColor: colors.tint }]}
                  onPress={() => setStep('verify')}
                >
                  <Text style={[styles.secondaryButtonText, { color: colors.tint }]}>
                    I have a reset code
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.linkButton}
                  onPress={() => {
                    setEmailSent(false);
                    setEmail('');
                  }}
                >
                  <Text style={[styles.linkText, { color: colors.tint }]}>
                    Send to a different email
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              // Request reset form
              <View style={styles.formContainer}>
                <View style={[styles.iconCircle, { backgroundColor: colors.tint + '15' }]}>
                  <FontAwesome name="lock" size={40} color={colors.tint} />
                </View>
                <Text style={styles.title}>Forgot Password?</Text>
                <Text style={[styles.description, { color: colors.text + '70' }]}>
                  Enter your email address and we'll send you a link to reset your password.
                </Text>

                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                  placeholder="Email address"
                  placeholderTextColor={colors.text + '40'}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="email"
                />

                <TouchableOpacity
                  style={[styles.primaryButton, { backgroundColor: colors.tint }]}
                  onPress={handleRequestReset}
                  disabled={initiateResetMutation.isPending}
                >
                  {initiateResetMutation.isPending ? (
                    <ActivityIndicator size="small" color="#fff" />
                  ) : (
                    <Text style={styles.primaryButtonText}>Send Reset Link</Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.linkButton}
                  onPress={() => setStep('verify')}
                >
                  <Text style={[styles.linkText, { color: colors.tint }]}>
                    Already have a reset code?
                  </Text>
                </TouchableOpacity>
              </View>
            )
          ) : (
            // Verify and set new password
            <View style={styles.formContainer}>
              <View style={[styles.iconCircle, { backgroundColor: colors.tint + '15' }]}>
                <FontAwesome name="key" size={40} color={colors.tint} />
              </View>
              <Text style={styles.title}>Reset Your Password</Text>
              <Text style={[styles.description, { color: colors.text + '70' }]}>
                Enter your reset code and create a new password.
              </Text>

              {tokenQuery.data?.valid === false && (
                <View style={[styles.errorBanner, { backgroundColor: '#ef444420' }]}>
                  <FontAwesome name="exclamation-circle" size={16} color="#ef4444" />
                  <Text style={[styles.errorText, { color: '#ef4444' }]}>
                    {tokenQuery.data.reason || 'Invalid or expired reset link'}
                  </Text>
                </View>
              )}

              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                placeholder="Reset code from email"
                placeholderTextColor={colors.text + '40'}
                value={resetToken}
                onChangeText={setResetToken}
                autoCapitalize="none"
                autoCorrect={false}
              />

              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                placeholder="New password"
                placeholderTextColor={colors.text + '40'}
                value={newPassword}
                onChangeText={setNewPassword}
                secureTextEntry
                autoCapitalize="none"
              />

              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '20' }]}
                placeholder="Confirm new password"
                placeholderTextColor={colors.text + '40'}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry
                autoCapitalize="none"
              />

              <Text style={[styles.hint, { color: colors.text + '50' }]}>
                Password must be at least 8 characters with uppercase, number, and special character.
              </Text>

              <TouchableOpacity
                style={[
                  styles.primaryButton,
                  { backgroundColor: colors.tint },
                  tokenQuery.data?.valid === false && styles.disabledButton,
                ]}
                onPress={handleVerifyReset}
                disabled={verifyResetMutation.isPending || tokenQuery.data?.valid === false}
              >
                {verifyResetMutation.isPending ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.primaryButtonText}>Reset Password</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.linkButton}
                onPress={() => {
                  setStep('request');
                  setResetToken('');
                  setNewPassword('');
                  setConfirmPassword('');
                }}
              >
                <Text style={[styles.linkText, { color: colors.tint }]}>
                  Need a new reset link?
                </Text>
              </TouchableOpacity>
            </View>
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
    padding: 24,
    justifyContent: 'center',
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
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  description: {
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 32,
    maxWidth: 300,
  },
  input: {
    width: '100%',
    height: 52,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 16,
    fontSize: 16,
  },
  hint: {
    fontSize: 12,
    marginBottom: 16,
    marginTop: -8,
    textAlign: 'center',
  },
  primaryButton: {
    width: '100%',
    height: 52,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    width: '100%',
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  linkButton: {
    padding: 12,
  },
  linkText: {
    fontSize: 15,
    fontWeight: '500',
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
    gap: 10,
    width: '100%',
  },
  errorText: {
    flex: 1,
    fontSize: 14,
  },
  disabledButton: {
    opacity: 0.5,
  },
});
