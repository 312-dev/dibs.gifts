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
import { useState, useEffect } from 'react';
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
      ...(existingImageUrl || imageUri
        ? [{ text: 'Remove Image', style: 'destructive' as const, onPress: () => {
            setImageUri(null);
            setExistingImageUrl(null);
            setImageChanged(true);
          }}]
        : []),
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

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
  const displayImageUri = imageUri || existingImageUrl;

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
              <Text variant="label" color="muted" style={styles.label}>Link (URL)</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="https://..."
                placeholderTextColor={colors.textMuted}
                value={url}
                onChangeText={setUrl}
                keyboardType="url"
                autoCapitalize="none"
                autoCorrect={false}
              />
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
