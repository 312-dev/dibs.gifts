# Item Detail Screen Improvement Plan

## Current State Analysis

**File:** `packages/mobile/app/item/[id].tsx`

The Item Detail screen displays:
- Item image (if available)
- Item name, price, and status badges
- Notes, specifications (size, color)
- Quantity information
- Wishlist link
- Product URL with copy/open actions
- Dib actions (dib, undib, mark purchased)
- Group dib section
- Reactions section (emoji reactions)
- Comments section with replies

### Current Issues
1. No image zoom/gallery functionality
2. Long scrolling page with many sections
3. Group dib UI could be more prominent
4. Comments lack threading visualization
5. No skeleton loading states
6. No haptic feedback on actions
7. Reactions picker feels basic
8. No share sheet with preview

---

## Proposed Improvements

### 1. Image Gallery with Zoom

**Proposed:** Full-screen image viewing with pinch-to-zoom

```tsx
import { GestureDetector, Gesture } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';

function ZoomableImage({ uri, onClose }: { uri: string; onClose: () => void }) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = savedScale.value * e.scale;
    })
    .onEnd(() => {
      if (scale.value < 1) {
        scale.value = withSpring(1);
        savedScale.value = 1;
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      } else if (scale.value > 4) {
        scale.value = withSpring(4);
        savedScale.value = 4;
      } else {
        savedScale.value = scale.value;
      }
    });

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      if (scale.value > 1) {
        translateX.value = savedTranslateX.value + e.translationX;
        translateY.value = savedTranslateY.value + e.translationY;
      }
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const doubleTapGesture = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      if (scale.value > 1) {
        scale.value = withSpring(1);
        savedScale.value = 1;
        translateX.value = withSpring(0);
        translateY.value = withSpring(0);
      } else {
        scale.value = withSpring(2.5);
        savedScale.value = 2.5;
      }
      runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
    });

  const swipeDownGesture = Gesture.Pan()
    .onEnd((e) => {
      if (scale.value === 1 && e.velocityY > 500) {
        runOnJS(onClose)();
      }
    });

  const composed = Gesture.Simultaneous(
    Gesture.Race(pinchGesture, doubleTapGesture, swipeDownGesture),
    panGesture
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <Modal visible animationType="fade" transparent>
      <View style={styles.imageViewerContainer}>
        <Pressable style={styles.closeButton} onPress={onClose}>
          <Icon name="times" size="lg" customColor="#fff" />
        </Pressable>

        <GestureDetector gesture={composed}>
          <Animated.Image
            source={{ uri }}
            style={[styles.fullscreenImage, animatedStyle]}
            resizeMode="contain"
          />
        </GestureDetector>
      </View>
    </Modal>
  );
}

function ItemImage({ uri }: { uri: string }) {
  const [showViewer, setShowViewer] = useState(false);
  const colors = useThemeColors();
  const scale = useSharedValue(1);

  return (
    <>
      <Pressable
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          setShowViewer(true);
        }}
        onPressIn={() => {
          scale.value = withTiming(0.98, { duration: 100 });
        }}
        onPressOut={() => {
          scale.value = withTiming(1, { duration: 100 });
        }}
      >
        <Animated.Image
          source={{ uri }}
          style={[styles.itemImage, { transform: [{ scale }] }]}
          resizeMode="cover"
        />
        <View style={styles.zoomHint}>
          <Icon name="search-plus" size="sm" customColor="#fff" />
        </View>
      </Pressable>

      {showViewer && (
        <ZoomableImage uri={uri} onClose={() => setShowViewer(false)} />
      )}
    </>
  );
}
```

---

### 2. Floating Action Bar for Dib Actions

**Proposed:** Sticky bottom bar for primary actions

