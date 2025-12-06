# Auth Screens Improvement Plan

## Current State Analysis

**Files:**
- `packages/mobile/app/(auth)/login.tsx`
- `packages/mobile/app/(auth)/register.tsx`
- `packages/mobile/app/(auth)/_layout.tsx`

### Login Screen Features
- Magic link authentication with polling
- Password authentication option
- Mode switching between methods
- Various states (sent, polling, expired, error)
- Brand section with logo
- Form card styling

### Register Screen Features
- Basic form fields (name, email, password, confirm)
- Redirects to web for actual registration
- Simple styling

### Current Issues
1. No animations on state transitions
2. No haptic feedback on interactions
3. Registration not functional (redirects to web)
4. No social auth options
5. No password strength indicator
6. No biometric quick-login option
7. Basic input styling without focus states
8. No background decoration/branding

---

## Proposed Improvements

### 1. Animated Logo & Brand Section

**Proposed:** Add entrance animations and visual polish

```tsx
import Animated, {
  FadeInDown,
  FadeInUp,
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  withSequence,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';

function AnimatedBrandSection() {
  const colors = useThemeColors();
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.value = withRepeat(
      withSequence(
        withTiming(1.05, { duration: 1500 }),
        withTiming(1, { duration: 1500 })
      ),
      -1,
      true
    );
  }, []);

  const logoAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  return (
    <Animated.View entering={FadeInDown.duration(600)} style={styles.brandSection}>
      {/* Gradient Background */}
      <LinearGradient
        colors={[colors.primary + '10', 'transparent']}
        style={styles.brandGradient}
      />

      {/* Animated Logo */}
      <Animated.View style={[styles.logoContainer, logoAnimatedStyle]}>
        <LinearGradient
          colors={[colors.primary, colors.secondary]}
          style={styles.logoGradient}
        >
          <Icon name="gift" size="xl" customColor="#fff" />
        </LinearGradient>
      </Animated.View>

      <Animated.Text
        entering={FadeInDown.delay(200).duration(400)}
        style={styles.brandTitle}
      >
        Dibgifts
      </Animated.Text>

      <Animated.Text
        entering={FadeInDown.delay(300).duration(400)}
        style={styles.brandTagline}
      >
        Gift coordination made simple
      </Animated.Text>
    </Animated.View>
  );
}
```

---

### 2. Enhanced Input Fields with Focus States

**Proposed:** Animated input fields with clear focus indicators

```tsx
function AnimatedInput({
  label,
  icon,
  value,
  onChangeText,
  error,
  ...props
}: AnimatedInputProps) {
  const colors = useThemeColors();
  const [isFocused, setIsFocused] = useState(false);
  const focusAnim = useSharedValue(0);
  const shakeAnim = useSharedValue(0);

  const handleFocus = () => {
    setIsFocused(true);
    focusAnim.value = withTiming(1, { duration: 200 });
    Haptics.selectionAsync();
  };

  const handleBlur = () => {
    setIsFocused(false);
    focusAnim.value = withTiming(0, { duration: 200 });
  };

  // Shake animation for errors
  useEffect(() => {
    if (error) {
      shakeAnim.value = withSequence(
        withTiming(-10, { duration: 50 }),
        withTiming(10, { duration: 50 }),
        withTiming(-10, { duration: 50 }),
        withTiming(10, { duration: 50 }),
        withTiming(0, { duration: 50 })
      );
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  }, [error]);

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    borderColor: interpolateColor(
      focusAnim.value,
      [0, 1],
      [colors.border, colors.primary]
    ),
    transform: [{ translateX: shakeAnim.value }],
    shadowOpacity: interpolate(focusAnim.value, [0, 1], [0, 0.1]),
  }));

  const labelAnimatedStyle = useAnimatedStyle(() => ({
    color: interpolateColor(
      focusAnim.value,
      [0, 1],
      [colors.textMuted, colors.primary]
    ),
  }));

  return (
    <Animated.View entering={FadeInDown} style={styles.inputWrapper}>
      <Animated.Text style={[styles.label, labelAnimatedStyle]}>
        {label}
      </Animated.Text>

      <Animated.View style={[styles.inputContainer, containerAnimatedStyle]}>
        {icon && (
          <Icon
            name={icon}
            size="sm"
            customColor={isFocused ? colors.primary : colors.textMuted}
          />
        )}
        <TextInput
          style={[styles.input, { color: colors.text }]}
          value={value}
          onChangeText={onChangeText}
          onFocus={handleFocus}
          onBlur={handleBlur}
          placeholderTextColor={colors.textMuted}
          {...props}
        />
      </Animated.View>

      {error && (
        <Animated.Text
          entering={FadeInDown.duration(200)}
          style={[styles.errorText, { color: colors.error }]}
        >
          {error}
        </Animated.Text>
      )}
    </Animated.View>
  );
}
```

