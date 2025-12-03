import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Share,
  TextInput,
  Keyboard,
} from 'react-native';
import { useState } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as Clipboard from 'expo-clipboard';

export default function InviteMembersScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];

  const [email, setEmail] = useState('');
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState<string | null>(null);

  const groupQuery = trpc.group.getById.useQuery({ id: groupId! }, { enabled: !!groupId });

  const generateLinkMutation = trpc.group.generateInviteLink.useMutation({
    onSuccess: (data) => {
      setInviteLink(data.url);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const generateCodeMutation = trpc.group.generateJoinCode.useMutation({
    onSuccess: (data) => {
      setJoinCode(data.code);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const sendEmailMutation = trpc.group.sendEmailInvite.useMutation({
    onSuccess: () => {
      setEmail('');
      Keyboard.dismiss();
      Alert.alert('Success', 'Invitation email sent!');
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleGenerateLink = () => {
    generateLinkMutation.mutate({ groupId: groupId! });
  };

  const handleGenerateCode = () => {
    generateCodeMutation.mutate({ groupId: groupId! });
  };

  const handleShareLink = async () => {
    if (!inviteLink) return;
    try {
      await Share.share({
        message: `Join my group "${groupQuery.data?.name}" on Dibgifts!\n\n${inviteLink}`,
        url: inviteLink,
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const handleCopyLink = async () => {
    if (!inviteLink) return;
    await Clipboard.setStringAsync(inviteLink);
    Alert.alert('Copied!', 'Invite link copied to clipboard');
  };

  const handleCopyCode = async () => {
    if (!joinCode) return;
    await Clipboard.setStringAsync(joinCode);
    Alert.alert('Copied!', 'Join code copied to clipboard');
  };

  const handleSendEmail = () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim() || !emailRegex.test(email.trim())) {
      Alert.alert('Error', 'Please enter a valid email address');
      return;
    }
    sendEmailMutation.mutate({
      groupId: groupId!,
      email: email.trim(),
      suggestedDisplayName: '',
    });
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Invite Members',
          presentation: 'modal',
        }}
      />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Share Link Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <FontAwesome name="link" size={20} color={colors.tint} />
            <Text style={styles.sectionTitle}>Share Invite Link</Text>
          </View>
          <Text style={styles.sectionDescription}>
            Anyone with this link can join your group
          </Text>

          {inviteLink ? (
            <View style={styles.linkContainer}>
              <Text style={[styles.linkText, { color: colors.text }]} numberOfLines={1}>
                {inviteLink}
              </Text>
              <View style={styles.linkActions}>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.tint }]}
                  onPress={handleShareLink}
                >
                  <FontAwesome name="share" size={16} color="#fff" />
                  <Text style={styles.actionButtonText}>Share</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionButton, { backgroundColor: colors.tint + '20' }]}
                  onPress={handleCopyLink}
                >
                  <FontAwesome name="copy" size={16} color={colors.tint} />
                  <Text style={[styles.actionButtonText, { color: colors.tint }]}>Copy</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.generateButton, { borderColor: colors.tint }]}
              onPress={handleGenerateLink}
              disabled={generateLinkMutation.isPending}
            >
              {generateLinkMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.tint} />
              ) : (
                <>
                  <FontAwesome name="magic" size={16} color={colors.tint} />
                  <Text style={[styles.generateButtonText, { color: colors.tint }]}>
                    Generate Invite Link
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Join Code Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <FontAwesome name="key" size={20} color={colors.tint} />
            <Text style={styles.sectionTitle}>Join Code</Text>
          </View>
          <Text style={styles.sectionDescription}>
            Share this code for people to enter when joining
          </Text>

          {joinCode ? (
            <View style={styles.codeContainer}>
              <Text style={[styles.codeText, { color: colors.tint }]}>{joinCode}</Text>
              <TouchableOpacity
                style={[styles.copyCodeButton, { backgroundColor: colors.tint + '20' }]}
                onPress={handleCopyCode}
              >
                <FontAwesome name="copy" size={16} color={colors.tint} />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.generateButton, { borderColor: colors.tint }]}
              onPress={handleGenerateCode}
              disabled={generateCodeMutation.isPending}
            >
              {generateCodeMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.tint} />
              ) : (
                <>
                  <FontAwesome name="key" size={16} color={colors.tint} />
                  <Text style={[styles.generateButtonText, { color: colors.tint }]}>
                    Generate Join Code
                  </Text>
                </>
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Email Invite Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <FontAwesome name="envelope" size={20} color={colors.tint} />
            <Text style={styles.sectionTitle}>Invite by Email</Text>
          </View>
          <Text style={styles.sectionDescription}>
            Send a direct invitation to someone's email
          </Text>

          <View style={styles.emailInputContainer}>
            <TextInput
              style={[styles.emailInput, { color: colors.text, borderColor: colors.text + '30' }]}
              placeholder="friend@example.com"
              placeholderTextColor={colors.text + '60'}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <TouchableOpacity
              style={[
                styles.sendButton,
                { backgroundColor: colors.tint },
                sendEmailMutation.isPending && styles.sendButtonDisabled,
              ]}
              onPress={handleSendEmail}
              disabled={sendEmailMutation.isPending || !email.trim()}
            >
              {sendEmailMutation.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <FontAwesome name="send" size={16} color="#fff" />
              )}
            </TouchableOpacity>
          </View>
        </View>

        {/* Info */}
        <View style={[styles.infoBox, { backgroundColor: colors.tint + '10' }]}>
          <FontAwesome name="info-circle" size={16} color={colors.tint} />
          <Text style={[styles.infoText, { color: colors.text }]}>
            Invite links and codes expire after 30 days. You can regenerate them at any time.
          </Text>
        </View>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  sectionDescription: {
    fontSize: 13,
    opacity: 0.6,
    marginBottom: 12,
    marginLeft: 30,
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 14,
    borderRadius: 12,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  generateButtonText: {
    fontSize: 15,
    fontWeight: '600',
  },
  linkContainer: {
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
    gap: 12,
  },
  linkText: {
    fontSize: 13,
    fontFamily: 'SpaceMono',
  },
  linkActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 10,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  codeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    backgroundColor: 'rgba(0,0,0,0.03)',
  },
  codeText: {
    fontSize: 28,
    fontWeight: 'bold',
    fontFamily: 'SpaceMono',
    letterSpacing: 4,
  },
  copyCodeButton: {
    padding: 12,
    borderRadius: 10,
  },
  emailInputContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  emailInput: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  sendButton: {
    width: 50,
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: 12,
    marginTop: 8,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.8,
  },
});
