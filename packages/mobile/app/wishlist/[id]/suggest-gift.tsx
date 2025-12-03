/**
 * Suggest Gift Screen - Suggest gift ideas for someone's wishlist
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
import { useState } from 'react';
import { trpc } from '@/lib/trpc';
import { useThemeColors } from '@/hooks/useThemeColors';
import { Text, Icon, Button, Switch } from '@/components/ui';
import { spacing, borderRadius } from '@dibgifts/shared';
import * as ImagePicker from 'expo-image-picker';

export default function SuggestGiftScreen() {
  const { id: wishlistId } = useLocalSearchParams<{ id: string }>();
  const colors = useThemeColors();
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
            <Pressable
              onPress={handleSubmit}
              disabled={isSubmitting}
              style={styles.headerButton}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color={colors.primary} />
              ) : (
                <Text variant="body" weight="semibold" color="primary">Suggest</Text>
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
          {/* Info Banner */}
          <RNView style={[styles.infoBanner, { backgroundColor: colors.primary + '10' }]}>
            <Icon name="lightbulb-o" size="lg" customColor={colors.primary} />
            <RNView style={styles.infoBannerContent}>
              <Text variant="body" weight="semibold" color="primary">
                Suggest a Gift Idea
              </Text>
              <Text variant="caption" color="muted" style={styles.infoBannerText}>
                This gift idea will be visible to others who can see this wishlist, but hidden from
                the wishlist owner.
              </Text>
            </RNView>
          </RNView>

          <RNView style={styles.form}>
            {/* Image Picker */}
            <Pressable
              style={[
                styles.imagePicker,
                { borderColor: colors.border },
                imageUri && styles.imagePickerWithImage,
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
              ) : (
                <RNView style={styles.imagePickerContent}>
                  <Icon name="camera" size="xl" color="muted" />
                  <Text variant="body" color="muted">Add Photo</Text>
                </RNView>
              )}
            </Pressable>

            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Gift Name *</Text>
              <TextInput
                style={[styles.input, { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface }]}
                placeholder="What gift are you suggesting?"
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

            <RNView style={styles.field}>
              <Text variant="label" color="muted" style={styles.label}>Notes</Text>
              <TextInput
                style={[
                  styles.input,
                  styles.textArea,
                  { color: colors.text, borderColor: colors.border, backgroundColor: colors.surface },
                ]}
                placeholder="Why is this a good gift idea?"
                placeholderTextColor={colors.textMuted}
                value={notes}
                onChangeText={setNotes}
                multiline
                numberOfLines={3}
              />
            </RNView>

            {/* Dib Options */}
            <RNView style={[styles.optionCard, { borderColor: colors.border, backgroundColor: colors.surface }]}>
              <RNView style={styles.optionRow}>
                <RNView style={styles.optionInfo}>
                  <Text variant="body" weight="medium">Claim this item</Text>
                  <Text variant="caption" color="muted">
                    Automatically mark this as "dibbed" by you
                  </Text>
                </RNView>
                <Switch
                  value={autoDib}
                  onValueChange={setAutoDib}
                />
              </RNView>

              {autoDib && (
                <RNView style={[styles.optionRow, styles.optionRowBorder, { borderColor: colors.border }]}>
                  <RNView style={styles.optionInfo}>
                    <Text variant="body" weight="medium">Allow chip-in</Text>
                    <Text variant="caption" color="muted">
                      Let others contribute to this gift
                    </Text>
                  </RNView>
                  <Switch
                    value={allowGroupDibs}
                    onValueChange={setAllowGroupDibs}
                  />
                </RNView>
              )}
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
            {isUploadingImage ? 'Uploading...' : 'Suggest Gift Idea'}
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
  infoBanner: {
    flexDirection: 'row',
    padding: spacing[4],
    borderRadius: borderRadius.lg,
    marginBottom: spacing[5],
    gap: spacing[3],
  },
  infoBannerContent: {
    flex: 1,
  },
  infoBannerText: {
    marginTop: spacing[1],
    lineHeight: 18,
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
  field: {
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
  optionCard: {
    borderWidth: 1,
    borderRadius: borderRadius.lg,
    overflow: 'hidden',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing[4],
  },
  optionRowBorder: {
    borderTopWidth: 1,
  },
  optionInfo: {
    flex: 1,
    marginRight: spacing[3],
  },
  submitButton: {
    marginTop: spacing[6],
  },
});
