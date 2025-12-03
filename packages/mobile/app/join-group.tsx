import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useState } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function JoinGroupScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const utils = trpc.useUtils();

  const [code, setCode] = useState('');

  const joinMutation = trpc.group.joinGroup.useMutation({
    onSuccess: (data) => {
      utils.group.list.invalidate();
      Alert.alert('Success', `You've joined "${data.group.name}"!`, [
        { text: 'View Group', onPress: () => router.replace(`/group/${data.group.id}`) },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleJoin = () => {
    const trimmedCode = code.trim().toUpperCase();
    if (!trimmedCode) {
      Alert.alert('Error', 'Please enter a join code');
      return;
    }
    joinMutation.mutate({ code: trimmedCode });
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Join Group',
          presentation: 'modal',
        }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={[styles.iconContainer, { backgroundColor: colors.tint + '20' }]}>
              <FontAwesome name="users" size={40} color={colors.tint} />
            </View>
            <Text style={styles.title}>Join a Group</Text>
            <Text style={styles.subtitle}>
              Enter the join code shared with you to join an existing group.
            </Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.label}>Join Code</Text>
            <TextInput
              style={[styles.codeInput, { color: colors.text, borderColor: colors.text + '30' }]}
              placeholder="ABCD1234"
              placeholderTextColor={colors.text + '40'}
              value={code}
              onChangeText={(text) => setCode(text.toUpperCase())}
              autoCapitalize="characters"
              autoCorrect={false}
              maxLength={8}
            />
            <Text style={[styles.hint, { color: colors.text + '60' }]}>
              Join codes are 8 characters long
            </Text>
          </View>

          <TouchableOpacity
            style={[
              styles.joinButton,
              { backgroundColor: colors.tint },
              (!code.trim() || joinMutation.isPending) && styles.joinButtonDisabled,
            ]}
            onPress={handleJoin}
            disabled={!code.trim() || joinMutation.isPending}
          >
            {joinMutation.isPending ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <FontAwesome name="sign-in" size={18} color="#fff" />
                <Text style={styles.joinButtonText}>Join Group</Text>
              </>
            )}
          </TouchableOpacity>

          <View style={[styles.divider, { backgroundColor: colors.text + '20' }]} />

          <View style={[styles.infoBox, { backgroundColor: colors.tint + '10' }]}>
            <FontAwesome name="info-circle" size={16} color={colors.tint} />
            <Text style={[styles.infoText, { color: colors.text }]}>
              Don't have a code? Ask a group admin to share one with you, or check your email for
              an invitation.
            </Text>
          </View>
        </View>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
  },
  iconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 15,
    opacity: 0.7,
    textAlign: 'center',
    lineHeight: 22,
  },
  form: {
    marginBottom: 24,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
    opacity: 0.8,
  },
  codeInput: {
    height: 60,
    borderWidth: 2,
    borderRadius: 12,
    paddingHorizontal: 20,
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 4,
    textAlign: 'center',
    fontFamily: 'SpaceMono',
  },
  hint: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  joinButton: {
    height: 54,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  joinButtonDisabled: {
    opacity: 0.5,
  },
  joinButtonText: {
    color: '#fff',
    fontSize: 17,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    marginVertical: 24,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    padding: 16,
    borderRadius: 12,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
});
