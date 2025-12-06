# Form Screens Improvement Plan

## Current State Analysis

**Files:**
- `packages/mobile/app/create-wishlist.tsx`
- `packages/mobile/app/create-group.tsx`
- `packages/mobile/app/wishlist/[id]/add-item.tsx`
- `packages/mobile/app/wishlist/[id]/edit.tsx`
- `packages/mobile/app/item/[id]/edit.tsx`
- `packages/mobile/app/edit-profile.tsx`
- `packages/mobile/app/group/[id]/edit.tsx`
- `packages/mobile/app/group/[id]/create-event.tsx`

### Common Form Patterns
- Modal presentation with header save button
- TextInput with labels
- Type/category selection cards
- Image picker with camera/library options
- URL metadata fetching
- Validation with Alert errors

### Current Issues
1. No animated field validation
2. Basic image picker without preview
3. No progress indicators for multi-step forms
4. URL fetching could show richer previews
5. No undo/confirmation for destructive edits
6. Keyboard handling inconsistent
7. No haptic feedback on interactions
8. Forms don't save draft state

---

## Proposed Improvements

### 1. Unified Form Input Component

**Proposed:** Consistent animated input across all forms

```tsx
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSpring,
  interpolateColor,
} from 'react-native-reanimated';
import * as Haptics from 'expo-haptics';

interface FormInputProps extends TextInputProps {
  label: string;
  hint?: string;
  error?: string;
  leftIcon?: string;
  rightElement?: React.ReactNode;
  required?: boolean;
}

function FormInput({
  label,
  hint,
  error,
  leftIcon,
  rightElement,
  required,
  value,
  onChangeText,
  ...props
}: FormInputProps) {
  const colors = useThemeColors();
  const [isFocused, setIsFocused] = useState(false);
  const focusAnim = useSharedValue(0);
  const errorAnim = useSharedValue(0);

  useEffect(() => {
    focusAnim.value = withTiming(isFocused ? 1 : 0, { duration: 200 });
  }, [isFocused]);

  useEffect(() => {
    if (error) {
      errorAnim.value = withSpring(1);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    } else {
      errorAnim.value = withTiming(0);
    }
  }, [error]);

  const containerStyle = useAnimatedStyle(() => {
    const borderColor = error
      ? colors.error
      : interpolateColor(focusAnim.value, [0, 1], [colors.border, colors.primary]);

    return {
      borderColor,
      borderWidth: interpolate(focusAnim.value, [0, 1], [1, 2]),
      shadowOpacity: interpolate(focusAnim.value, [0, 1], [0, 0.1]),
    };
  });

  const labelStyle = useAnimatedStyle(() => ({
    color: error
      ? colors.error
      : interpolateColor(focusAnim.value, [0, 1], [colors.textMuted, colors.primary]),
  }));

  return (
    <View style={styles.formInputWrapper}>
      {/* Label */}
      <View style={styles.labelRow}>
        <Animated.Text style={[styles.label, labelStyle]}>
          {label}
          {required && <Text style={{ color: colors.error }}> *</Text>}
        </Animated.Text>
        {hint && !error && (
          <Text variant="caption" color="muted">{hint}</Text>
        )}
      </View>

      {/* Input Container */}
      <Animated.View
        style={[
          styles.inputContainer,
          { backgroundColor: colors.surface },
          containerStyle,
        ]}
      >
        {leftIcon && (
          <Icon
            name={leftIcon as any}
            size="sm"
            customColor={isFocused ? colors.primary : colors.textMuted}
            style={styles.leftIcon}
          />
        )}

        <TextInput
          style={[styles.input, { color: colors.text }]}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          placeholderTextColor={colors.textMuted}
          {...props}
        />

        {rightElement}
      </Animated.View>

      {/* Error Message */}
      {error && (
        <Animated.View
          entering={FadeInDown.duration(200)}
          style={styles.errorContainer}
        >
          <Icon name="exclamation-circle" size="xs" customColor={colors.error} />
          <Text variant="caption" style={{ color: colors.error }}>{error}</Text>
        </Animated.View>
      )}
    </View>
  );
}
```

