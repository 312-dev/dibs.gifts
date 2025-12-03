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
} from 'react-native';
import { Link, router } from 'expo-router';
import { useAuth } from '@/lib/auth';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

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
      router.replace('/(tabs)');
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
      router.replace('/(tabs)');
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
      <RNView style={styles.inner}>
        <Text variant="h1" style={styles.title}>Dibgifts</Text>
        <Text variant="body" color="muted" style={styles.subtitle}>
          {authMode === 'magic-link'
            ? 'Sign in with a magic link sent to your email'
            : 'Sign in to your account'}
        </Text>

        <RNView style={styles.form}>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
            placeholder="Email"
            placeholderTextColor={colors.textMuted}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />

          {authMode === 'password' && (
            <>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="Password"
                placeholderTextColor={colors.textMuted}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
              />

              <Pressable
                style={styles.forgotPassword}
                onPress={() => router.push('/password-recovery')}
              >
                <Text variant="body" weight="medium" color="primary">
                  Forgot Password?
                </Text>
              </Pressable>
            </>
          )}

          <Button
            variant="primary"
            onPress={authMode === 'magic-link' ? handleMagicLink : handlePasswordLogin}
            disabled={isLoading}
            loading={isLoading}
            fullWidth
            style={styles.button}
          >
            {authMode === 'magic-link' ? 'Send Magic Link' : 'Sign In'}
          </Button>

          {/* Mode switch link */}
          <Pressable
            style={styles.modeSwitch}
            onPress={() => handleModeSwitch(authMode === 'magic-link' ? 'password' : 'magic-link')}
          >
            <Text variant="body" weight="medium" color="primary">
              {authMode === 'magic-link' ? 'Use password instead' : 'Use magic link instead'}
            </Text>
          </Pressable>
        </RNView>

        <RNView style={styles.footer}>
          <Text variant="body" color="muted">Don't have an account? </Text>
          <Link href="/(auth)/register" asChild>
            <Pressable>
              <Text variant="body" weight="semibold" color="primary">Sign Up</Text>
            </Pressable>
          </Link>
        </RNView>
      </RNView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  inner: {
    flex: 1,
    justifyContent: 'center',
    padding: spacing[6],
  },
  title: {
    textAlign: 'center',
    marginBottom: spacing[2],
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: spacing[8],
    lineHeight: 24,
  },
  form: {
    gap: spacing[4],
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    fontSize: 16,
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing[6],
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginTop: -spacing[2],
  },
  modeSwitch: {
    alignSelf: 'center',
    marginTop: spacing[2],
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