```tsx
function FloatingActionBar({
  item,
  onDib,
  onUndib,
  onMarkPurchased,
  isPurchased,
}: FloatingActionBarProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(100);

  useEffect(() => {
    translateY.value = withSpring(0, { damping: 20 });
  }, []);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (item.isOwner) return null;

  return (
    <Animated.View
      style={[
        styles.floatingBar,
        { paddingBottom: insets.bottom + spacing[2] },
        animatedStyle,
      ]}
    >
      <BlurView intensity={90} tint="light" style={styles.blurBackground}>
        {item.userHasDibbed ? (
          <View style={styles.floatingBarContent}>
            {/* Purchased Toggle */}
            <Pressable
              style={[
                styles.purchasedToggle,
                isPurchased && { backgroundColor: colors.success + '20' },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                onMarkPurchased();
              }}
            >
              <Icon
                name={isPurchased ? 'check-circle' : 'circle-o'}
                size="md"
                customColor={isPurchased ? colors.success : colors.textMuted}
              />
              <Text
                variant="body"
                weight="semibold"
                style={{ color: isPurchased ? colors.success : colors.text }}
              >
                {isPurchased ? 'Purchased' : 'Mark Purchased'}
              </Text>
            </Pressable>

            {/* Undib Button */}
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<Icon name="times" size="xs" customColor={colors.error} />}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onUndib();
              }}
              textStyle={{ color: colors.error }}
            >
              Undib
            </Button>
          </View>
        ) : item.availableQuantity > 0 ? (
          <Button
            variant="primary"
            size="lg"
            leftIcon={<Icon name="hand-paper-o" size="sm" customColor="#fff" />}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
              onDib();
            }}
            fullWidth
          >
            Dib This Item
          </Button>
        ) : (
          <View style={[styles.unavailableBanner, { backgroundColor: colors.base200 }]}>
            <Icon name="check" size="sm" color="muted" />
            <Text variant="body" color="muted" weight="medium">
              This item has been dibbed
            </Text>
          </View>
        )}
      </BlurView>
    </Animated.View>
  );
}
```

---

### 3. Enhanced Group Dib Section

**Proposed:** Visual progress and participant avatars

```tsx
function GroupDibSection({ itemId, item, groupDibDetails }: GroupDibSectionProps) {
  const colors = useThemeColors();
  const progress = useSharedValue(0);

  useEffect(() => {
    if (groupDibDetails?.contributionProgress) {
      progress.value = withTiming(groupDibDetails.contributionProgress, { duration: 800 });
    }
  }, [groupDibDetails?.contributionProgress]);

  const progressStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  if (!groupDibDetails?.groupDibId) {
    return (
      <StartGroupDibCard itemId={itemId} price={item.price} />
    );
  }

  const { participants, currentParticipants, contributionProgress, yourContribution } = groupDibDetails;

  return (
    <Animated.View
      entering={FadeInDown}
      style={[styles.groupDibCard, { borderColor: '#8b5cf6' + '40' }]}
    >
      {/* Header */}
      <View style={styles.groupDibHeader}>
        <LinearGradient
          colors={['#8b5cf6', '#a855f7']}
          style={styles.groupDibIcon}
        >
          <Icon name="users" size="md" customColor="#fff" />
        </LinearGradient>
        <View style={styles.groupDibTitleSection}>
          <Text variant="h4" weight="semibold">Group Dib Active</Text>
          <Text variant="caption" color="muted">
            {currentParticipants} participant{currentParticipants !== 1 ? 's' : ''} contributing
          </Text>
        </View>
      </View>

      {/* Participant Avatars */}
      <View style={styles.participantRow}>
        <AvatarGroup
          avatars={participants?.map((p) => ({
            source: p.avatarUrl,
            name: p.displayName,
          })) || []}
          max={5}
          size="sm"
        />
        <Pressable
          onPress={() => router.push(`/group-dib/${itemId}`)}
          style={styles.viewDetailsLink}
        >
          <Text variant="caption" color="primary" weight="medium">
            View all
          </Text>
        </Pressable>
      </View>

      {/* Progress Bar */}
      {item.price && (
        <View style={styles.groupDibProgress}>
          <View style={styles.progressHeader}>
            <Text variant="caption" color="muted">Contribution Progress</Text>
            <Text variant="body" weight="semibold" style={{ color: '#8b5cf6' }}>
              {Math.round(contributionProgress * 100)}%
            </Text>
          </View>
          <View style={[styles.progressTrack, { backgroundColor: colors.base200 }]}>
            <Animated.View
              style={[
                styles.progressFill,
                { backgroundColor: '#8b5cf6' },
                progressStyle,
              ]}
            />
          </View>
          <View style={styles.progressLabels}>
            <Text variant="caption" color="muted">
              ${yourContribution?.toFixed(2) || '0.00'} your share
            </Text>
            <Text variant="caption" weight="medium">
              ${item.price.toFixed(2)} total
            </Text>
          </View>
        </View>
      )}

      {/* Actions */}
      {groupDibDetails.isParticipant ? (
        <View style={styles.groupDibActions}>
          <Button
            variant="primary"
            size="md"
            style={{ flex: 1, backgroundColor: '#8b5cf6' }}
            onPress={() => router.push(`/group-dib/${itemId}`)}
          >
            View Details
          </Button>
          <Button
            variant="outline"
            size="md"
            leftIcon={<Icon name="sign-out" size="xs" customColor={colors.error} />}
            style={{ borderColor: colors.error }}
            textStyle={{ color: colors.error }}
            onPress={handleLeave}
          >
            Leave
          </Button>
        </View>
      ) : (
        <Button
          variant="primary"
          size="lg"
          fullWidth
          style={{ backgroundColor: '#8b5cf6' }}
          leftIcon={<Icon name="user-plus" size="sm" customColor="#fff" />}
          onPress={handleJoin}
        >
          Join Group Dib
        </Button>
      )}
    </Animated.View>
  );
}
```

