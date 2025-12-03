import { Stack, router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

type JoinStatus = 'loading' | 'joining' | 'success' | 'error' | 'unauthenticated';

export default function InviteScreen() {
  const { token, code } = useLocalSearchParams<{ token?: string; code?: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
      <View style={styles.container}>
        {(status === 'loading' || status === 'joining') && (
          <View style={styles.content}>
            <ActivityIndicator size="large" color={colors.tint} />
            <Text style={styles.title}>Joining Group...</Text>
            <Text style={styles.subtitle}>Please wait while we add you to the group.</Text>
          </View>
        )}

        {status === 'success' && (
          <View style={styles.content}>
            <View style={[styles.iconContainer, { backgroundColor: '#22c55e20' }]}>
              <FontAwesome name="check-circle" size={48} color="#22c55e" />
            </View>
            <Text style={styles.title}>Welcome!</Text>
            <Text style={styles.subtitle}>
              You've successfully joined{' '}
              <Text style={styles.groupName}>{groupName}</Text>
            </Text>
            <Text style={styles.redirectText}>Redirecting to the group...</Text>
          </View>
        )}

        {status === 'error' && (
          <View style={styles.content}>
            <View style={[styles.iconContainer, { backgroundColor: '#ef444420' }]}>
              <FontAwesome name="times-circle" size={48} color="#ef4444" />
            </View>
            <Text style={styles.title}>Unable to Join</Text>
            <Text style={styles.subtitle}>{errorMessage}</Text>
            <View style={styles.actions}>
              <View
                style={[styles.button, { backgroundColor: colors.tint }]}
                onTouchEnd={handleGoToGroups}
              >
                <Text style={styles.buttonText}>Go to Groups</Text>
              </View>
              <View
                style={[styles.buttonOutline, { borderColor: colors.tint }]}
                onTouchEnd={handleRetry}
              >
                <Text style={[styles.buttonOutlineText, { color: colors.tint }]}>Try Again</Text>
              </View>
            </View>
          </View>
        )}

        {status === 'unauthenticated' && (
          <View style={styles.content}>
            <ActivityIndicator size="large" color={colors.tint} />
            <Text style={styles.title}>Redirecting...</Text>
            <Text style={styles.subtitle}>Please sign in to continue.</Text>
          </View>
        )}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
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
    marginBottom: 24,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    opacity: 0.7,
    textAlign: 'center',
    lineHeight: 24,
  },
  groupName: {
    fontWeight: '600',
  },
  redirectText: {
    fontSize: 14,
    opacity: 0.5,
    marginTop: 16,
  },
  actions: {
    marginTop: 24,
    gap: 12,
    width: '100%',
  },
  button: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonOutline: {
    paddingVertical: 14,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 2,
  },
  buttonOutlineText: {
    fontSize: 16,
    fontWeight: '600',
  },
});
