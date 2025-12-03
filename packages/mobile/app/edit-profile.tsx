/**
 * Edit Profile Screen - Update user profile information
 */

import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
  Pressable,
  View as RNView,
} from 'react-native';
import { useState, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Switch, Button, PageLoading } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';
import * as ImagePicker from 'expo-image-picker';

export default function EditProfileScreen() {
  const colors = useThemeColors();
  const { user, refreshUser } = useAuth();
  const utils = trpc.useUtils();

  const [displayName, setDisplayName] = useState(user?.name || '');
  const [birthDate, setBirthDate] = useState('');
  const [showAge, setShowAge] = useState(false);
  const [giftPreferences, setGiftPreferences] = useState('');
  const [avatarUri, setAvatarUri] = useState<string | null>(null);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  // Fetch full profile data
  const profileQuery = trpc.user.me.useQuery(undefined, {
    enabled: !!user,
  });

  useEffect(() => {
    if (profileQuery.data) {
      setDisplayName(profileQuery.data.displayName || '');
      setBirthDate(profileQuery.data.birthDate ? new Date(profileQuery.data.birthDate).toISOString().split('T')[0] : '');
      setShowAge(profileQuery.data.showAge || false);
      setGiftPreferences(profileQuery.data.giftPreferences || '');
    }
  }, [profileQuery.data]);

  const updateMutation = trpc.user.updateProfile.useMutation({
    onSuccess: () => {
      refreshUser?.();
      utils.user.me.invalidate();
      Alert.alert('Success', 'Profile updated!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const uploadAvatarMutation = trpc.user.uploadAvatar.useMutation({
    onSuccess: () => {
      refreshUser?.();
      utils.user.me.invalidate();
    },
    onError: (error) => {
      Alert.alert('Error', `Failed to upload avatar: ${error.message}`);
    },
  });

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission Required', 'Please allow access to your photos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      setAvatarUri(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    // Upload avatar if a new one was selected
    if (avatarUri && avatarUri !== user?.image) {
      try {
        setIsUploadingAvatar(true);
        const response = await fetch(avatarUri);
        const blob = await response.blob();
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
        const imageData = await base64Promise;

        await uploadAvatarMutation.mutateAsync({
          imageData,
          filename: `avatar-${Date.now()}.jpg`,
        });
      } catch (error) {
        Alert.alert('Error', 'Failed to upload avatar. Please try again.');
        setIsUploadingAvatar(false);
        return;
      }
      setIsUploadingAvatar(false);
    }

    updateMutation.mutate({
      displayName: displayName.trim() || undefined,
      birthDate: birthDate || undefined,
      showAge,
      giftPreferences: giftPreferences.trim() || undefined,
    });
  };

  const currentAvatar = avatarUri || user?.image;
  const isSubmitting = updateMutation.isPending || isUploadingAvatar;

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Edit Profile',
          presentation: 'modal',
          headerRight: () => (
            <Pressable
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={styles.headerButton}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text variant="body" weight="semibold" color="primary">Save</Text>
              )}
            </Pressable>
          ),
        }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
          {profileQuery.isLoading ? (
            <PageLoading text="Loading profile..." />
          ) : (
            <RNView style={styles.form}>
              {/* Avatar */}
              <Pressable style={styles.avatarContainer} onPress={pickImage}>
                {currentAvatar ? (
                  <Image source={{ uri: currentAvatar }} style={styles.avatar} />
                ) : (
                  <RNView style={[styles.avatarPlaceholder, { backgroundColor: colors.primary + '20' }]}>
                    <Icon name="user" size="xl" customColor={colors.primary} />
                  </RNView>
                )}
                <RNView style={[styles.editBadge, { backgroundColor: colors.primary }]}>
                  <Icon name="camera" size="xs" customColor="#fff" />
                </RNView>
              </Pressable>
              <Text variant="caption" color="muted" style={styles.avatarHint}>
                Tap to change photo
              </Text>

              {/* Display Name */}
              <RNView style={styles.field}>
                <Text variant="label" style={styles.label}>Display Name</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                  placeholder="Your name"
                  placeholderTextColor={colors.textMuted}
                  value={displayName}
                  onChangeText={setDisplayName}
                />
              </RNView>

              {/* Email (read-only) */}
              <RNView style={styles.field}>
                <Text variant="label" style={styles.label}>Email</Text>
                <RNView style={[styles.readOnlyField, { borderColor: colors.border, backgroundColor: colors.surface }]}>
                  <Text variant="body" color="muted">{user?.email}</Text>
                  <Icon name="lock" size="sm" color="muted" />
                </RNView>
              </RNView>

              {/* Birth Date */}
              <RNView style={styles.field}>
                <Text variant="label" style={styles.label}>Birthday</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.textMuted}
                  value={birthDate}
                  onChangeText={setBirthDate}
                />
                <RNView style={[styles.showAgeRow, { borderTopColor: colors.border }]}>
                  <RNView style={styles.showAgeText}>
                    <Text variant="body" weight="medium">Show age</Text>
                    <Text variant="caption" color="muted">
                      {showAge ? 'Your age will be visible on birthday lists' : 'Only your birthday (not age) will be shown'}
                    </Text>
                  </RNView>
                  <Switch
                    value={showAge}
                    onValueChange={setShowAge}
                  />
                </RNView>
              </RNView>

              {/* Gift Preferences */}
              <RNView style={styles.field}>
                <Text variant="label" style={styles.label}>Gift Preferences</Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.textArea,
                    { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
                  ]}
                  placeholder="What kinds of gifts do you like? Any allergies or things to avoid?"
                  placeholderTextColor={colors.textMuted}
                  value={giftPreferences}
                  onChangeText={setGiftPreferences}
                  multiline
                  numberOfLines={4}
                />
              </RNView>
            </RNView>
          )}

          <Button
            variant="primary"
            onPress={handleSubmit}
            disabled={isSubmitting}
            fullWidth
            style={styles.submitButton}
          >
            {isSubmitting
              ? isUploadingAvatar ? 'Uploading...' : 'Saving...'
              : 'Save Changes'
            }
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  content: {
    padding: spacing[4],
  },
  headerButton: {
    paddingHorizontal: spacing[2],
  },
  form: {
    gap: spacing[5],
  },
  avatarContainer: {
    alignSelf: 'center',
    position: 'relative',
    marginTop: spacing[2],
  },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  avatarPlaceholder: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 3,
    borderColor: '#fff',
  },
  avatarHint: {
    textAlign: 'center',
    marginTop: -spacing[2],
    marginBottom: spacing[2],
  },
  field: {
    gap: spacing[1.5],
  },
  label: {
    marginLeft: spacing[1],
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing[4],
    fontSize: 16,
  },
  textArea: {
    height: 120,
    paddingTop: spacing[3],
    textAlignVertical: 'top',
  },
  readOnlyField: {
    height: 50,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing[4],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    opacity: 0.7,
  },
  showAgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing[3],
    paddingTop: spacing[3],
    borderTopWidth: 1,
  },
  showAgeText: {
    flex: 1,
    marginRight: spacing[3],
    gap: spacing[0.5],
  },
  submitButton: {
    marginTop: spacing[6],
  },
});
