import { useState, useEffect } from 'react';
import {
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  View as RNView,
  ScrollView,
} from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button } from '@/components/ui';
import { spacing, borderRadius, shadows } from '@dibgifts/shared';

type AuthMode = 'magic-link' | 'password';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('magic-link');
  const { signIn, sendMagicLink, magicLinkStatus, magicLinkEmail, resetMagicLinkState } = useAuth();
  const colors = useThemeColors();

  // Navigate to main app when magic link auth completes
  useEffect(() => {
    if (magicLinkStatus === 'completed') {
      router.replace('/(tabs)/home');
    }
  }, [magicLinkStatus]);

  // Reset magic link state when switching modes
  const handleModeSwitch = (mode: AuthMode) => {
    if (mode !== authMode) {
      resetMagicLinkState();
      setAuthMode(mode);
    }
  };

  const handleMagicLink = async () => {
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email');
      return;
    }

    setIsLoading(true);
    const result = await sendMagicLink(email.trim());
    setIsLoading(false);

    if (!result.success) {
      Alert.alert('Error', result.error || 'Failed to send magic link');
    }
  };

  const handlePasswordLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Error', 'Please enter your email and password');
      return;
    }

    setIsLoading(true);
    const result = await signIn(email.trim(), password);
    setIsLoading(false);

    if (result.success) {
      router.replace('/(tabs)/home');
    } else {
      Alert.alert('Login Failed', result.error || 'Please check your credentials');
    }
  };

  // Show magic link sent state
  if (magicLinkStatus === 'sent' || magicLinkStatus === 'polling') {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <RNView style={styles.inner}>
          <RNView style={[styles.iconContainer, { backgroundColor: colors.primary + '15' }]}>
            <Icon name="envelope" size="xl" customColor={colors.primary} />
          </RNView>
          <Text variant="h2" style={styles.title}>Check your email</Text>
          <Text variant="body" color="muted" style={styles.subtitle}>
            We sent a sign-in link to{'\n'}
            <Text variant="body" weight="semibold">{magicLinkEmail}</Text>
          </Text>

          <RNView style={styles.pollingIndicator}>
            <ActivityIndicator size="small" color={colors.primary} />
            <Text variant="body" color="muted">
              Waiting for you to click the link...
            </Text>
          </RNView>

          <Pressable
            style={[styles.secondaryButton, { borderColor: colors.border }]}
            onPress={() => {
              resetMagicLinkState();
              setEmail('');
            }}
          >
            <Text variant="body" weight="semibold">
              Use a different email
            </Text>
          </Pressable>

          <Pressable
            style={styles.linkButton}
            onPress={() => handleModeSwitch('password')}
          >
            <Text variant="body" weight="medium" color="primary">
              Sign in with password instead
            </Text>
          </Pressable>
        </RNView>
      </KeyboardAvoidingView>
    );
  }

  // Show expired state
  if (magicLinkStatus === 'expired') {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <RNView style={styles.inner}>
          <RNView style={[styles.iconContainer, { backgroundColor: colors.warning + '15' }]}>
            <Icon name="clock-o" size="xl" customColor={colors.warning} />
          </RNView>
          <Text variant="h2" style={styles.title}>Link expired</Text>
          <Text variant="body" color="muted" style={styles.subtitle}>
            The sign-in link has expired.{'\n'}Please request a new one.
          </Text>

          <Button
            variant="primary"
            onPress={() => resetMagicLinkState()}
            fullWidth
            style={styles.button}
          >
            Try again
          </Button>
        </RNView>
      </KeyboardAvoidingView>
    );
  }

  // Show error state
  if (magicLinkStatus === 'error') {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <RNView style={styles.inner}>
          <RNView style={[styles.iconContainer, { backgroundColor: colors.error + '15' }]}>
            <Icon name="exclamation-circle" size="xl" customColor={colors.error} />
          </RNView>
          <Text variant="h2" style={styles.title}>Something went wrong</Text>
          <Text variant="body" color="muted" style={styles.subtitle}>
            We couldn't send the sign-in link.{'\n'}Please try again.
          </Text>

          <Button
            variant="primary"
            onPress={() => resetMagicLinkState()}
            fullWidth
            style={styles.button}
          >
            Try again
          </Button>
        </RNView>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <RNView style={styles.inner}>
          {/* Logo/Brand Section */}
          <RNView style={styles.brandSection}>
            <RNView style={[styles.logoContainer, { backgroundColor: colors.primary }]}>
              <Icon name="gift" size="xl" customColor="#fff" />
            </RNView>
            <Text variant="h1" style={styles.brandTitle}>Dibgifts</Text>
            <Text variant="body" color="muted" style={styles.brandTagline}>
              The gift coordination app for families
            </Text>
          </RNView>

          {/* Form Card */}
          <RNView style={[styles.formCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text variant="h4" style={styles.formTitle}>
              {authMode === 'magic-link' ? 'Sign in with email' : 'Welcome back'}
            </Text>
            <Text variant="bodySm" color="muted" style={styles.formSubtitle}>
              {authMode === 'magic-link'
                ? 'We\'ll send you a magic link to sign in'
                : 'Enter your credentials to continue'}
            </Text>

            <RNView style={styles.form}>
              <RNView style={styles.inputGroup}>
                <Text variant="label" style={styles.inputLabel}>Email</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.base200 }]}
                  placeholder="you@example.com"
                  placeholderTextColor={colors.textMuted}
                  value={email}
                  onChangeText={setEmail}
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                />
              </RNView>

              {authMode === 'password' && (
                <>
                  <RNView style={styles.inputGroup}>
                    <RNView style={styles.labelRow}>
                      <Text variant="label" style={styles.inputLabel}>Password</Text>
                      <Pressable onPress={() => router.push('/password-recovery')}>
                        <Text variant="caption" weight="medium" color="primary">
                          Forgot?
                        </Text>
                      </Pressable>
                    </RNView>
                    <TextInput
                      style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.base200 }]}
                      placeholder="Enter your password"
                      placeholderTextColor={colors.textMuted}
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry
                      autoComplete="password"
                    />
                  </RNView>
                </>
              )}

              <Button
                variant="primary"
                onPress={authMode === 'magic-link' ? handleMagicLink : handlePasswordLogin}
                disabled={isLoading}
                loading={isLoading}
                fullWidth
                size="lg"
                style={styles.submitButton}
              >
                {authMode === 'magic-link' ? 'Send Magic Link' : 'Sign In'}
              </Button>
            </RNView>

            {/* Divider */}
            <RNView style={styles.dividerContainer}>
              <RNView style={[styles.dividerLine, { backgroundColor: colors.border }]} />
              <Text variant="caption" color="muted" style={styles.dividerText}>or</Text>
              <RNView style={[styles.dividerLine, { backgroundColor: colors.border }]} />
            </RNView>

            {/* Mode switch */}
            <Pressable
              style={[styles.altMethodButton, { borderColor: colors.border }]}
              onPress={() => handleModeSwitch(authMode === 'magic-link' ? 'password' : 'magic-link')}
            >
              <Icon
                name={authMode === 'magic-link' ? 'lock' : 'magic'}
                size="sm"
                customColor={colors.textMuted}
              />
              <Text variant="body" weight="medium" style={{ color: colors.text }}>
                {authMode === 'magic-link' ? 'Use password instead' : 'Use magic link instead'}
              </Text>
            </Pressable>
          </RNView>

          {/* Footer */}
          <RNView style={styles.footer}>
            <Text variant="body" color="muted">Don't have an account? </Text>
            <Link href="/(auth)/register" asChild>
              <Pressable>
                <Text variant="body" weight="semibold" color="primary">Sign Up</Text>
              </Pressable>
            </Link>
          </RNView>
        </RNView>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing[5],
    paddingTop: spacing[10],
    paddingBottom: spacing[8],
  },
  // Brand section
  brandSection: {
    alignItems: 'center',
    marginBottom: spacing[8],
  },
  logoContainer: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[4],
    ...shadows.md,
  },
  brandTitle: {
    textAlign: 'center',
    marginBottom: spacing[1],
  },
  brandTagline: {
    textAlign: 'center',
  },
  // Form card
  formCard: {
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    padding: spacing[5],
    ...shadows.sm,
  },
  formTitle: {
    textAlign: 'center',
    marginBottom: spacing[1],
  },
  formSubtitle: {
    textAlign: 'center',
    marginBottom: spacing[5],
  },
  form: {
    gap: spacing[4],
  },
  inputGroup: {
    gap: spacing[1.5],
  },
  inputLabel: {
    marginLeft: spacing[0.5],
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing[4],
    fontSize: 16,
  },
  submitButton: {
    marginTop: spacing[2],
  },
  // Divider
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: spacing[5],
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    paddingHorizontal: spacing[3],
  },
  // Alt method button
  altMethodButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    height: 48,
    borderRadius: borderRadius.md,
    borderWidth: 1,
  },
  // Footer
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing[6],
  },
  // Magic link states
  title: {
    textAlign: 'center',
    marginBottom: spacing[2],
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: spacing[8],
    lineHeight: 24,
  },
  button: {
    marginTop: spacing[2],
  },
  secondaryButton: {
    height: 50,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginTop: spacing[4],
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: spacing[6],
  },
  pollingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    marginTop: spacing[6],
    marginBottom: spacing[8],
  },
  linkButton: {
    alignSelf: 'center',
    marginTop: spacing[4],
  },
});