---

### 2. Enhanced Image Picker

**Proposed:** Image picker with preview, crop options, and drag to reorder

```tsx
function ImagePickerField({
  images,
  onImagesChange,
  maxImages = 5,
  aspectRatio = [4, 3],
}: ImagePickerFieldProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  const showPicker = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    ActionSheetIOS.showActionSheetWithOptions(
      {
        options: ['Cancel', 'Take Photo', 'Choose from Library'],
        cancelButtonIndex: 0,
      },
      async (buttonIndex) => {
        if (buttonIndex === 1) {
          await takePhoto();
        } else if (buttonIndex === 2) {
          await pickFromLibrary();
        }
      }
    );
  };

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Camera access is needed to take photos.');
      return;
    }

    const result = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: aspectRatio,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      onImagesChange([...images, result.assets[0].uri]);
    }
  };

  const pickFromLibrary = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Permission Required', 'Photo library access is needed.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: maxImages > 1,
      selectionLimit: maxImages - images.length,
      allowsEditing: maxImages === 1,
      aspect: aspectRatio,
      quality: 0.8,
    });

    if (!result.canceled) {
      const newUris = result.assets.map((a) => a.uri);
      onImagesChange([...images, ...newUris]);
    }
  };

  const removeImage = (index: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const newImages = [...images];
    newImages.splice(index, 1);
    onImagesChange(newImages);
  };

  return (
    <View style={styles.imagePickerContainer}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.imageList}
      >
        {/* Existing Images */}
        {images.map((uri, index) => (
          <Animated.View
            key={uri}
            entering={ZoomIn}
            exiting={ZoomOut}
            style={styles.imagePreviewWrapper}
          >
            <Image source={{ uri }} style={styles.imagePreview} />
            <Pressable
              style={styles.removeImageButton}
              onPress={() => removeImage(index)}
            >
              <View style={[styles.removeButtonInner, { backgroundColor: colors.error }]}>
                <Icon name="times" size="xs" customColor="#fff" />
              </View>
            </Pressable>
            {index === 0 && (
              <View style={[styles.primaryBadge, { backgroundColor: colors.primary }]}>
                <Text variant="caption" style={{ color: '#fff' }}>Main</Text>
              </View>
            )}
          </Animated.View>
        ))}

        {/* Add Button */}
        {images.length < maxImages && (
          <Pressable
            style={[styles.addImageButton, { borderColor: colors.border }]}
            onPress={showPicker}
          >
            <Icon name="camera" size="lg" color="muted" />
            <Text variant="caption" color="muted">
              {images.length === 0 ? 'Add Photo' : 'Add More'}
            </Text>
            {maxImages > 1 && (
              <Text variant="caption" color="muted" style={styles.imageCount}>
                {images.length}/{maxImages}
              </Text>
            )}
          </Pressable>
        )}
      </ScrollView>
    </View>
  );
}
```

---

### 3. URL Preview Card

**Proposed:** Rich preview when URL metadata is fetched

