/**
 * Add Item Screen - Add new items to a wishlist
 */

import { useLocalSearchParams, Stack, router } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
  Image,
  View as RNView,
} from 'react-native';
import { useState, useRef, useCallback, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';
import * as ImagePicker from 'expo-image-picker';

export default function AddItemScreen() {
  const { id: wishlistId, sharedUrl } = useLocalSearchParams<{ id: string; sharedUrl?: string }>();
  const colors = useThemeColors();
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [url, setUrl] = useState(sharedUrl || '');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [metadataImageUrl, setMetadataImageUrl] = useState<string | null>(null);
  const lastFetchedUrl = useRef<string>('');
  const hasAutoFetchedSharedUrl = useRef(false);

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

  // Auto-fetch metadata when sharedUrl is provided
  useEffect(() => {
    if (sharedUrl && !hasAutoFetchedSharedUrl.current) {
      hasAutoFetchedSharedUrl.current = true;
      // Trigger metadata fetch after a short delay to ensure component is mounted
      const timer = setTimeout(() => {
        handleUrlBlur();
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [sharedUrl]);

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

  const handleUrlBlur = useCallback(async () => {
    const trimmedUrl = url.trim();

    if (!trimmedUrl || trimmedUrl === lastFetchedUrl.current) {
      return;
    }

    try {
      new URL(trimmedUrl.startsWith('http') ? trimmedUrl : `https://${trimmedUrl}`);
    } catch {
      return;
    }

    lastFetchedUrl.current = trimmedUrl;
    setIsFetchingMetadata(true);

    try {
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

      const result = await utils.item.fetchMetadata.fetch({ url: urlToFetch });

      if (result.success && result.data) {
        if (!name && result.data.title) {
          setName(result.data.title);
        }
        if (!price && result.data.price) {
          setPrice(result.data.price.toString());
        }
        if (!description && result.data.description) {
          setDescription(result.data.description);
        }
        if (!imageUri && result.data.image) {
          setMetadataImageUrl(result.data.image);
        }
      }
    } catch (error) {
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
          <RNView style={styles.form}>
            {/* Image Picker */}
            <Pressable
              style={[
                styles.imagePicker,
                { borderColor: colors.border },
                (imageUri || metadataImageUrl) && styles.imagePickerWithImage,
              ]}
              onPress={showImageOptions}
            >
              {imageUri ? (
                <RNView style={styles.imageContainer}>
                  <Image source={{ uri: imageUri }} style={styles.previewImage} />
                  <Pressable
                    style={styles.removeImageButton}
                    onPress={() => setImageUri(null)}
                  >
                    <Icon name="times-circle" size="lg" customColor={colors.error} />
                  </Pressable>
                </RNView>
              ) : metadataImageUrl ? (
                <RNView style={styles.imageContainer}>
                  <Image source={{ uri: metadataImageUrl }} style={styles.previewImage} />
                  <RNView style={[styles.metadataImageBadge, { backgroundColor: colors.primary }]}>
                    <Icon name="link" size="xs" customColor="#fff" />
                    <Text variant="caption" style={styles.metadataImageBadgeText}>From URL</Text>
                  </RNView>
                  <Pressable
                    style={styles.removeImageButton}
                    onPress={() => setMetadataImageUrl(null)}
                  >
                    <Icon name="times-circle" size="lg" customColor={colors.error} />
                  </Pressable>
                </RNView>
              ) : (
                <RNView style={styles.imagePickerContent}>
                  <Icon name="camera" size="xl" color="muted" />
                  <Text variant="body" color="muted">Add Photo</Text>
                </RNView>
              )}
            </Pressable>

            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="What do you want?"
                placeholderTextColor={colors.textMuted}
                value={name}
                onChangeText={setName}
                autoFocus
              />
            </RNView>

            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Price</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="0.00"
                placeholderTextColor={colors.textMuted}
                value={price}
                onChangeText={setPrice}
                keyboardType="decimal-pad"
              />
            </RNView>

            <RNView style={styles.field}>
              <RNView style={styles.labelRow}>
                <Text variant="label" color="muted">Link (URL)</Text>
                {isFetchingMetadata && (
                  <RNView style={styles.fetchingIndicator}>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <Text variant="caption" color="primary">Fetching details...</Text>
                  </RNView>
                )}
              </RNView>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="Paste a link to auto-fill details"
                placeholderTextColor={colors.textMuted}
                value={url}
                onChangeText={(text) => {
                  setUrl(text);
                  if (!text.trim()) {
                    setMetadataImageUrl(null);
                  }
                }}
                onBlur={handleUrlBlur}
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
              />
              <Text variant="caption" color="muted" style={styles.hint}>
                Product details will be auto-filled from the link
              </Text>
            </RNView>

            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Description</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
                ]}
                placeholder="Add details about this item..."
                placeholderTextColor={colors.textMuted}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={3}
              />
            </RNView>

            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Private Notes</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  styles.textAreaSmall,
                  { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
                ]}
                placeholder="Notes only you can see..."
                placeholderTextColor={colors.textMuted}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={2}
              />
              <Text variant="caption" color="muted" style={styles.hint}>
                These notes are private and won't be shown to others
              </Text>
            </RNView>
          </RNView>

          <Button
            variant="primary"
            onPress={handleSubmit}
            disabled={isSubmitting}
            loading={isSubmitting}
            fullWidth
            style={styles.submitButton}
          >
            {isUploadingImage ? 'Uploading...' : 'Add Item'}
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
  imagePicker: {
    height: 160,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderRadius: borderRadius.lg,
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
    gap: spacing[2],
  },
  imageContainer: {
    width: '100%',
    height: '100%',
    position: 'relative',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: borderRadius.lg,
  },
  removeImageButton: {
    position: 'absolute',
    top: spacing[2],
    right: spacing[2],
    backgroundColor: 'white',
    borderRadius: 12,
  },
  metadataImageBadge: {
    position: 'absolute',
    bottom: spacing[2],
    left: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[1],
    borderRadius: borderRadius.md,
  },
  metadataImageBadgeText: {
    color: '#fff',
  },
  field: {
    gap: spacing[1.5],
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fetchingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1.5],
  },
  label: {
    marginLeft: spacing[1],
  },
  input: {
    height: 50,
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing[4],
    fontSize: 16,
  },
  textArea: {
    height: 100,
    paddingTop: spacing[3],
    textAlignVertical: 'top',
  },
  textAreaSmall: {
    height: 80,
  },
  hint: {
    marginTop: spacing[1],
    marginLeft: spacing[1],
  },
  submitButton: {
    marginTop: spacing[6],
  },
});
