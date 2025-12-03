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
import { useState, useEffect } from 'react';
import { Text, View } from '@/components/Themed';
import { trpc } from '@/lib/trpc';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import * as ImagePicker from 'expo-image-picker';

export default function EditItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme ?? 'light'];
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
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={colors.tint} />
        </View>
      </>
    );
  }

  if (!itemQuery.data) {
    return (
      <>
        <Stack.Screen options={{ title: 'Edit Item', presentation: 'modal' }} />
        <View style={styles.loadingContainer}>
          <Text>Item not found</Text>
        </View>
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
                displayImageUri && styles.imagePickerWithImage,
              ]}
              onPress={showImageOptions}
              activeOpacity={0.7}
            >
              {displayImageUri ? (
                <View style={styles.imageContainer}>
                  <Image source={{ uri: displayImageUri }} style={styles.previewImage} />
                  <View style={styles.changeImageOverlay}>
                    <FontAwesome name="camera" size={24} color="#fff" />
                    <Text style={styles.changeImageText}>Change</Text>
                  </View>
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

            <View style={styles.row}>
              <View style={[styles.field, styles.halfField]}>
                <Text style={styles.label}>Size</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                  placeholder="e.g., Medium"
                  placeholderTextColor={colors.text + '60'}
                  value={size}
                  onChangeText={setSize}
                />
              </View>
              <View style={[styles.field, styles.halfField]}>
                <Text style={styles.label}>Color</Text>
                <TextInput
                  style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                  placeholder="e.g., Blue"
                  placeholderTextColor={colors.text + '60'}
                  value={color}
                  onChangeText={setColor}
                />
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.label}>Quantity</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.text + '30' }]}
                placeholder="1"
                placeholderTextColor={colors.text + '60'}
                value={quantity}
                onChangeText={setQuantity}
                keyboardType="number-pad"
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
                placeholder="Add details about this item..."
                placeholderTextColor={colors.text + '60'}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
              />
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
              <Text style={styles.submitButtonText}>Save Changes</Text>
            )}
          </TouchableOpacity>

          {/* Danger Zone */}
          <View style={styles.dangerZone}>
            <Text style={styles.dangerTitle}>Danger Zone</Text>
            <TouchableOpacity
              style={styles.deleteButton}
              onPress={handleDelete}
              disabled={deleteMutation.isPending}
              activeOpacity={0.7}
            >
              {deleteMutation.isPending ? (
                <ActivityIndicator size="small" color="#ef4444" />
              ) : (
                <>
                  <FontAwesome name="trash" size={16} color="#ef4444" />
                  <Text style={styles.deleteButtonText}>Delete Item</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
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
    flex: 1,
    justifyContent: 'center',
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
  changeImageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.5)',
    padding: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  changeImageText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  field: {
    gap: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  halfField: {
    flex: 1,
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
  dangerZone: {
    marginTop: 32,
    paddingTop: 24,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  dangerTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ef4444',
    marginBottom: 12,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#ef444440',
    gap: 8,
  },
  deleteButtonText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '500',
  },
});