```tsx
function UrlPreviewField({
  value,
  onChangeText,
  metadata,
  isLoading,
  onFetch,
}: UrlPreviewFieldProps) {
  const colors = useThemeColors();

  return (
    <View style={styles.urlFieldContainer}>
      <FormInput
        label="Product Link"
        value={value}
        onChangeText={onChangeText}
        onBlur={onFetch}
        placeholder="Paste URL to auto-fill details"
        leftIcon="link"
        keyboardType="url"
        autoCapitalize="none"
        autoCorrect={false}
        rightElement={
          isLoading ? (
            <ActivityIndicator size="small" color={colors.primary} />
          ) : value ? (
            <Pressable onPress={onFetch}>
              <Icon name="refresh" size="sm" customColor={colors.primary} />
            </Pressable>
          ) : null
        }
      />

      {/* Metadata Preview */}
      {metadata && !isLoading && (
        <Animated.View
          entering={FadeInDown.duration(300)}
          style={[styles.urlPreview, { backgroundColor: colors.base200 }]}
        >
          {metadata.image && (
            <Image source={{ uri: metadata.image }} style={styles.urlPreviewImage} />
          )}
          <View style={styles.urlPreviewContent}>
            {metadata.siteName && (
              <View style={styles.siteRow}>
                {metadata.favicon && (
                  <Image source={{ uri: metadata.favicon }} style={styles.favicon} />
                )}
                <Text variant="caption" color="muted">{metadata.siteName}</Text>
              </View>
            )}
            {metadata.title && (
              <Text variant="body" weight="semibold" numberOfLines={2}>
                {metadata.title}
              </Text>
            )}
            {metadata.description && (
              <Text variant="caption" color="muted" numberOfLines={2}>
                {metadata.description}
              </Text>
            )}
            {metadata.price && (
              <View style={styles.priceRow}>
                <Text variant="body" weight="bold" style={{ color: colors.success }}>
                  ${metadata.price.toFixed(2)}
                </Text>
                <Badge variant="success" size="sm">Price Found</Badge>
              </View>
            )}
          </View>

          {/* Actions */}
          <View style={styles.urlPreviewActions}>
            <Pressable
              onPress={() => {
                // Auto-fill form fields
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}
              style={[styles.autoFillButton, { backgroundColor: colors.primary }]}
            >
              <Icon name="magic" size="xs" customColor="#fff" />
              <Text variant="caption" weight="semibold" style={{ color: '#fff' }}>
                Auto-fill
              </Text>
            </Pressable>
          </View>
        </Animated.View>
      )}
    </View>
  );
}
```

---

### 4. Category/Type Selection Cards

**Proposed:** Animated selection cards with haptic feedback

```tsx
interface SelectionCardProps<T> {
  options: Array<{
    value: T;
    label: string;
    icon: string;
    description?: string;
    color?: string;
  }>;
  value: T;
  onChange: (value: T) => void;
  columns?: number;
}

function SelectionCards<T extends string>({
  options,
  value,
  onChange,
  columns = 2,
}: SelectionCardProps<T>) {
  const colors = useThemeColors();

  return (
    <View style={[styles.selectionGrid, { gap: spacing[3] }]}>
      {options.map((option, index) => {
        const isSelected = value === option.value;
        const scale = useSharedValue(1);

        const animatedStyle = useAnimatedStyle(() => ({
          transform: [{ scale: scale.value }],
          borderColor: isSelected ? (option.color || colors.primary) : colors.border,
          backgroundColor: isSelected
            ? (option.color || colors.primary) + '10'
            : colors.surface,
        }));

        return (
          <Pressable
            key={option.value}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              onChange(option.value);
            }}
            onPressIn={() => {
              scale.value = withTiming(0.95, { duration: 100 });
            }}
            onPressOut={() => {
              scale.value = withSpring(1);
            }}
            style={{ width: `${100 / columns - 2}%` }}
          >
            <Animated.View
              entering={FadeInDown.delay(index * 50)}
              style={[styles.selectionCard, animatedStyle]}
            >
              <View
                style={[
                  styles.selectionIconContainer,
                  {
                    backgroundColor: isSelected
                      ? (option.color || colors.primary) + '20'
                      : colors.base200,
                  },
                ]}
              >
                <Icon
                  name={option.icon as any}
                  size="lg"
                  customColor={isSelected ? (option.color || colors.primary) : colors.textMuted}
                />
              </View>
              <Text
                variant="body"
                weight={isSelected ? 'semibold' : 'medium'}
                style={isSelected ? { color: option.color || colors.primary } : undefined}
              >
                {option.label}
              </Text>
              {option.description && (
                <Text variant="caption" color="muted" style={styles.selectionDescription}>
                  {option.description}
                </Text>
              )}
              {isSelected && (
                <Animated.View
                  entering={ZoomIn}
                  style={[styles.checkmark, { backgroundColor: option.color || colors.primary }]}
                >
                  <Icon name="check" size="xs" customColor="#fff" />
                </Animated.View>
              )}
            </Animated.View>
          </Pressable>
        );
      })}
    </View>
  );
}
```

---

### 5. Multi-Step Form Progress

**Proposed:** Step indicator for complex forms