---

### 4. Improved Reactions Picker

**Proposed:** Pop-up reaction picker with animations

```tsx
function ReactionPicker({
  visible,
  onSelect,
  onClose,
  currentReaction,
}: ReactionPickerProps) {
  const colors = useThemeColors();
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      scale.value = withSpring(1, { damping: 15 });
      opacity.value = withTiming(1, { duration: 150 });
    } else {
      scale.value = withTiming(0, { duration: 100 });
      opacity.value = withTiming(0, { duration: 100 });
    }
  }, [visible]);

  const containerStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  const REACTIONS = [
    { emoji: 'thumbs-up', icon: 'thumbs-up', label: 'Like', color: '#3b82f6' },
    { emoji: 'heart', icon: 'heart', label: 'Love', color: '#ef4444' },
    { emoji: 'party', icon: 'trophy', label: 'Want!', color: '#f59e0b' },
    { emoji: 'question', icon: 'question-circle', label: 'Question', color: '#6366f1' },
  ];

  if (!visible) return null;

  return (
    <>
      <Pressable style={styles.reactionOverlay} onPress={onClose} />
      <Animated.View
        style={[
          styles.reactionPicker,
          { backgroundColor: colors.surface },
          containerStyle,
        ]}
      >
        {REACTIONS.map((reaction, index) => {
          const isSelected = currentReaction === reaction.emoji;

          return (
            <Pressable
              key={reaction.emoji}
              style={[
                styles.reactionOption,
                isSelected && { backgroundColor: reaction.color + '20' },
              ]}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onSelect(reaction.emoji);
              }}
            >
              <Animated.View
                entering={ZoomIn.delay(index * 50)}
                style={styles.reactionIconWrapper}
              >
                <Icon
                  name={reaction.icon as any}
                  size="lg"
                  customColor={isSelected ? reaction.color : colors.textMuted}
                />
              </Animated.View>
              <Text
                variant="caption"
                weight={isSelected ? 'semibold' : 'regular'}
                style={{ color: isSelected ? reaction.color : colors.textMuted }}
              >
                {reaction.label}
              </Text>
            </Pressable>
          );
        })}
      </Animated.View>
    </>
  );
}
```

---

### 5. Enhanced Comments Section

**Proposed:** Better threading and inline actions

