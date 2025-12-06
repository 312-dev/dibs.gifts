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
import { useState, useEffect, useCallback, useRef } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button, PageLoading } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';
import * as ImagePicker from 'expo-image-picker';

export default function EditItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
  const utils = trpc.useUtils();

  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [url, setUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [size, setSize] = useState('');
  const [color, setColor] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [existingImageUrl, setExistingImageUrl] = useState<string | null>(null);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [imageChanged, setImageChanged] = useState(false);
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [metadataImageUrl, setMetadataImageUrl] = useState<string | null>(null);
  const lastFetchedUrl = useRef<string>('');
  const originalUrl = useRef<string>('');

  // Fetch existing item data
  const itemQuery = trpc.item.getById.useQuery({ id: id! }, { enabled: !!id });

  const uploadImageMutation = trpc.item.uploadItemImage.useMutation();

  const updateMutation = trpc.item.update.useMutation({
    onSuccess: () => {
      utils.item.getById.invalidate({ id });
      Alert.alert('Success', 'Item updated!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const deleteMutation = trpc.item.delete.useMutation({
    onSuccess: () => {
      utils.wishlist.getById.invalidate();
      Alert.alert('Deleted', 'Item has been deleted.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (error) => {
      Alert.alert('Error', error.message);
    },
  });

  const handleDelete = () => {
    Alert.alert(
      'Delete Item',
      'Are you sure you want to delete this item? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteMutation.mutate({ id: id! }),
        },
      ]
    );
  };

  // Populate form when item data loads
  useEffect(() => {
    if (itemQuery.data) {
      const item = itemQuery.data;
      setName(item.name || '');
      setPrice(item.price != null ? item.price.toString() : '');
      setUrl(item.url || '');
      setNotes(item.notes || '');
      setSize(item.size || '');
      setColor(item.color || '');
      setQuantity(item.quantity?.toString() || '1');
      if (item.thumbnailUrl) {
        setExistingImageUrl(item.thumbnailUrl);
      }
      // Track original URL to detect changes
      originalUrl.current = item.url || '';
      lastFetchedUrl.current = item.url || '';
    }
  }, [itemQuery.data]);

  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert('Permission Required', 'Please allow access to your photos to change the image.');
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
      setImageChanged(true);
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
      setImageChanged(true);
    }
  };

  const showImageOptions = () => {
    Alert.alert('Change Image', 'Choose an option', [
      { text: 'Take Photo', onPress: takePhoto },
      { text: 'Choose from Library', onPress: pickImage },
      ...(existingImageUrl || imageUri || metadataImageUrl
        ? [{ text: 'Remove Image', style: 'destructive' as const, onPress: () => {
            setImageUri(null);
            setExistingImageUrl(null);
            setMetadataImageUrl(null);
            setImageChanged(true);
          }}]
        : []),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  // Fetch OpenGraph metadata when URL changes
  const handleUrlBlur = useCallback(async () => {
    const trimmedUrl = url.trim();

    // Only fetch if URL is different from what we've already fetched
    // and different from the original item URL
    if (!trimmedUrl || trimmedUrl === lastFetchedUrl.current) {
      return;
    }

    // Validate URL format
    try {
      new URL(trimmedUrl.startsWith('http') ? trimmedUrl : `https://${trimmedUrl}`);
    } catch {
      return;
    }

    lastFetchedUrl.current = trimmedUrl;
    setIsFetchingMetadata(true);

    try {
      // Step 1: Expand shortened URLs (a.co, bit.ly, etc.)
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

      // Step 2: Fetch OpenGraph metadata
      const result = await utils.item.fetchMetadata.fetch({ url: urlToFetch });

      if (result.success && result.data) {
        // Only update empty fields (don't overwrite existing data)
        if (!name && result.data.title) {
          setName(result.data.title);
        }
        if (!price && result.data.price) {
          setPrice(result.data.price.toString());
        }
        if (!notes && result.data.description) {
          setNotes(result.data.description);
        }
        // Only update image if no existing image and no user-picked image
        if (!existingImageUrl && !imageUri && result.data.image) {
          setMetadataImageUrl(result.data.image);
        }
      }
    } catch (error) {
      console.log('Failed to fetch URL metadata:', error);
    } finally {
      setIsFetchingMetadata(false);
    }
  }, [url, name, price, notes, existingImageUrl, imageUri, utils]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter an item name');
      return;
    }

    let thumbnailUrl: string | null | undefined = undefined;

    // Handle image changes
    if (imageChanged) {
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
      } else {
        // Image was removed
        thumbnailUrl = null;
      }
    } else if (metadataImageUrl && !existingImageUrl && !imageUri) {
      // Use metadata image if no existing image and no user-picked image
      thumbnailUrl = metadataImageUrl;
    }

    updateMutation.mutate({
      id: id!,
      name: name.trim(),
      price: price ? parseFloat(price) : null,
      url: url.trim() || null,
      notes: notes.trim() || null,
      size: size.trim() || null,
      color: color.trim() || null,
      quantity: quantity ? parseInt(quantity, 10) : 1,
      ...(thumbnailUrl !== undefined && { thumbnailUrl }),
    });
  };

  const isSubmitting = updateMutation.isPending || isUploadingImage;
  const displayImageUri = imageUri || existingImageUrl || metadataImageUrl;

  if (itemQuery.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Item', presentation: 'modal' }} />
        <PageLoading text="Loading item..." />
      </>
    );
  }

  if (!itemQuery.data) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Item', presentation: 'modal' }} />
        <RNView style={[styles.loadingContainer, { backgroundColor: colors.background }]}>
          <Text variant="body" color="muted">Item not found</Text>
        </RNView>
      </>
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Edit Item',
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
          <RNView style={styles.form}>
            {/* Image Picker */}
            <Pressable
              style={[
                styles.imagePicker,
                { borderColor: colors.border },
                displayImageUri && styles.imagePickerWithImage,
              ]}
              onPress={showImageOptions}
            >
              {displayImageUri ? (
                <RNView style={styles.imageContainer}>
                  <Image source={{ uri: displayImageUri }} style={styles.previewImage} />
                  {/* Show "From URL" badge when image is from metadata */}
                  {metadataImageUrl && !imageUri && !existingImageUrl && (
                    <RNView style={[styles.metadataImageBadge, { backgroundColor: colors.primary }]}>
                      <Icon name="link" size="xs" customColor="#fff" />
                      <Text variant="caption" style={styles.metadataImageBadgeText}>From URL</Text>
                    </RNView>
                  )}
                  <RNView style={styles.changeImageOverlay}>
                    <Icon name="camera" size="lg" customColor="#fff" />
                    <Text variant="label" style={styles.changeImageText}>Change</Text>
                  </RNView>
                </RNView>
              ) : (
                <RNView style={styles.imagePickerContent}>
                  <Icon name="camera" size="xl" color="muted" />
                  <Text variant="body" color="muted">
                    Add Photo
                  </Text>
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

            <RNView style={styles.row}>
              <RNView style={[styles.field, styles.halfField]}>
                <Text variant="label" color="muted" style={styles.label}>Size</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                  placeholder="e.g., Medium"
                  placeholderTextColor={colors.textMuted}
                  value={size}
                  onChangeText={setSize}
                />
              </RNView>
              <RNView style={[styles.field, styles.halfField]}>
                <Text variant="label" color="muted" style={styles.label}>Color</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                  placeholder="e.g., Blue"
                  placeholderTextColor={colors.textMuted}
                  value={color}
                  onChangeText={setColor}
                />
              </RNView>
            </RNView>

            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Quantity</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="1"
                placeholderTextColor={colors.textMuted}
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="number-pad"
              />
            </RNView>

            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Notes</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
                ]}
                placeholder="Add details about this item..."
                placeholderTextColor={colors.textMuted}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
              />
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
            {isUploadingImage ? 'Uploading...' : 'Save Changes'}
          </Button>

          {/* Danger Zone */}
          <RNView style={[styles.dangerZone, { borderTopColor: colors.border }]}>
            <Text variant="label" style={styles.dangerTitle}>Danger Zone</Text>
            <Pressable
              style={[styles.deleteButton, { borderColor: colors.error + '40' }]}
              onPress={handleDelete}
              disabled={deleteMutation.isPending}
            >
              {deleteMutation.isPending ? (
                <ActivityIndicator size="small" color={colors.error} />
              ) : (
                <>
                  <Icon name="trash" size="sm" customColor={colors.error} />
                  <Text variant="body" weight="medium" style={{ color: colors.error }}>Delete Item</Text>
                </>
              )}
            </Pressable>
          </RNView>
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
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
  changeImageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: spacing[2],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  changeImageText: {
    color: '#fff',
  },
  metadataImageBadge: {
    position: 'absolute',
    bottom: spacing[10],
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
  row: {
    flexDirection: 'row',
    gap: spacing[3],
  },
  halfField: {
    flex: 1,
  },
  label: {
    marginLeft: spacing[1],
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
  hint: {
    marginTop: spacing[1],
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
  submitButton: {
    marginTop: spacing[6],
  },
  dangerZone: {
    marginTop: spacing[8],
    paddingTop: spacing[6],
    borderTopWidth: 1,
  },
  dangerTitle: {
    color: '#ef4444',
    marginBottom: spacing[3],
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    borderWidth: 1,
    gap: spacing[2],
  },
});