```tsx
interface FormStepperProps {
  steps: Array<{ label: string; icon?: string }>;
  currentStep: number;
  onStepPress?: (step: number) => void;
}

function FormStepper({ steps, currentStep, onStepPress }: FormStepperProps) {
  const colors = useThemeColors();
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming(currentStep / (steps.length - 1), { duration: 300 });
  }, [currentStep]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  return (
    <View style={styles.stepperContainer}>
      {/* Progress Bar */}
      <View style={[styles.stepperTrack, { backgroundColor: colors.base200 }]}>
        <Animated.View
          style={[styles.stepperProgress, { backgroundColor: colors.primary }, progressStyle]}
        />
      </View>

      {/* Step Indicators */}
      <View style={styles.stepperSteps}>
        {steps.map((step, index) => {
          const isCompleted = index < currentStep;
          const isCurrent = index === currentStep;
          const isPending = index > currentStep;

          return (
            <Pressable
              key={index}
              style={styles.stepperStep}
              onPress={() => {
                if (isCompleted && onStepPress) {
                  Haptics.selectionAsync();
                  onStepPress(index);
                }
              }}
              disabled={isPending}
            >
              <Animated.View
                style={[
                  styles.stepCircle,
                  {
                    backgroundColor: isCompleted
                      ? colors.primary
                      : isCurrent
                      ? colors.primary + '20'
                      : colors.base200,
                    borderColor: isCompleted || isCurrent ? colors.primary : colors.border,
                  },
                ]}
              >
                {isCompleted ? (
                  <Icon name="check" size="xs" customColor="#fff" />
                ) : step.icon ? (
                  <Icon
                    name={step.icon as any}
                    size="xs"
                    customColor={isCurrent ? colors.primary : colors.textMuted}
                  />
                ) : (
                  <Text
                    variant="caption"
                    weight="semibold"
                    style={{ color: isCurrent ? colors.primary : colors.textMuted }}
                  >
                    {index + 1}
                  </Text>
                )}
              </Animated.View>
              <Text
                variant="caption"
                weight={isCurrent ? 'semibold' : 'regular'}
                color={isPending ? 'muted' : 'default'}
                style={styles.stepLabel}
              >
                {step.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
```

---

### 6. Form Draft Auto-Save

**Proposed:** Persist form state with draft recovery

```tsx
function useFormDraft<T extends Record<string, any>>(
  formKey: string,
  initialValues: T
) {
  const [values, setValues] = useState<T>(initialValues);
  const [hasDraft, setHasDraft] = useState(false);

  // Load draft on mount
  useEffect(() => {
    const loadDraft = async () => {
      const draft = await AsyncStorage.getItem(`form_draft_${formKey}`);
      if (draft) {
        setHasDraft(true);
      }
    };
    loadDraft();
  }, [formKey]);

  // Auto-save draft
  useEffect(() => {
    const saveDraft = async () => {
      const hasContent = Object.values(values).some(
        (v) => v && (typeof v === 'string' ? v.trim() : true)
      );
      if (hasContent) {
        await AsyncStorage.setItem(`form_draft_${formKey}`, JSON.stringify(values));
      }
    };

    const timeout = setTimeout(saveDraft, 1000);
    return () => clearTimeout(timeout);
  }, [values, formKey]);

  const restoreDraft = async () => {
    const draft = await AsyncStorage.getItem(`form_draft_${formKey}`);
    if (draft) {
      setValues(JSON.parse(draft));
      setHasDraft(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const clearDraft = async () => {
    await AsyncStorage.removeItem(`form_draft_${formKey}`);
    setHasDraft(false);
  };

  const dismissDraft = () => {
    clearDraft();
    setHasDraft(false);
  };

  return { values, setValues, hasDraft, restoreDraft, clearDraft, dismissDraft };
}

// Draft Recovery Banner
function DraftRecoveryBanner({
  onRestore,
  onDismiss,
}: {
  onRestore: () => void;
  onDismiss: () => void;
}) {
  const colors = useThemeColors();

  return (
    <Animated.View
      entering={FadeInDown}
      exiting={FadeOutUp}
      style={[styles.draftBanner, { backgroundColor: colors.info + '15' }]}
    >
      <Icon name="history" size="sm" customColor={colors.info} />
      <Text variant="body" style={{ flex: 1 }}>
        You have an unsaved draft
      </Text>
      <Pressable onPress={onRestore} style={styles.draftButton}>
        <Text variant="body" weight="semibold" color="primary">
          Restore
        </Text>
      </Pressable>
      <Pressable onPress={onDismiss}>
        <Icon name="times" size="sm" color="muted" />
      </Pressable>
    </Animated.View>
  );
}
```