```tsx
function CommentThread({ comment, depth = 0 }: CommentThreadProps) {
  const colors = useThemeColors();
  const [showReply, setShowReply] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const swipeX = useSharedValue(0);

  const panGesture = Gesture.Pan()
    .activeOffsetX([-20, 20])
    .onUpdate((e) => {
      swipeX.value = Math.max(-80, Math.min(0, e.translationX));
    })
    .onEnd((e) => {
      if (e.translationX < -50) {
        runOnJS(setShowReply)(true);
        runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
      }
      swipeX.value = withSpring(0);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: swipeX.value }],
  }));

  const actionsStyle = useAnimatedStyle(() => ({
    opacity: interpolate(swipeX.value, [-80, 0], [1, 0]),
    transform: [{ translateX: interpolate(swipeX.value, [-80, 0], [0, 80]) }],
  }));

  return (
    <View style={[styles.commentThread, depth > 0 && styles.nestedComment]}>
      {/* Swipe Actions */}
      <Animated.View style={[styles.swipeActions, actionsStyle]}>
        <View style={[styles.replySwipeAction, { backgroundColor: colors.primary }]}>
          <Icon name="reply" size="sm" customColor="#fff" />
        </View>
      </Animated.View>

      <GestureDetector gesture={panGesture}>
        <Animated.View
          entering={FadeInDown.delay(depth * 50)}
          style={[styles.commentCard, animatedStyle]}
        >
          {/* Thread Indicator for Nested */}
          {depth > 0 && (
            <View
              style={[
                styles.threadLine,
                { backgroundColor: colors.border },
              ]}
            />
          )}

          {/* Comment Header */}
          <View style={styles.commentHeader}>
            <Avatar
              source={comment.userEffectiveAvatarUrl}
              name={comment.userEffectiveDisplayName}
              size={depth > 0 ? 'xs' : 'sm'}
            />
            <View style={styles.commentMeta}>
              <View style={styles.authorRow}>
                <Text variant="caption" weight="semibold">
                  {comment.userEffectiveDisplayName}
                </Text>
                {comment.visibleToOwner && (
                  <View style={[styles.visibilityBadge, { backgroundColor: colors.success + '15' }]}>
                    <Icon name="eye" size="xs" customColor={colors.success} />
                    <Text variant="caption" style={{ color: colors.success }}>Public</Text>
                  </View>
                )}
              </View>
              <Text variant="caption" color="muted">
                {formatRelativeTime(comment.createdAt)}
                {comment.isEdited && ' · edited'}
              </Text>
            </View>
          </View>

          {/* Comment Content */}
          {isEditing ? (
            <EditCommentInput
              initialValue={comment.content}
              onSave={(content) => {
                handleUpdateComment(comment.id, content);
                setIsEditing(false);
              }}
              onCancel={() => setIsEditing(false)}
            />
          ) : (
            <Text variant="body" style={styles.commentContent}>
              {comment.content}
            </Text>
          )}

          {/* Actions */}
          <View style={styles.commentActions}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync();
                setShowReply(true);
              }}
              style={styles.actionButton}
            >
              <Text variant="caption" weight="medium" color="primary">Reply</Text>
            </Pressable>

            {comment.isOwnComment && (
              <>
                <Text variant="caption" color="muted"> · </Text>
                <Pressable
                  onPress={() => setIsEditing(true)}
                  style={styles.actionButton}
                >
                  <Text variant="caption" weight="medium" color="primary">Edit</Text>
                </Pressable>
                <Text variant="caption" color="muted"> · </Text>
                <Pressable
                  onPress={() => handleDeleteComment(comment.id)}
                  style={styles.actionButton}
                >
                  <Text variant="caption" weight="medium" style={{ color: colors.error }}>
                    Delete
                  </Text>
                </Pressable>
              </>
            )}
          </View>
        </Animated.View>
      </GestureDetector>

      {/* Inline Reply Input */}
      {showReply && (
        <Animated.View entering={FadeInDown.duration(200)} style={styles.inlineReply}>
          <CommentInput
            placeholder={`Reply to ${comment.userEffectiveDisplayName}...`}
            onSubmit={(content) => {
              handleCreateReply(comment.id, content);
              setShowReply(false);
            }}
            onCancel={() => setShowReply(false)}
            autoFocus
          />
        </Animated.View>
      )}

      {/* Nested Replies */}
      {comment.replies?.map((reply) => (
        <CommentThread key={reply.id} comment={reply} depth={depth + 1} />
      ))}
    </View>
  );
}
```

---

### 6. Enhanced Share Sheet

**Proposed:** Native share with preview card

