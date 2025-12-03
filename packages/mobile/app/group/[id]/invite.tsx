/**
 * Invite Members Screen - Generate invite links, codes, and send emails
 */

import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  Pressable,
  ActivityIndicator,
  Alert,
  Share,
  TextInput,
  Keyboard,
  View as RNView,
} from 'react-native';
import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';
import * as Clipboard from 'expo-clipboard';

export default function InviteMembersScreen() {
  const { id: groupId } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();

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
      <ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
      >
        {/* Share Link Section */}
        <RNView style={styles.section}>
          <RNView style={styles.sectionHeader}>
            <Icon name="link" size="lg" customColor={colors.primary} />
            <Text variant="h4">Share Invite Link</Text>
          </RNView>
          <Text variant="caption" color="muted" style={styles.sectionDescription}>
            Anyone with this link can join your group
          </Text>

          {inviteLink ? (
            <RNView style={[styles.linkContainer, { backgroundColor: colors.surface }]}>
              <Text variant="caption" numberOfLines={1} style={styles.linkText}>
                {inviteLink}
              </Text>
              <RNView style={styles.linkActions}>
                <Pressable
                  style={[styles.actionButton, { backgroundColor: colors.primary }]}
                  onPress={handleShareLink}
                >
                  <Icon name="share" size="sm" customColor="#fff" />
                  <Text variant="label" style={styles.actionButtonText}>Share</Text>
                </Pressable>
                <Pressable
                  style={[styles.actionButton, { backgroundColor: colors.primary + '20' }]}
                  onPress={handleCopyLink}
                >
                  <Icon name="copy" size="sm" customColor={colors.primary} />
                  <Text variant="label" color="primary">Copy</Text>
                </Pressable>
              </RNView>
            </RNView>
          ) : (
            <Pressable
              style={[styles.generateButton, { borderColor: colors.primary }]}
              onPress={handleGenerateLink}
              disabled={generateLinkMutation.isPending}
            >
              {generateLinkMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
                  <Icon name="magic" size="sm" customColor={colors.primary} />
                  <Text variant="body" weight="semibold" color="primary">
                    Generate Invite Link
                  </Text>
                </>
              )}
            </Pressable>
          )}
        </RNView>

        {/* Join Code Section */}
        <RNView style={styles.section}>
          <RNView style={styles.sectionHeader}>
            <Icon name="key" size="lg" customColor={colors.primary} />
            <Text variant="h4">Join Code</Text>
          </RNView>
          <Text variant="caption" color="muted" style={styles.sectionDescription}>
            Share this code for people to enter when joining
          </Text>

          {joinCode ? (
            <RNView style={[styles.codeContainer, { backgroundColor: colors.surface }]}>
              <Text variant="h2" color="primary" style={styles.codeText}>{joinCode}</Text>
              <Pressable
                style={[styles.copyCodeButton, { backgroundColor: colors.primary + '20' }]}
                onPress={handleCopyCode}
              >
                <Icon name="copy" size="md" customColor={colors.primary} />
              </Pressable>
            </RNView>
          ) : (
            <Pressable
              style={[styles.generateButton, { borderColor: colors.primary }]}
              onPress={handleGenerateCode}
              disabled={generateCodeMutation.isPending}
            >
              {generateCodeMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <>
                  <Icon name="key" size="sm" customColor={colors.primary} />
                  <Text variant="body" weight="semibold" color="primary">
                    Generate Join Code
                  </Text>
                </>
              )}
            </Pressable>
          )}
        </RNView>

        {/* Email Invite Section */}
        <RNView style={styles.section}>
          <RNView style={styles.sectionHeader}>
            <Icon name="envelope" size="lg" customColor={colors.primary} />
            <Text variant="h4">Invite by Email</Text>
          </RNView>
          <Text variant="caption" color="muted" style={styles.sectionDescription}>
            Send a direct invitation to someone's email
          </Text>

          <RNView style={styles.emailInputContainer}>
            <TextInput
              style={[styles.emailInput, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
              placeholder="friend@example.com"
              placeholderTextColor={colors.textMuted}
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
            />
            <Pressable
              style={[
                styles.sendButton,
                { backgroundColor: colors.primary },
                (sendEmailMutation.isPending || !email.trim()) && styles.sendButtonDisabled,
              ]}
              onPress={handleSendEmail}
              disabled={sendEmailMutation.isPending || !email.trim()}
            >
              {sendEmailMutation.isPending ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Icon name="send" size="sm" customColor="#fff" />
              )}
            </Pressable>
          </RNView>
        </RNView>

        {/* Info */}
        <RNView style={[styles.infoBox, { backgroundColor: colors.primary + '10' }]}>
          <Icon name="info-circle" size="sm" customColor={colors.primary} />
          <Text variant="caption" color="muted" style={styles.infoText}>
            Invite links and codes expire after 30 days. You can regenerate them at any time.
          </Text>
        </RNView>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
  },
  section: {
    marginBottom: spacing[6],
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2.5],
    marginBottom: spacing[1],
  },
  sectionDescription: {
    marginBottom: spacing[3],
    marginLeft: spacing[8],
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  linkContainer: {
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    gap: spacing[3],
  },
  linkText: {
    fontFamily: 'SpaceMono',
  },
  linkActions: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    padding: spacing[3],
    borderRadius: borderRadius.md,
  },
  actionButtonText: {
    color: '#fff',
  },
  codeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[4],
    borderRadius: borderRadius.lg,
  },
  codeText: {
    fontFamily: 'SpaceMono',
    letterSpacing: 4,
  },
  copyCodeButton: {
    padding: spacing[3],
    borderRadius: borderRadius.md,
  },
  emailInputContainer: {
    flexDirection: 'row',
    gap: spacing[2.5],
  },
  emailInput: {
    flex: 1,
    height: 50,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    fontSize: 16,
  },
  sendButton: {
    width: 50,
    height: 50,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.5,
  },
  infoBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[2.5],
    padding: spacing[3.5],
    borderRadius: borderRadius.lg,
    marginTop: spacing[2],
  },
  infoText: {
    flex: 1,
    lineHeight: 18,
  },
});