---

### 3. Password Strength Indicator

**Proposed:** Real-time password strength feedback

```tsx
function PasswordStrengthIndicator({ password }: { password: string }) {
  const colors = useThemeColors();
  const strength = useMemo(() => calculateStrength(password), [password]);
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(strength.score / 4, { duration: 300 });
  }, [strength.score]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  const strengthColors = {
    0: colors.error,
    1: colors.error,
    2: colors.warning,
    3: colors.info,
    4: colors.success,
  };

  const strengthLabels = {
    0: 'Very weak',
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  if (!password) return null;

  return (
    <Animated.View entering={FadeInDown.duration(200)} style={styles.strengthContainer}>
      <View style={[styles.strengthTrack, { backgroundColor: colors.base200 }]}>
        <Animated.View
          style={[
            styles.strengthProgress,
            { backgroundColor: strengthColors[strength.score] },
            progressStyle,
          ]}
        />
      </View>
      <View style={styles.strengthLabelRow}>
        <Text variant="caption" style={{ color: strengthColors[strength.score] }}>
          {strengthLabels[strength.score]}
        </Text>
        {strength.feedback && (
          <Text variant="caption" color="muted">{strength.feedback}</Text>
        )}
      </View>
    </Animated.View>
  );
}

function calculateStrength(password: string): { score: number; feedback: string } {
  let score = 0;
  let feedback = '';

  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  if (password.length < 8) feedback = 'Use at least 8 characters';
  else if (!/[A-Z]/.test(password)) feedback = 'Add uppercase letters';
  else if (!/\d/.test(password)) feedback = 'Add numbers';

  return { score: Math.min(score, 4), feedback };
}
```

---

### 4. Biometric Quick Login

**Proposed:** Enable Face ID/Touch ID for returning users

```tsx
function BiometricLogin({ onSuccess }: { onSuccess: () => void }) {
  const colors = useThemeColors();
  const { isBiometricAvailable, biometricType, authenticateWithBiometric } = useBiometricAuth();
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const scale = useSharedValue(1);

  // Auto-trigger on mount if available
  useEffect(() => {
    if (isBiometricAvailable) {
      handleBiometricAuth();
    }
  }, []);

  const handleBiometricAuth = async () => {
    setIsAuthenticating(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    scale.value = withSequence(
      withTiming(0.95, { duration: 100 }),
      withTiming(1, { duration: 100 })
    );

    try {
      const result = await authenticateWithBiometric();
      if (result.success) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        onSuccess();
      }
    } catch (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    setIsAuthenticating(false);
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!isBiometricAvailable) return null;

  return (
    <Animated.View entering={FadeInUp.delay(400)} style={styles.biometricContainer}>
      <Text variant="caption" color="muted" style={styles.biometricLabel}>
        Quick sign in
      </Text>
      <Pressable onPress={handleBiometricAuth} disabled={isAuthenticating}>
        <Animated.View
          style={[
            styles.biometricButton,
            { backgroundColor: colors.primary + '10', borderColor: colors.primary },
            animatedStyle,
          ]}
        >
          {isAuthenticating ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <Icon
                name={biometricType === 'Face ID' ? 'user-circle' : 'hand-stop-o'}
                size="lg"
                customColor={colors.primary}
              />
              <Text variant="body" weight="medium" style={{ color: colors.primary }}>
                {biometricType}
              </Text>
            </>
          )}
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
```

---

### 5. Social Authentication Buttons

**Proposed:** Add Apple and Google sign-in options