```tsx
function ShareItemSheet({
  item,
  visible,
  onClose,
}: ShareItemSheetProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();

  const handleShare = async (method: 'native' | 'copy' | 'message') => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    const message = item.url
      ? `Check out "${item.name}"${item.price ? ` - $${item.price.toFixed(2)}` : ''}\n${item.url}`
      : `Check out "${item.name}" on my wishlist!${item.price ? ` $${item.price.toFixed(2)}` : ''}`;

    switch (method) {
      case 'native':
        await Share.share({ message, title: item.name });
        break;
      case 'copy':
        await Clipboard.setStringAsync(item.url || message);
        showToast({ message: 'Copied to clipboard', type: 'success' });
        break;
      case 'message':
        // Open messages with pre-filled text
        Linking.openURL(`sms:&body=${encodeURIComponent(message)}`);
        break;
    }
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={[styles.shareSheet, { paddingBottom: insets.bottom }]}>
        {/* Item Preview */}
        <View style={[styles.sharePreview, { backgroundColor: colors.base200 }]}>
          {item.thumbnailUrl && (
            <Image source={{ uri: item.thumbnailUrl }} style={styles.sharePreviewImage} />
          )}
          <View style={styles.sharePreviewInfo}>
            <Text variant="body" weight="semibold" numberOfLines={2}>
              {item.name}
            </Text>
            {item.price && (
              <PriceDisplay value={Math.round(item.price * 100)} size="sm" />
            )}
          </View>
        </View>

        {/* Share Options */}
        <View style={styles.shareOptions}>
          <Pressable style={styles.shareOption} onPress={() => handleShare('native')}>
            <View style={[styles.shareOptionIcon, { backgroundColor: colors.primary + '15' }]}>
              <Icon name="share" size="md" customColor={colors.primary} />
            </View>
            <Text variant="caption" weight="medium">Share</Text>
          </Pressable>

          <Pressable style={styles.shareOption} onPress={() => handleShare('copy')}>
            <View style={[styles.shareOptionIcon, { backgroundColor: colors.info + '15' }]}>
              <Icon name="copy" size="md" customColor={colors.info} />
            </View>
            <Text variant="caption" weight="medium">Copy Link</Text>
          </Pressable>

          <Pressable style={styles.shareOption} onPress={() => handleShare('message')}>
            <View style={[styles.shareOptionIcon, { backgroundColor: colors.success + '15' }]}>
              <Icon name="comment" size="md" customColor={colors.success} />
            </View>
            <Text variant="caption" weight="medium">Message</Text>
          </Pressable>

          {item.url && (
            <Pressable
              style={styles.shareOption}
              onPress={() => {
                Linking.openURL(item.url!);
                onClose();
              }}
            >
              <View style={[styles.shareOptionIcon, { backgroundColor: colors.warning + '15' }]}>
                <Icon name="external-link" size="md" customColor={colors.warning} />
              </View>
              <Text variant="caption" weight="medium">Open Link</Text>
            </Pressable>
          )}
        </View>
      </View>
    </BottomSheet>
  );
}
```

---

### 7. Skeleton Loading State

**Proposed:** Comprehensive skeleton for loading

```tsx
function ItemDetailSkeleton() {
  const colors = useThemeColors();

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Image Skeleton */}
      <Skeleton width="100%" height={300} borderRadius={0} />

      <View style={styles.details}>
        {/* Title */}
        <Skeleton width="80%" height={32} borderRadius={borderRadius.sm} />
        <View style={styles.spacer} />

        {/* Price */}
        <Skeleton width="30%" height={24} borderRadius={borderRadius.sm} />
        <View style={styles.spacer} />

        {/* Badges */}
        <View style={styles.row}>
          <Skeleton width={80} height={24} borderRadius={borderRadius.full} />
          <Skeleton width={100} height={24} borderRadius={borderRadius.full} />
        </View>
        <View style={styles.largeSpacer} />

        {/* Section */}
        <Skeleton width="25%" height={12} borderRadius={borderRadius.xs} />
        <View style={styles.smallSpacer} />
        <Skeleton width="100%" height={60} borderRadius={borderRadius.md} />
        <View style={styles.largeSpacer} />

        {/* Buttons */}
        <Skeleton width="100%" height={48} borderRadius={borderRadius.md} />
        <View style={styles.spacer} />
        <View style={styles.row}>
          <Skeleton width="70%" height={48} borderRadius={borderRadius.md} />
          <Skeleton width="28%" height={48} borderRadius={borderRadius.md} />
        </View>
      </View>
    </ScrollView>
  );
}
```