---

### 7. Unsaved Changes Guard

**Proposed:** Warn before losing form data

```tsx
function useUnsavedChangesGuard(
  hasChanges: boolean,
  onSave?: () => Promise<void>
) {
  const colors = useThemeColors();

  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (!hasChanges) return;

      e.preventDefault();

      Alert.alert(
        'Unsaved Changes',
        'You have unsaved changes. What would you like to do?',
        [
          { text: 'Keep Editing', style: 'cancel' },
          {
            text: 'Discard',
            style: 'destructive',
            onPress: () => navigation.dispatch(e.data.action),
          },
          ...(onSave
            ? [{
                text: 'Save',
                onPress: async () => {
                  await onSave();
                  navigation.dispatch(e.data.action);
                },
              }]
            : []),
        ]
      );
    });

    return unsubscribe;
  }, [hasChanges, onSave]);
}
```

---

### 8. Enhanced Add Item Form

**Proposed:** Complete improved add item screen

```tsx
export default function AddItemScreen() {
  const { id: wishlistId, sharedUrl } = useLocalSearchParams<{ id: string; sharedUrl?: string }>();
  const colors = useThemeColors();
  const utils = trpc.useUtils();

  // Form state with draft support
  const { values, setValues, hasDraft, restoreDraft, dismissDraft } = useFormDraft(
    `add_item_${wishlistId}`,
    {
      name: '',
      price: '',
      url: sharedUrl || '',
      description: '',
      notes: '',
      images: [] as string[],
    }
  );

  const [metadata, setMetadata] = useState<UrlMetadata | null>(null);
  const [isFetchingMetadata, setIsFetchingMetadata] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Unsaved changes guard
  const hasChanges = Object.values(values).some(
    (v) => v && (typeof v === 'string' ? v.trim() : v.length > 0)
  );
  useUnsavedChangesGuard(hasChanges);

  const createMutation = trpc.item.create.useMutation({
    onSuccess: () => {
      clearDraft();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.back();
    },
  });

  const handleFetchMetadata = async () => {
    if (!values.url.trim()) return;

    setIsFetchingMetadata(true);
    try {
      const result = await utils.item.fetchMetadata.fetch({ url: values.url });
      if (result.success && result.data) {
        setMetadata(result.data);
      }
    } catch (error) {
      console.log('Failed to fetch metadata');
    }
    setIsFetchingMetadata(false);
  };

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!values.name.trim()) {
      newErrors.name = 'Please enter an item name';
    }

    if (values.price && isNaN(parseFloat(values.price))) {
      newErrors.price = 'Please enter a valid price';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    // Upload images if any
    let thumbnailUrl = values.images[0];
    if (values.images.length > 0 && values.images[0].startsWith('file://')) {
      // Upload logic...
    } else if (metadata?.image && !thumbnailUrl) {
      thumbnailUrl = metadata.image;
    }

    createMutation.mutate({
      wishlistId: wishlistId!,
      name: values.name.trim(),
      price: values.price ? parseFloat(values.price) : undefined,
      url: values.url.trim() || undefined,
      notes: values.description.trim() || values.notes.trim() || undefined,
      thumbnailUrl,
    });
  };

  return (
    <>
      <Stack.Screen
        options={{
          title: 'Add Item',
          headerRight: () => (
            <HeaderButton
              title="Save"
              onPress={handleSubmit}
              loading={createMutation.isPending}
            />
          ),
        }}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={[styles.container, { backgroundColor: colors.background }]}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          {/* Draft Recovery Banner */}
          {hasDraft && (
            <DraftRecoveryBanner onRestore={restoreDraft} onDismiss={dismissDraft} />
          )}

          {/* Image Picker */}
          <ImagePickerField
            images={values.images}
            onImagesChange={(images) => setValues({ ...values, images })}
            maxImages={5}
          />

          {/* Form Fields */}
          <View style={styles.form}>
            <FormInput
              label="Name"
              value={values.name}
              onChangeText={(name) => setValues({ ...values, name })}
              error={errors.name}
              placeholder="What do you want?"
              required
              autoFocus
            />

            <FormInput
              label="Price"
              value={values.price}
              onChangeText={(price) => setValues({ ...values, price })}
              error={errors.price}
              placeholder="0.00"
              keyboardType="decimal-pad"
              leftIcon="dollar"
            />

            <UrlPreviewField
              value={values.url}
              onChangeText={(url) => setValues({ ...values, url })}
              metadata={metadata}
              isLoading={isFetchingMetadata}
              onFetch={handleFetchMetadata}
            />

            <FormInput
              label="Description"
              value={values.description}
              onChangeText={(description) => setValues({ ...values, description })}
              placeholder="Add details about this item..."
              multiline
              numberOfLines={3}
              style={styles.textArea}
            />

            <FormInput
              label="Private Notes"
              value={values.notes}
              onChangeText={(notes) => setValues({ ...values, notes })}
              placeholder="Notes only you can see..."
              multiline
              numberOfLines={2}
              hint="Hidden from others"
              leftIcon="lock"
            />
          </View>

          {/* Submit Button */}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onPress={handleSubmit}
            loading={createMutation.isPending}
            style={styles.submitButton}
          >
            Add to Wishlist
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>
    </>
  );
}
```

