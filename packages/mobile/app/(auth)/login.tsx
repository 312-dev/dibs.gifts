import { useState, useEffect } from 'react';
import {
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Link, router } from 'expo-router';
import { Text, View } from '@/components/Themed';
import { useAuth } from '@/lib/auth';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type AuthMode = 'magic-link' | 'password';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode>('magic-link');
  const { signIn, sendMagicLink, magicLinkStatus, magicLinkEmail, resetMagicLinkState } = useAuth();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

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
        style={styles.container}
      >
        <View style={styles.inner}>
          <View style={[styles.iconContainer, { backgroundColor: colors.tint + '15' }]}>
            <FontAwesome name="envelope" size={48} color={colors.tint} />
          </View>
          <Text style={styles.title}>Check your email</Text>
          <Text style={styles.subtitle}>
            We sent a sign-in link to{'\n'}
            <Text style={{ fontWeight: '600' }}>{magicLinkEmail}</Text>
          </Text>

          <View style={styles.pollingIndicator}>
            <ActivityIndicator size="small" color={colors.tint} />
            <Text style={[styles.pollingText, { color: colors.text + '80' }]}>
              Waiting for you to click the link...
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.secondaryButton, { borderColor: colors.text + '30' }]}
            onPress={() => {
              resetMagicLinkState();
              setEmail('');
            }}
          >
            <Text style={[styles.secondaryButtonText, { color: colors.text }]}>
              Use a different email
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.linkButton}
            onPress={() => handleModeSwitch('password')}
          >
            <Text style={[styles.linkButtonText, { color: colors.tint }]}>
              Sign in with password instead
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // Show expired state
  if (magicLinkStatus === 'expired') {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.inner}>
          <View style={[styles.iconContainer, { backgroundColor: '#f59e0b15' }]}>
            <FontAwesome name="clock-o" size={48} color="#f59e0b" />
          </View>
          <Text style={styles.title}>Link expired</Text>
          <Text style={styles.subtitle}>
            The sign-in link has expired.{'\n'}Please request a new one.
          </Text>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.tint }]}
            onPress={() => {
              resetMagicLinkState();
            }}
          >
            <Text style={styles.buttonText}>Try again</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  // Show error state
  if (magicLinkStatus === 'error') {
    return (
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.inner}>
          <View style={[styles.iconContainer, { backgroundColor: '#ef444415' }]}>
            <FontAwesome name="exclamation-circle" size={48} color="#ef4444" />
          </View>
          <Text style={styles.title}>Something went wrong</Text>
          <Text style={styles.subtitle}>
            We couldn't send the sign-in link.{'\n'}Please try again.
          </Text>

          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.tint }]}
            onPress={() => {
              resetMagicLinkState();
            }}
          >
            <Text style={styles.buttonText}>Try again</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.inner}>
        <Text style={styles.title}>Dibgifts</Text>
        <Text style={styles.subtitle}>
          {authMode === 'magic-link'
            ? 'Sign in with a magic link sent to your email'
            : 'Sign in to your account'}
        </Text>

        <View style={styles.form}>
          <TextInput
            style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
            placeholder="Email"
            placeholderTextColor={colors.text + '60'}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />

          {authMode === 'password' && (
            <>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="Password"
                placeholderTextColor={colors.text + '60'}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
                autoComplete="password"
              />

              <TouchableOpacity
                style={styles.forgotPassword}
                onPress={() => router.push('/password-recovery')}
              >
                <Text style={[styles.forgotPasswordText, { color: colors.tint }]}>
                  Forgot Password?
                </Text>
              </TouchableOpacity>
            </>
          )}

          <TouchableOpacity
            style={[styles.button, { backgroundColor: colors.tint }]}
            onPress={authMode === 'magic-link' ? handleMagicLink : handlePasswordLogin}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>
                {authMode === 'magic-link' ? 'Send Magic Link' : 'Sign In'}
              </Text>
            )}
          </TouchableOpacity>

          {/* Mode switch link */}
          <TouchableOpacity
            style={styles.modeSwitch}
            onPress={() => handleModeSwitch(authMode === 'magic-link' ? 'password' : 'magic-link')}
          >
            <Text style={[styles.modeSwitchText, { color: colors.tint }]}>
              {authMode === 'magic-link' ? 'Use password instead' : 'Use magic link instead'}
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don't have an account? </Text>
          <Link href="/(auth)/register" asChild>
            <TouchableOpacity>
              <Text style={[styles.linkText, { color: colors.tint }]}>Sign Up</Text>
            </TouchableOpacity>
          </Link>
        </View>
      </View>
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
    padding: 24,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    opacity: 0.7,
    marginBottom: 32,
    lineHeight: 24,
  },
  form: {
    gap: 16,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  button: {
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginTop: 16,
  },
  secondaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 24,
  },
  footerText: {
    fontSize: 14,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '600',
  },
  forgotPassword: {
    alignSelf: 'flex-end',
    marginTop: -8,
  },
  forgotPasswordText: {
    fontSize: 14,
    fontWeight: '500',
  },
  modeSwitch: {
    alignSelf: 'center',
    marginTop: 8,
  },
  modeSwitchText: {
    fontSize: 14,
    fontWeight: '500',
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginBottom: 24,
  },
  pollingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 24,
    marginBottom: 32,
  },
  pollingText: {
    fontSize: 14,
  },
  linkButton: {
    alignSelf: 'center',
    marginTop: 16,
  },
  linkButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
});
