import { useLocalSearchParams, Stack, router } from 'expo-router';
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
import { useState } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as ImagePicker from 'expo-image-picker';

export default function SuggestGiftScreen() {
  const { id: wishlistId } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [autoDib, setAutoDib] = useState(true);
  const [allowGroupDibs, setAllowGroupDibs] = useState(false);

  const uploadImageMutation = trpc.item.uploadItemImage.useMutation();

  const createMutation = trpc.item.create.useMutation({
    onSuccess: () => {
      utils.item.listByWishlist.invalidate({ wishlistId });
      Alert.alert('Success', 'Gift idea suggested!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission Required', 'Please allow access to your photos to add images.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const takePhoto = async () => {
    const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission Required', 'Please allow access to your camera to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const showImageOptions = () => {
    Alert.alert('Add Image', 'Choose an option', [
      { text: 'Take Photo', onPress: takePhoto },
      { text: 'Choose from Library', onPress: pickImage },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter a gift name');
      return;
    }

    let thumbnailUrl: string | undefined;

    // Upload image if one was selected
    if (imageUri) {
      try {
        setIsUploadingImage(true);
        const response = await fetch(imageUri);
        const blob = await response.blob();
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
        const imageData = await base64Promise;

        const uploadResult = await uploadImageMutation.mutateAsync({
          imageData,
          filename: `gift-idea-${Date.now()}.jpg`,
        });
        thumbnailUrl = uploadResult.url;
      } catch (error) {
        Alert.alert('Error', 'Failed to upload image. Please try again.');
        setIsUploadingImage(false);
        return;
      }
      setIsUploadingImage(false);
    }

    createMutation.mutate({
      wishlistId: wishlistId!,
      name: name.trim(),
      price: price ? parseFloat(price) : undefined,
      url: url.trim() || undefined,
      notes: notes.trim() || undefined,
      thumbnailUrl,
      type: 'GIFT_IDEA',
    });
  };

  const isSubmitting = createMutation.isPending || isUploadingImage;

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Suggest Gift',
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
                <Text style={[styles.saveText, { color: colors.tint }]}>Suggest</Text>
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
          {/* Info Banner */}
          <View style={[styles.infoBanner, { backgroundColor: colors.tint + '10' }]}>
            <FontAwesome name="lightbulb-o" size={20} color={colors.tint} />
            <View style={styles.infoBannerContent}>
              <Text style={[styles.infoBannerTitle, { color: colors.tint }]}>
                Suggest a Gift Idea
              </Text>
              <Text style={[styles.infoBannerText, { color: colors.text + '70' }]}>
                This gift idea will be visible to others who can see this wishlist, but hidden from
                the wishlist owner.
              </Text>
            </View>
          </View>

          <View style={styles.form}>
            {/* Image Picker */}
            <TouchableOpacity
              style={[
                styles.imagePicker,
                { borderColor: colors.text + '30' },
                imageUri && styles.imagePickerWithImage,
              ]}
              onPress={showImageOptions}
              activeOpacity={0.7}
            >
              {imageUri ? (
                <View style={styles.imageContainer}>
                  <Image source={{ uri: imageUri }} style={styles.previewImage} />
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => setImageUri(null)}
                  >
                    <FontAwesome name="times-circle" size={24} color="#ef4444" />
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.imagePickerContent}>
                  <FontAwesome name="camera" size={32} color={colors.text + '40'} />
                  <Text style={[styles.imagePickerText, { color: colors.text + '60' }]}>
                    Add Photo
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <View style={styles.field}>
              <Text style={styles.label}>Gift Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="What gift are you suggesting?"
                placeholderTextColor={colors.text + '60'}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Price</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="0.00"
                placeholderTextColor={colors.text + '60'}
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Link (URL)</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="https://..."
                placeholderTextColor={colors.text + '60'}
                value={url}
                onChangeText={setUrl}
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Notes</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.text + '30' },
                ]}
                placeholder="Why is this a good gift idea?"
                placeholderTextColor={colors.text + '60'}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
              />
            </View>

            {/* Dib Options */}
            <View style={[styles.optionCard, { borderColor: colors.text + '20' }]}>
              <View style={styles.optionRow}>
                <View style={styles.optionInfo}>
                  <Text style={styles.optionTitle}>Claim this item</Text>
                  <Text style={[styles.optionDescription, { color: colors.text + '60' }]}>
                    Automatically mark this as "dibbed" by you
                  </Text>
                </View>
                <Switch
                  value={autoDib}
                  onValueChange={setAutoDib}
                  trackColor={{ false: colors.text + '20', true: colors.tint + '50' }}
                  thumbColor={autoDib ? colors.tint : '#f4f3f4'}
                />
              </View>

              {autoDib && (
                <View style={[styles.optionRow, styles.optionRowBorder, { borderColor: colors.text + '15' }]}>
                  <View style={styles.optionInfo}>
                    <Text style={styles.optionTitle}>Allow chip-in</Text>
                    <Text style={[styles.optionDescription, { color: colors.text + '60' }]}>
                      Let others contribute to this gift
                    </Text>
                  </View>
                  <Switch
                    value={allowGroupDibs}
                    onValueChange={setAllowGroupDibs}
                    trackColor={{ false: colors.text + '20', true: colors.tint + '50' }}
                    thumbColor={allowGroupDibs ? colors.tint : '#f4f3f4'}
                  />
                </View>
              )}
            </View>
          </View>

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
                  {isUploadingImage ? 'Uploading...' : 'Suggesting...'}
                </Text>
              </View>
            ) : (
              <Text style={styles.submitButtonText}>Suggest Gift Idea</Text>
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
  headerButton: {
    paddingHorizontal: 8,
  },
  saveText: {
    fontSize: 16,
    fontWeight: '600',
  },
  infoBanner: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    gap: 12,
  },
  infoBannerContent: {
    flex: 1,
  },
  infoBannerTitle: {
    fontSize: 15,
    fontWeight: '600',
    marginBottom: 4,
  },
  infoBannerText: {
    fontSize: 13,
    lineHeight: 18,
  },
  form: {
    gap: 20,
  },
  imagePicker: {
    height: 160,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  imagePickerWithImage: {
    borderStyle: 'solid',
    borderWidth: 0,
  },
  imagePickerContent: {
    alignItems: 'center',
    gap: 8,
  },
  imagePickerText: {
    fontSize: 14,
    fontWeight: '500',
  },
  imageContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 12,
  },
  removeImageButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: 'white',
    borderRadius: 12,
  },
  field: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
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
    height: 100,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  optionCard: {
    borderWidth: 1,
    borderRadius: 12,
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
  },
  optionRowBorder: {
    borderTopWidth: 1,
  },
  optionInfo: {
    flex: 1,
    marginRight: 12,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '500',
    marginBottom: 2,
  },
  optionDescription: {
    fontSize: 13,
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
