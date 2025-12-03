import { Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
  Switch,
} from 'react-native';
import { useState, useEffect } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useAuth } from '@/lib/auth';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as ImagePicker from 'expo-image-picker';

export default function EditProfileScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
            <TouchableOpacity
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={styles.headerButton}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={colors.tint} />
              ) : (
                <Text style={[styles.saveText, { color: colors.tint }]}>Save</Text>
              )}
            </TouchableOpacity>
          ),
        }}
      />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
          {profileQuery.isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.tint} />
            </View>
          ) : (
            <View style={styles.form}>
              {/* Avatar */}
              <TouchableOpacity style={styles.avatarContainer} onPress={pickImage}>
                {currentAvatar ? (
                  <Image source={{ uri: currentAvatar }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatarPlaceholder, { backgroundColor: colors.tint + '20' }]}>
                    <FontAwesome name="user" size={40} color={colors.tint} />
                  </View>
                )}
                <View style={[styles.editBadge, { backgroundColor: colors.tint }]}>
                  <FontAwesome name="camera" size={12} color="#fff" />
                </View>
              </TouchableOpacity>
              <Text style={[styles.avatarHint, { color: colors.text + '60' }]}>
                Tap to change photo
              </Text>

              {/* Display Name */}
              <View style={styles.field}>
                <Text style={styles.label}>Display Name</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                  placeholder="Your name"
                  placeholderTextColor={colors.text + '60'}
                  value={displayName}
                  onChangeText={setDisplayName}
                />
              </View>

              {/* Email (read-only) */}
              <View style={styles.field}>
                <Text style={styles.label}>Email</Text>
                <View style={[styles.readOnlyField, { borderColor: colors.text + '20' }]}>
                  <Text style={[styles.readOnlyText, { color: colors.text + '80' }]}>
                    {user?.email}
                  </Text>
                  <FontAwesome name="lock" size={14} color={colors.text + '40'} />
                </View>
              </View>

              {/* Birth Date */}
              <View style={styles.field}>
                <Text style={styles.label}>Birthday</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor={colors.text + '60'}
                  value={birthDate}
                  onChangeText={setBirthDate}
                />
                <View style={styles.showAgeRow}>
                  <View style={styles.showAgeText}>
                    <Text style={[styles.showAgeLabel, { color: colors.text }]}>Show age</Text>
                    <Text style={[styles.hint, { color: colors.text + '50' }]}>
                      {showAge ? 'Your age will be visible on birthday lists' : 'Only your birthday (not age) will be shown'}
                    </Text>
                  </View>
                  <Switch
                    value={showAge}
                    onValueChange={setShowAge}
                    trackColor={{ false: colors.text + '20', true: colors.tint + '60' }}
                    thumbColor={showAge ? colors.tint : '#f4f3f4'}
                  />
                </View>
              </View>

              {/* Gift Preferences */}
              <View style={styles.field}>
                <Text style={styles.label}>Gift Preferences</Text>
                <TextInput
                  style={[
                    styles.input,
                    styles.textArea,
                    { color: colors.text, borderColor: colors.text + '30' },
                  ]}
                  placeholder="What kinds of gifts do you like? Any allergies or things to avoid?"
                  placeholderTextColor={colors.text + '60'}
                  value={giftPreferences}
                  onChangeText={setGiftPreferences}
                  multiline
                  numberOfLines={4}
                />
              </View>
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.submitButton,
              { backgroundColor: colors.tint },
              isSubmitting && styles.submitButtonDisabled,
            ]}
            onPress={handleSubmit}
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <View style={styles.submitButtonLoading}>
                <ActivityIndicator color="#fff" />
                <Text style={styles.submitButtonText}>
                  {isUploadingAvatar ? 'Uploading...' : 'Saving...'}
                </Text>
              </View>
            ) : (
              <Text style={styles.submitButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>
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
    padding: 16,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  headerButton: {
    paddingHorizontal: 8,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '600',
  },
  form: {
    gap: 20,
  },
  avatarContainer: {
    alignSelf: 'center',
    position: 'relative',
    marginTop: 8,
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
    fontSize: 13,
    marginTop: -8,
    marginBottom: 8,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    opacity: 0.8,
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
  },
  textArea: {
    height: 120,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  readOnlyField: {
    height: 50,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0,0,0,0.02)',
  },
  readOnlyText: {
    fontSize: 16,
  },
  hint: {
    fontSize: 12,
    marginTop: 4,
  },
  showAgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.05)',
  },
  showAgeText: {
    flex: 1,
    marginRight: 12,
  },
  showAgeLabel: {
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 2,
  },
  submitButton: {
    height: 50,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonLoading: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
