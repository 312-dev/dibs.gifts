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
} from 'react-native';
import { useState, useRef, useCallback } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as ImagePicker from 'expo-image-picker';

export default function AddItemScreen() {
  const { id: wishlistId } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [metadataImageUrl, setMetadataImageUrl] = useState<string | null>(null);
  const lastFetchedUrl = useRef<string>('');

  const uploadImageMutation = trpc.item.uploadItemImage.useMutation();

  const createMutation = trpc.item.create.useMutation({
    onSuccess: () => {
      utils.item.listByWishlist.invalidate({ wishlistId });
      Alert.alert('Success', 'Item added to your wishlist!', [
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

  // Fetch URL metadata when URL field loses focus
  const handleUrlBlur = useCallback(async () => {
    const trimmedUrl = url.trim();

    // Skip if empty, same as last fetch, or invalid URL
    if (!trimmedUrl || trimmedUrl === lastFetchedUrl.current) {
      return;
    }

    // Basic URL validation
    try {
      new URL(trimmedUrl.startsWith('http') ? trimmedUrl : `https://${trimmedUrl}`);
    } catch {
      return;
    }

    lastFetchedUrl.current = trimmedUrl;
    setIsFetchingMetadata(true);

    try {
      // Step 1: Try to expand shortened URLs
      let urlToFetch = trimmedUrl;
      try {
        const expandResult = await utils.item.expandUrl.fetch({ url: trimmedUrl });
        if (expandResult.expanded) {
          urlToFetch = expandResult.url;
          setUrl(expandResult.url);
          lastFetchedUrl.current = expandResult.url;
        }
      } catch {
        // Continue with original URL if expansion fails
      }

      // Step 2: Fetch metadata
      const result = await utils.item.fetchMetadata.fetch({ url: urlToFetch });

      if (result.success && result.data) {
        // Auto-fill name if empty
        if (!name && result.data.title) {
          setName(result.data.title);
        }

        // Auto-fill price if empty
        if (!price && result.data.price) {
          setPrice(result.data.price.toString());
        }

        // Auto-fill description if empty
        if (!description && result.data.description) {
          setDescription(result.data.description);
        }

        // Set metadata image if no user-selected image
        if (!imageUri && result.data.image) {
          setMetadataImageUrl(result.data.image);
        }
      }
    } catch (error) {
      // Silently fail - metadata fetch is optional
      console.log('Failed to fetch URL metadata:', error);
    } finally {
      setIsFetchingMetadata(false);
    }
  }, [url, name, price, description, imageUri, utils]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter an item name');
      return;
    }

    let thumbnailUrl: string | undefined;

    // Upload image if one was selected from camera/gallery
    if (imageUri) {
      try {
        setIsUploadingImage(true);
        // Read the image as base64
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
          filename: `item-${Date.now()}.jpg`,
        });
        thumbnailUrl = uploadResult.url;
      } catch (error) {
        Alert.alert('Error', 'Failed to upload image. Please try again.');
        setIsUploadingImage(false);
        return;
      }
      setIsUploadingImage(false);
    } else if (metadataImageUrl) {
      // Use the metadata image URL directly
      thumbnailUrl = metadataImageUrl;
    }

    createMutation.mutate({
      wishlistId: wishlistId!,
      name: name.trim(),
      price: price ? parseFloat(price) : undefined,
      url: url.trim() || undefined,
      notes: (description.trim() || notes.trim()) || undefined,
      thumbnailUrl,
    });
  };

  const isSubmitting = createMutation.isPending || isUploadingImage;

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Add Item',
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
          <View style={styles.form}>
            {/* Image Picker */}
            <TouchableOpacity
              style={[
                styles.imagePicker,
                { borderColor: colors.text + '30' },
                (imageUri || metadataImageUrl) && styles.imagePickerWithImage,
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
              ) : metadataImageUrl ? (
                <View style={styles.imageContainer}>
                  <Image source={{ uri: metadataImageUrl }} style={styles.previewImage} />
                  <View style={[styles.metadataImageBadge, { backgroundColor: colors.tint }]}>
                    <FontAwesome name="link" size={10} color="#fff" />
                    <Text style={styles.metadataImageBadgeText}>From URL</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.removeImageButton}
                    onPress={() => setMetadataImageUrl(null)}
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
              <Text style={styles.label}>Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="What do you want?"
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
              <View style={styles.labelRow}>
                <Text style={styles.label}>Link (URL)</Text>
                {isFetchingMetadata && (
                  <View style={styles.fetchingIndicator}>
                    <ActivityIndicator size="small" color={colors.tint} />
                    <Text style={[styles.fetchingText, { color: colors.tint }]}>
                      Fetching details...
                    </Text>
                  </View>
                )}
              </View>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="Paste a link to auto-fill details"
                placeholderTextColor={colors.text + '60'}
                value={url}
                onChangeText={(text) => {
                  setUrl(text);
                  // Clear metadata image if URL is cleared
                  if (!text.trim()) {
                    setMetadataImageUrl(null);
                  }
                }}
                onBlur={handleUrlBlur}
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text style={[styles.hint, { color: colors.text + '50' }]}>
                Product details will be auto-filled from the link
              </Text>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Description</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.text + '30' },
                ]}
                placeholder="Add details about this item..."
                placeholderTextColor={colors.text + '60'}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Private Notes</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.text + '30' },
                ]}
                placeholder="Notes only you can see..."
                placeholderTextColor={colors.text + '60'}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={2}
              />
              <Text style={styles.hint}>These notes are private and won't be shown to others</Text>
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
                  {isUploadingImage ? 'Uploading...' : 'Saving...'}
                </Text>
              </View>
            ) : (
              <Text style={styles.submitButtonText}>Add Item</Text>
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
  metadataImageBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  metadataImageBadgeText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  field: {
    gap: 6,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fetchingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  fetchingText: {
    fontSize: 12,
    fontWeight: '500',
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
  hint: {
    fontSize: 12,
    opacity: 0.5,
    marginTop: 4,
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