```tsx
function SocialAuthButtons() {
  const colors = useThemeColors();
  const { signInWithApple, signInWithGoogle } = useAuth();

  const handleAppleSignIn = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await signInWithApple();
  };

  const handleGoogleSignIn = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await signInWithGoogle();
  };

  return (
    <Animated.View entering={FadeInDown.delay(500)} style={styles.socialContainer}>
      <View style={styles.dividerContainer}>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
        <Text variant="caption" color="muted" style={styles.dividerText}>
          or continue with
        </Text>
        <View style={[styles.dividerLine, { backgroundColor: colors.border }]} />
      </View>

      <View style={styles.socialButtons}>
        {Platform.OS === 'ios' && (
          <Pressable
            style={[styles.socialButton, { backgroundColor: colors.text, borderColor: colors.text }]}
            onPress={handleAppleSignIn}
          >
            <Icon name="apple" size="md" customColor={colors.background} />
            <Text variant="body" weight="semibold" style={{ color: colors.background }}>
              Apple
            </Text>
          </Pressable>
        )}

        <Pressable
          style={[styles.socialButton, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={handleGoogleSignIn}
        >
          <Icon name="google" size="md" customColor="#4285F4" />
          <Text variant="body" weight="semibold">Google</Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}
```

---

### 6. Magic Link Waiting State Enhancement

**Proposed:** Animated waiting state with email illustration

```tsx
function MagicLinkWaitingState({ email, onCancel, onPasswordFallback }: MagicLinkWaitingProps) {
  const colors = useThemeColors();
  const rotation = useSharedValue(0);
  const dots = useSharedValue(0);

  // Spinning refresh animation
  useEffect(() => {
    rotation.value = withRepeat(
      withTiming(360, { duration: 2000 }),
      -1,
      false
    );
  }, []);

  // Animated dots
  useEffect(() => {
    dots.value = withRepeat(
      withSequence(
        withTiming(1, { duration: 500 }),
        withTiming(2, { duration: 500 }),
        withTiming(3, { duration: 500 }),
        withTiming(0, { duration: 500 })
      ),
      -1,
      false
    );
  }, []);

  const spinStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <Animated.View entering={FadeInDown} style={styles.waitingContainer}>
      {/* Animated envelope icon */}
      <View style={[styles.emailIconContainer, { backgroundColor: colors.primary + '10' }]}>
        <Animated.View style={spinStyle}>
          <Icon name="envelope" size="xl" customColor={colors.primary} />
        </Animated.View>

        {/* Floating particles */}
        <FloatingParticles color={colors.primary} />
      </View>

      <Text variant="h2" style={styles.waitingTitle}>Check your inbox</Text>
      <Text variant="body" color="muted" style={styles.waitingSubtitle}>
        We sent a magic link to
      </Text>
      <Text variant="body" weight="semibold" style={styles.waitingEmail}>
        {email}
      </Text>

      {/* Animated waiting indicator */}
      <View style={styles.pollingRow}>
        <Animated.View style={[styles.pollingDot, { backgroundColor: colors.primary }]} />
        <Text variant="body" color="muted">
          Waiting for you to click the link
        </Text>
      </View>

      {/* Actions */}
      <View style={styles.waitingActions}>
        <Button variant="outline" onPress={onCancel} fullWidth>
          Use different email
        </Button>
        <Pressable onPress={onPasswordFallback} style={styles.fallbackLink}>
          <Text variant="body" color="primary" weight="medium">
            Sign in with password instead
          </Text>
        </Pressable>
      </View>
    </Animated.View>
  );
}
```

---

### 7. Form Validation with Inline Feedback

**Proposed:** Real-time validation as user types

```tsx
function useFormValidation(initialValues: Record<string, string>) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  const validators = {
    email: (value: string) => {
      if (!value) return 'Email is required';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return 'Invalid email format';
      return '';
    },
    password: (value: string) => {
      if (!value) return 'Password is required';
      if (value.length < 8) return 'Password must be at least 8 characters';
      return '';
    },
    name: (value: string) => {
      if (!value) return 'Name is required';
      if (value.length < 2) return 'Name must be at least 2 characters';
      return '';
    },
    confirmPassword: (value: string, allValues: Record<string, string>) => {
      if (!value) return 'Please confirm your password';
      if (value !== allValues.password) return 'Passwords do not match';
      return '';
    },
  };

  const validate = useCallback((field: string, value: string) => {
    const validator = validators[field as keyof typeof validators];
    if (validator) {
      const error = validator(value, values);
      setErrors((prev) => ({ ...prev, [field]: error }));
      return !error;
    }
    return true;
  }, [values]);

  const handleChange = (field: string) => (value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (touched[field]) {
      validate(field, value);
    }
  };

  const handleBlur = (field: string) => () => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    validate(field, values[field]);
  };

  const isValid = useMemo(() => {
    return Object.keys(values).every((key) => {
      const validator = validators[key as keyof typeof validators];
      return !validator || !validator(values[key], values);
    });
  }, [values]);

  return { values, errors, touched, handleChange, handleBlur, isValid };
}
```

