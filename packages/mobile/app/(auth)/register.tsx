import { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Alert,
  View as RNView,
} from 'react-native';
import { Link, router } from 'expo-router';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Button } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const colors = useThemeColors();

  const handleRegister = () => {
    // For now, redirect to web for registration
    // Full registration will be implemented later
    Alert.alert(
      'Registration',
      'Please visit dibgifts.com to create an account. You can then sign in here.',
      [{ text: 'OK' }]
    );
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <RNView style={styles.inner}>
          <Text variant="h1" style={styles.title}>Create Account</Text>
          <Text variant="body" color="muted" style={styles.subtitle}>Join Dibgifts today</Text>

          <RNView style={styles.form}>
            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
              placeholder="Name"
              placeholderTextColor={colors.textMuted}
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
              autoComplete="name"
            />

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

            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
              placeholder="Password"
              placeholderTextColor={colors.textMuted}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="new-password"
            />

            <TextInput
              style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
              placeholder="Confirm Password"
              placeholderTextColor={colors.textMuted}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry
              autoComplete="new-password"
            />

            <Button
              variant="primary"
              onPress={handleRegister}
              fullWidth
              style={styles.button}
            >
              Create Account
            </Button>
          </RNView>

          <RNView style={styles.footer}>
            <Text variant="body" color="muted">Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable>
                <Text variant="body" weight="semibold" color="primary">Sign In</Text>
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
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: spacing[6],
  },
});
