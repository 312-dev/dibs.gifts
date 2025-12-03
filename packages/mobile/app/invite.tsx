import { Stack, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, ActivityIndicator, Alert, Pressable, View as RNView } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { Text, Icon, Button } from '@/components/ui';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useThemeColors } from '@/hooks/useThemeColors';
import { spacing, borderRadius } from '@dibgifts/shared';

type JoinStatus = 'loading' | 'joining' | 'success' | 'error' | 'unauthenticated';

export default function InviteScreen() {
  const { token, code } = useLocalSearchParams<{ token?: string; code?: string }>();
  const colors = useThemeColors();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const utils = trpc.useUtils();

  const [status, setStatus] = useState<JoinStatus>('loading');
  const [errorMessage, setErrorMessage] = useState('');
  const [groupName, setGroupName] = useState('');
  const joinInitiatedRef = useRef(false);

  const joinMutation = trpc.group.joinGroup.useMutation({
    onSuccess: (data) => {
      setGroupName(data.group.name);
      setStatus('success');
      utils.group.list.invalidate();
      // Navigate to the group after a brief delay
      setTimeout(() => {
        router.replace(`/group/${data.group.id}`);
      }, 1500);
    },
    onError: (error) => {
      joinInitiatedRef.current = false;
      setStatus('error');
      setErrorMessage(error.message || 'Failed to join group');
    },
  });

  useEffect(() => {
    // Wait for auth to load
    if (authLoading) return;

    // If not authenticated, redirect to login
    if (!isAuthenticated) {
      setStatus('unauthenticated');
      // Show alert and redirect to login
      Alert.alert(
        'Sign In Required',
        'Please sign in to accept this invitation.',
        [
          {
            text: 'Sign In',
            onPress: () => router.replace('/(auth)/login'),
          },
        ]
      );
      return;
    }

    // Check for valid invite parameters
    if (!token && !code) {
      setStatus('error');
      setErrorMessage('Invalid invite link - missing token or code');
      return;
    }

    // Join the group
    if (status === 'loading' && !joinInitiatedRef.current) {
      joinInitiatedRef.current = true;
      setStatus('joining');

      if (code) {
        joinMutation.mutate({ code });
      } else if (token) {
        joinMutation.mutate({ token });
      }
    }
  }, [authLoading, isAuthenticated, token, code, status, joinMutation]);

  const handleRetry = () => {
    joinInitiatedRef.current = false;
    setStatus('loading');
    setErrorMessage('');
  };

  const handleGoToGroups = () => {
    router.replace('/(tabs)/groups');
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Join Group', headerShown: false }} />
      <RNView style={[styles.container, { backgroundColor: colors.background }]}>
        {(status === 'loading' || status === 'joining') && (
          <RNView style={styles.content}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text variant="h2" style={styles.title}>Joining Group...</Text>
            <Text variant="body" color="muted" style={styles.subtitle}>
              Please wait while we add you to the group.
            </Text>
          </RNView>
        )}

        {status === 'success' && (
          <RNView style={styles.content}>
            <RNView style={[styles.iconContainer, { backgroundColor: colors.success + '20' }]}>
              <Icon name="check-circle" size="xl" customColor={colors.success} />
            </RNView>
            <Text variant="h2" style={styles.title}>Welcome!</Text>
            <Text variant="body" color="muted" style={styles.subtitle}>
              You've successfully joined{' '}
              <Text variant="body" weight="semibold">{groupName}</Text>
            </Text>
            <Text variant="caption" color="muted" style={styles.redirectText}>
              Redirecting to the group...
            </Text>
          </RNView>
        )}

        {status === 'error' && (
          <RNView style={styles.content}>
            <RNView style={[styles.iconContainer, { backgroundColor: colors.error + '20' }]}>
              <Icon name="times-circle" size="xl" customColor={colors.error} />
            </RNView>
            <Text variant="h2" style={styles.title}>Unable to Join</Text>
            <Text variant="body" color="muted" style={styles.subtitle}>{errorMessage}</Text>
            <RNView style={styles.actions}>
              <Button
                variant="primary"
                onPress={handleGoToGroups}
                fullWidth
              >
                Go to Groups
              </Button>
              <Button
                variant="outline"
                onPress={handleRetry}
                fullWidth
              >
                Try Again
              </Button>
            </RNView>
          </RNView>
        )}

        {status === 'unauthenticated' && (
          <RNView style={styles.content}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text variant="h2" style={styles.title}>Redirecting...</Text>
            <Text variant="body" color="muted" style={styles.subtitle}>
              Please sign in to continue.
            </Text>
          </RNView>
        )}
      </RNView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing[6],
  },
  content: {
    alignItems: 'center',
    maxWidth: 320,
  },
  iconContainer: {
    width: 96,
    height: 96,
    borderRadius: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: spacing[6],
  },
  title: {
    marginTop: spacing[4],
    marginBottom: spacing[2],
    textAlign: 'center',
  },
  subtitle: {
    textAlign: 'center',
    lineHeight: 24,
  },
  redirectText: {
    marginTop: spacing[4],
  },
  actions: {
    marginTop: spacing[6],
    gap: spacing[3],
    width: '100%',
  },
});