---

### 8. Complete Login Screen with Improvements

```tsx
export default function LoginScreen() {
  const colors = useThemeColors();
  const [authMode, setAuthMode] = useState<'magic-link' | 'password'>('magic-link');
  const { sendMagicLink, signIn, magicLinkStatus, magicLinkEmail } = useAuth();
  const { values, errors, touched, handleChange, handleBlur, isValid } = useFormValidation({
    email: '',
    password: '',
  });

  // Handle magic link waiting state
  if (magicLinkStatus === 'sent' || magicLinkStatus === 'polling') {
    return (
      <MagicLinkWaitingState
        email={magicLinkEmail}
        onCancel={() => resetMagicLinkState()}
        onPasswordFallback={() => setAuthMode('password')}
      />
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
      >
        {/* Animated Brand Section */}
        <AnimatedBrandSection />

        {/* Biometric Quick Login */}
        <BiometricLogin onSuccess={() => router.replace('/(tabs)/home')} />

        {/* Form Card */}
        <Animated.View
          entering={FadeInDown.delay(300).duration(500)}
          style={[styles.formCard, { backgroundColor: colors.surface }]}
        >
          <Text variant="h4" style={styles.formTitle}>
            {authMode === 'magic-link' ? 'Sign in with email' : 'Welcome back'}
          </Text>

          <AnimatedInput
            label="Email"
            icon="envelope"
            value={values.email}
            onChangeText={handleChange('email')}
            onBlur={handleBlur('email')}
            error={touched.email ? errors.email : undefined}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />

          {authMode === 'password' && (
            <>
              <AnimatedInput
                label="Password"
                icon="lock"
                value={values.password}
                onChangeText={handleChange('password')}
                onBlur={handleBlur('password')}
                error={touched.password ? errors.password : undefined}
                secureTextEntry
                autoComplete="password"
              />

              <Pressable
                onPress={() => router.push('/password-recovery')}
                style={styles.forgotLink}
              >
                <Text variant="caption" color="primary" weight="medium">
                  Forgot password?
                </Text>
              </Pressable>
            </>
          )}

          <Button
            variant="primary"
            onPress={handleSubmit}
            disabled={!isValid}
            fullWidth
            size="lg"
          >
            {authMode === 'magic-link' ? 'Send Magic Link' : 'Sign In'}
          </Button>

          {/* Auth Mode Toggle */}
          <Pressable
            style={[styles.modeToggle, { borderColor: colors.border }]}
            onPress={() => setAuthMode(authMode === 'magic-link' ? 'password' : 'magic-link')}
          >
            <Icon
              name={authMode === 'magic-link' ? 'lock' : 'magic'}
              size="sm"
              color="muted"
            />
            <Text variant="body" color="muted">
              {authMode === 'magic-link' ? 'Use password' : 'Use magic link'}
            </Text>
          </Pressable>
        </Animated.View>

        {/* Social Auth */}
        <SocialAuthButtons />

        {/* Sign Up Link */}
        <Animated.View entering={FadeInUp.delay(600)} style={styles.footer}>
          <Text variant="body" color="muted">Don't have an account? </Text>
          <Link href="/(auth)/register" asChild>
            <Pressable onPress={() => Haptics.selectionAsync()}>
              <Text variant="body" weight="semibold" color="primary">
                Sign Up
              </Text>
            </Pressable>
          </Link>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
```

---

## Testing Checklist

- [ ] Magic link flow works with all states
- [ ] Password login validates correctly
- [ ] Biometric login triggers appropriately
- [ ] Social auth buttons work (Apple on iOS)
- [ ] Password strength indicator updates in real-time
- [ ] Input animations are smooth
- [ ] Error states shake and show haptic feedback
- [ ] Keyboard avoidance works on all screen sizes
- [ ] Register flow either works or gracefully redirects
- [ ] All animations respect reduced motion setting

---

## Accessibility Improvements

```tsx
// Add accessibility labels
<Pressable
  accessibilityRole="button"
  accessibilityLabel="Sign in with Face ID"
  accessibilityHint="Use biometric authentication to sign in quickly"
>
  ...
</Pressable>

// Announce state changes
useEffect(() => {
  if (magicLinkStatus === 'sent') {
    AccessibilityInfo.announceForAccessibility(
      `Magic link sent to ${magicLinkEmail}. Check your email inbox.`
    );
  }
}, [magicLinkStatus]);
```