---

### 9. Form Submission Feedback

**Proposed:** Success/error states with animations

```tsx
function FormSubmissionOverlay({
  status,
  successMessage,
  errorMessage,
  onRetry,
  onDismiss,
}: FormSubmissionOverlayProps) {
  const colors = useThemeColors();
  const scale = useSharedValue(0);

  useEffect(() => {
    if (status) {
      scale.value = withSpring(1, { damping: 12 });
      if (status === 'success') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else if (status === 'error') {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
    }
  }, [status]);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  if (!status) return null;

  return (
    <View style={styles.submissionOverlay}>
      <Animated.View
        style={[
          styles.submissionCard,
          { backgroundColor: colors.surface },
          animatedStyle,
        ]}
      >
        {status === 'loading' && (
          <>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text variant="body" weight="medium" style={styles.submissionText}>
              Saving...
            </Text>
          </>
        )}

        {status === 'success' && (
          <>
            <View style={[styles.submissionIcon, { backgroundColor: colors.success + '15' }]}>
              <Icon name="check" size="xl" customColor={colors.success} />
            </View>
            <Text variant="h4" weight="semibold">Success!</Text>
            <Text variant="body" color="muted">{successMessage}</Text>
          </>
        )}

        {status === 'error' && (
          <>
            <View style={[styles.submissionIcon, { backgroundColor: colors.error + '15' }]}>
              <Icon name="exclamation-triangle" size="xl" customColor={colors.error} />
            </View>
            <Text variant="h4" weight="semibold">Something went wrong</Text>
            <Text variant="body" color="muted">{errorMessage}</Text>
            <View style={styles.submissionActions}>
              <Button variant="outline" onPress={onDismiss}>Cancel</Button>
              <Button variant="primary" onPress={onRetry}>Try Again</Button>
            </View>
          </>
        )}
      </Animated.View>
    </View>
  );
}
```

---

## Testing Checklist

- [ ] Form inputs show animated focus states
- [ ] Validation errors shake and show messages
- [ ] Image picker works with camera and library
- [ ] URL metadata fetches and displays preview
- [ ] Category/type cards animate on selection
- [ ] Multi-step forms show progress indicator
- [ ] Drafts auto-save and can be restored
- [ ] Unsaved changes guard prevents data loss
- [ ] Submission shows loading/success/error states
- [ ] All forms have proper keyboard handling
- [ ] Haptic feedback on all interactions