---

### 8. Complete Item Detail Screen

```tsx
export default function ItemDetailScreen() {
  const { id, groupId } = useLocalSearchParams<{ id: string; groupId?: string }>();
  const colors = useThemeColors();
  const [showShareSheet, setShowShareSheet] = useState(false);
  const scrollY = useSharedValue(0);

  const itemQuery = trpc.item.getById.useQuery({ id: id! }, { enabled: !!id });
  const item = itemQuery.data;

  // Animated header opacity based on scroll
  const headerStyle = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(
      scrollY.value,
      [0, 200],
      ['transparent', colors.background]
    ),
  }));

  if (itemQuery.isLoading) {
    return <ItemDetailSkeleton />;
  }

  if (!item) {
    return <ErrorState message="Item not found" />;
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: '',
          headerTransparent: true,
          headerStyle: headerStyle,
          headerRight: () => (
            <View style={styles.headerButtons}>
              <HeaderButton
                icon="share"
                onPress={() => {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  setShowShareSheet(true);
                }}
              />
              {item.isOwner && (
                <>
                  <HeaderButton
                    icon="pencil"
                    onPress={() => router.push(`/item/${id}/edit`)}
                  />
                  <HeaderButton
                    icon="trash-o"
                    color="error"
                    onPress={handleDelete}
                  />
                </>
              )}
            </View>
          ),
        }}
      />

      <Animated.ScrollView
        style={[styles.container, { backgroundColor: colors.background }]}
        contentContainerStyle={styles.content}
        scrollEventThrottle={16}
        onScroll={(e) => {
          scrollY.value = e.nativeEvent.contentOffset.y;
        }}
      >
        {/* Image */}
        {item.thumbnailUrl && <ItemImage uri={item.thumbnailUrl} />}

        <View style={styles.details}>
          {/* Name & Price */}
          <Animated.View entering={FadeInDown}>
            <Text variant="h2">{item.name}</Text>
            {item.price != null && (
              <PriceDisplay
                value={Math.round(item.price * 100)}
                size="lg"
                style={styles.price}
              />
            )}
          </Animated.View>

          {/* Status Badges */}
          <Animated.View entering={FadeInDown.delay(100)} style={styles.badges}>
            <StatusBadges item={item} />
          </Animated.View>

          {/* Specs */}
          {(item.notes || item.size || item.color) && (
            <ItemSpecs item={item} />
          )}

          {/* Wishlist Link */}
          <WishlistLink wishlist={item.wishlist} />

          {/* URL Actions */}
          {item.url && <UrlActions url={item.url} />}

          {/* Group Dib */}
          {!item.isOwner && groupId && (
            <GroupDibSection itemId={id!} item={item} />
          )}

          {/* Reactions */}
          {groupId && !item.isOwner && (
            <ReactionsSection itemId={id!} groupId={groupId} />
          )}

          {/* Comments */}
          {groupId && !item.isOwner && (
            <CommentsSection itemId={id!} groupId={groupId} />
          )}
        </View>
      </Animated.ScrollView>

      {/* Floating Action Bar */}
      {!item.isOwner && (
        <FloatingActionBar
          item={item}
          onDib={handleDib}
          onUndib={handleUndib}
          onMarkPurchased={handleMarkPurchased}
          isPurchased={isPurchased}
        />
      )}

      {/* Share Sheet */}
      <ShareItemSheet
        item={item}
        visible={showShareSheet}
        onClose={() => setShowShareSheet(false)}
      />
    </>
  );
}
```

---

## Testing Checklist

- [ ] Image zoom works with pinch and double-tap
- [ ] Floating action bar appears/hides appropriately
- [ ] Group dib progress animates smoothly
- [ ] Reaction picker opens with animation
- [ ] Comments support swipe-to-reply
- [ ] Comment threading displays correctly
- [ ] Share sheet shows item preview
- [ ] Skeleton loading state displays during fetch
- [ ] All haptic feedback triggers appropriately
- [ ] Header becomes opaque on scroll
