# Wishlist Detail Screen Improvement Plan

## Current State Analysis

**File:** `packages/mobile/app/wishlist/[id].tsx`

The Wishlist Detail screen displays:
- Header with wishlist info (icon, name, owner)
- Sort/filter controls
- Items list with status badges
- Gift ideas section (for non-owners)
- Suggest gift button

### Current Issues
1. Header is basic - no hero image or visual interest
2. Item cards are dense with small touch targets
3. Sort controls feel cramped
4. No visual differentiation by item priority
5. Missing quick dib action
6. Gift ideas section could be more prominent
7. No sharing functionality visible

---

## Proposed Improvements

### 1. Hero Header with Parallax

**Proposed:** Visual header with wishlist cover/first item image

```tsx
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedScrollHandler,
  interpolate,
  Extrapolate,
} from 'react-native-reanimated';

function WishlistDetailScreen() {
  const scrollY = useSharedValue(0);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = event.contentOffset.y;
    },
  });

  const headerAnimatedStyle = useAnimatedStyle(() => {
    const scale = interpolate(
      scrollY.value,
      [-100, 0],
      [1.3, 1],
      Extrapolate.CLAMP
    );
    const translateY = interpolate(
      scrollY.value,
      [0, 200],
      [0, -100],
      Extrapolate.CLAMP
    );

    return {
      transform: [{ scale }, { translateY }],
    };
  });

  return (
    <>
      <Stack.Screen options={{ headerTransparent: true }} />

      <Animated.ScrollView onScroll={scrollHandler} scrollEventThrottle={16}>
        {/* Hero Header */}
        <Animated.View style={[styles.heroContainer, headerAnimatedStyle]}>
          {wishlist.heroImage ? (
            <Image source={{ uri: wishlist.heroImage }} style={styles.heroImage} />
          ) : (
            <LinearGradient
              colors={getTypeGradient(wishlist.type)}
              style={styles.heroGradient}
            />
          )}
          <LinearGradient
            colors={['transparent', colors.background]}
            style={styles.heroOverlay}
          />
        </Animated.View>

        {/* Content below hero */}
        <View style={styles.content}>
          <WishlistInfo wishlist={wishlist} isOwner={isOwner} />
          {/* ... */}
        </View>
      </Animated.ScrollView>
    </>
  );
}
```

---

### 2. Wishlist Info Card (Below Hero)

```tsx
function WishlistInfo({ wishlist, isOwner }) {
  return (
    <Animated.View entering={FadeInUp.delay(100)} style={styles.infoCard}>
      <View style={styles.infoHeader}>
        <View style={[styles.typeIcon, { backgroundColor: getTypeColor(wishlist.type) + '20' }]}>
          <Icon name={getTypeIcon(wishlist.type)} size="lg" customColor={getTypeColor(wishlist.type)} />
        </View>

        <View style={styles.infoContent}>
          <Text variant="h2" numberOfLines={2}>{wishlist.name}</Text>
          <Text variant="body" color="muted">
            {isOwner ? 'Your wishlist' : `by ${wishlist.owner?.displayName}`}
          </Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickActions}>
          <IconButton
            icon={isPinned ? 'thumb-tack' : 'thumb-tack'}
            onPress={handleTogglePin}
            active={isPinned}
          />
          <IconButton icon="share" onPress={handleShare} />
          {isOwner && <IconButton icon="pencil" onPress={handleEdit} />}
        </View>
      </View>

      {wishlist.description && (
        <Text variant="body" color="muted" style={styles.description}>
          {wishlist.description}
        </Text>
      )}

      {/* Progress Summary */}
      <View style={styles.progressSummary}>
        <ProgressRing progress={dibbedProgress} size={50} />
        <View style={styles.progressInfo}>
          <Text variant="h4">{items.length} items</Text>
          <Text variant="caption" color="muted">
            {dibbedCount} dibbed · {availableCount} available
          </Text>
        </View>
        <Text variant="h4" color="muted">
          ${totalValue.toFixed(0)}
        </Text>
      </View>
    </Animated.View>
  );
}
```

---

### 3. Enhanced Sort/Filter Bar

**Proposed:** Sticky filter bar with better UX

```tsx
function FilterBar({ sortBy, setSortBy, hideClaimedItems, setHideClaimedItems, isOwner }) {
  return (
    <BlurView intensity={90} tint="light" style={styles.filterBar}>
      {/* Sort Segmented Control */}
      <View style={styles.sortSegment}>
        {SORT_OPTIONS.map((option) => (
          <Pressable
            key={option.value}
            style={[
              styles.sortOption,
              sortBy === option.value && styles.sortOptionActive,
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setSortBy(option.value);
            }}
          >
            <Icon name={option.icon} size="xs" color={sortBy === option.value ? 'primary' : 'muted'} />
            <Text
              variant="caption"
              weight="medium"
              color={sortBy === option.value ? 'primary' : 'muted'}
            >
              {option.label}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Filter Toggle */}
      {!isOwner && (
        <Pressable
          style={styles.filterToggle}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setHideClaimedItems(!hideClaimedItems);
          }}
        >
          <Icon
            name={hideClaimedItems ? 'eye-slash' : 'eye'}
            size="sm"
            color={hideClaimedItems ? 'primary' : 'muted'}
          />
        </Pressable>
      )}
    </BlurView>
  );
}

const SORT_OPTIONS = [
  { value: 'priority', label: 'Priority', icon: 'sort-amount-asc' },
  { value: 'price-low', label: '$ Low', icon: 'arrow-down' },
  { value: 'price-high', label: '$ High', icon: 'arrow-up' },
];
```

---

### 4. Enhanced Item Cards

**Proposed:** Swipeable cards with quick actions

```tsx
import { Swipeable } from 'react-native-gesture-handler';

function ItemCard({ item, isOwner, onDib, onUndib, groupId }) {
  const scale = useSharedValue(1);
  const isDibbed = item.dibs?.length > 0;
  const isPurchased = item.dibs?.some(d => d.purchased);
  const myDib = item.dibs?.find(d => d.isCurrentUser);

  const renderRightActions = () => {
    if (isOwner) {
      return (
        <View style={styles.swipeActions}>
          <SwipeAction
            icon="pencil"
            color={colors.primary}
            onPress={() => router.push(`/item/${item.id}/edit`)}
          />
          <SwipeAction
            icon="trash-o"
            color={colors.error}
            onPress={() => handleDeleteItem(item.id)}
          />
        </View>
      );
    }

    if (!isDibbed) {
      return (
        <SwipeAction
          icon="hand-paper-o"
          label="Dib"
          color={colors.success}
          onPress={() => onDib(item)}
        />
      );
    }

    if (myDib) {
      return (
        <SwipeAction
          icon="undo"
          label="Release"
          color={colors.warning}
          onPress={() => onUndib(item)}
        />
      );
    }

    return null;
  };

  return (
    <Animated.View entering={FadeInRight.delay(index * 50)}>
      <Swipeable renderRightActions={renderRightActions}>
        <Pressable
          style={[
            styles.itemCard,
            isPurchased && styles.itemCardPurchased,
          ]}
          onPress={() => router.push(`/item/${item.id}${groupId ? `?groupId=${groupId}` : ''}`)}
          onPressIn={() => {
            scale.value = withSpring(0.98);
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          }}
          onPressOut={() => scale.value = withSpring(1)}
        >
          <Animated.View style={[styles.itemCardInner, { transform: [{ scale }] }]}>
            {/* Priority Indicator */}
            {item.priority && item.priority <= 3 && (
              <View style={[styles.priorityBadge, { backgroundColor: getPriorityColor(item.priority) }]}>
                <Text variant="caption" style={{ color: '#fff' }}>
                  {item.priority === 1 ? '★' : item.priority === 2 ? '★★' : '★★★'}
                </Text>
              </View>
            )}

            {/* Item Image */}
            <ItemThumbnail item={item} size="lg" />

            {/* Item Info */}
            <View style={styles.itemInfo}>
              <Text variant="body" weight="medium" numberOfLines={2}>
                {item.name}
              </Text>

              {item.price && (
                <PriceDisplay value={item.price} size="sm" />
              )}

              {/* Status */}
              <View style={styles.statusRow}>
                {isPurchased ? (
                  <StatusBadge variant="success" icon="check" label="Purchased" />
                ) : isDibbed ? (
                  <StatusBadge variant="primary" icon="hand-paper-o" label="Dibbed" />
                ) : (
                  <StatusBadge variant="ghost" label="Available" />
                )}

                {item.commentCount > 0 && (
                  <View style={styles.commentIndicator}>
                    <Icon name="comment-o" size="xs" color="muted" />
                    <Text variant="caption" color="muted">{item.commentCount}</Text>
                  </View>
                )}
              </View>
            </View>

            <Icon name="chevron-right" size="sm" color="muted" />
          </Animated.View>
        </Pressable>
      </Swipeable>
    </Animated.View>
  );
}
```

---

### 5. Quick Dib Modal

**Proposed:** Bottom sheet for quick dib action

```tsx
import { BottomSheetModal } from '@gorhom/bottom-sheet';

function QuickDibSheet({ item, onDib, onGroupDib, bottomSheetRef }) {
  return (
    <BottomSheetModal ref={bottomSheetRef} snapPoints={['50%']}>
      <View style={styles.dibSheetContent}>
        {/* Item Preview */}
        <View style={styles.dibItemPreview}>
          <ItemThumbnail item={item} size="xl" />
          <View style={styles.dibItemInfo}>
            <Text variant="h4" numberOfLines={2}>{item.name}</Text>
            {item.price && <PriceDisplay value={item.price} size="md" />}
          </View>
        </View>

        <Divider style={styles.dibDivider} />

        {/* Dib Options */}
        <Text variant="h5" style={styles.dibOptionsTitle}>How would you like to dib?</Text>

        <View style={styles.dibOptions}>
          <Pressable
            style={styles.dibOption}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onDib();
            }}
          >
            <View style={[styles.dibOptionIcon, { backgroundColor: colors.success + '15' }]}>
              <Icon name="user" size="lg" customColor={colors.success} />
            </View>
            <Text variant="label" weight="semibold">Just Me</Text>
            <Text variant="caption" color="muted">I'll get this myself</Text>
          </Pressable>

          <Pressable
            style={styles.dibOption}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              onGroupDib();
            }}
          >
            <View style={[styles.dibOptionIcon, { backgroundColor: colors.secondary + '15' }]}>
              <Icon name="users" size="lg" customColor={colors.secondary} />
            </View>
            <Text variant="label" weight="semibold">Group Gift</Text>
            <Text variant="caption" color="muted">Split with others</Text>
          </Pressable>
        </View>
      </View>
    </BottomSheetModal>
  );
}
```

---

### 6. Gift Ideas Section Enhancement

**Proposed:** More visually distinct section

```tsx
function GiftIdeasSection({ giftIdeas, onSuggest, wishlistId, groupId }) {
  return (
    <View style={styles.giftIdeasSection}>
      {/* Section Header */}
      <LinearGradient
        colors={[colors.secondary + '15', 'transparent']}
        style={styles.giftIdeasHeader}
      >
        <View style={styles.giftIdeasTitleRow}>
          <Icon name="lightbulb-o" size="md" customColor={colors.secondary} />
          <Text variant="h5">Gift Ideas</Text>
          <Badge variant="secondary" size="sm">{giftIdeas.length}</Badge>
        </View>
        <Text variant="caption" color="muted">
          Secret suggestions from others - hidden from the wishlist owner
        </Text>
      </LinearGradient>

      {/* Gift Ideas List */}
      {giftIdeas.length > 0 ? (
        <View style={styles.giftIdeasList}>
          {giftIdeas.map((idea, index) => (
            <GiftIdeaCard
              key={idea.id}
              item={idea}
              index={index}
              groupId={groupId}
            />
          ))}
        </View>
      ) : (
        <View style={styles.noGiftIdeas}>
          <Text variant="body" color="muted">
            No gift ideas yet. Be the first to suggest one!
          </Text>
        </View>
      )}

      {/* Suggest Button */}
      <Button
        variant="outline"
        leftIcon={<Icon name="plus" color="secondary" />}
        onPress={onSuggest}
        style={styles.suggestButton}
      >
        Suggest a Gift Idea
      </Button>
    </View>
  );
}

function GiftIdeaCard({ item, index, groupId }) {
  return (
    <Animated.View entering={FadeInUp.delay(index * 60)}>
      <Pressable
        style={[styles.giftIdeaCard, { borderColor: colors.secondary + '30' }]}
        onPress={() => router.push(`/item/${item.id}${groupId ? `?groupId=${groupId}` : ''}`)}
      >
        <View style={[styles.giftIdeaBadge, { backgroundColor: colors.secondary }]}>
          <Icon name="lightbulb-o" size="xs" customColor="#fff" />
        </View>

        <ItemThumbnail item={item} size="md" />

        <View style={styles.giftIdeaInfo}>
          <Text variant="body" weight="medium" numberOfLines={1}>
            {item.name}
          </Text>
          {item.price && <PriceDisplay value={item.price} size="sm" />}
          <Text variant="caption" color="muted">
            Suggested by {item.suggestedBy?.displayName}
          </Text>
        </View>

        <Icon name="chevron-right" size="xs" color="muted" />
      </Pressable>
    </Animated.View>
  );
}
```

---

### 7. Share Wishlist Sheet

```tsx
function ShareWishlistSheet({ wishlist, bottomSheetRef }) {
  const shareUrl = `https://dib.gifts/wishlist/${wishlist.id}`;

  const handleShare = async () => {
    await Share.share({
      title: wishlist.name,
      message: `Check out my wishlist: ${wishlist.name}\n${shareUrl}`,
      url: shareUrl,
    });
    bottomSheetRef.current?.dismiss();
  };

  const handleCopyLink = async () => {
    await Clipboard.setStringAsync(shareUrl);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Show toast
  };

  return (
    <BottomSheetModal ref={bottomSheetRef} snapPoints={['35%']}>
      <View style={styles.shareContent}>
        <Text variant="h4">Share Wishlist</Text>

        <View style={styles.shareOptions}>
          <ShareOption
            icon="share-alt"
            label="Share"
            onPress={handleShare}
          />
          <ShareOption
            icon="link"
            label="Copy Link"
            onPress={handleCopyLink}
          />
          <ShareOption
            icon="qrcode"
            label="QR Code"
            onPress={() => setShowQR(true)}
          />
        </View>

        {/* QR Code Display */}
        {showQR && (
          <View style={styles.qrContainer}>
            <QRCode value={shareUrl} size={150} />
          </View>
        )}
      </View>
    </BottomSheetModal>
  );
}
```

---

### 8. Owner-Only: Add Item FAB

```tsx
function AddItemFAB({ wishlistId }) {
  const scale = useSharedValue(1);

  return (
    <Animated.View style={[styles.fab, { transform: [{ scale }] }]}>
      <Pressable
        onPressIn={() => scale.value = withSpring(0.9)}
        onPressOut={() => scale.value = withSpring(1)}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          router.push(`/wishlist/${wishlistId}/add-item`);
        }}
      >
        <LinearGradient
          colors={[colors.primary, colors.primaryDark]}
          style={styles.fabGradient}
        >
          <Icon name="plus" customColor="#fff" size="lg" />
        </LinearGradient>
      </Pressable>
    </Animated.View>
  );
}
```

---

## Skeleton Loading

```tsx
function WishlistDetailSkeleton() {
  return (
    <View style={styles.container}>
      {/* Hero skeleton */}
      <SkeletonBox height={200} />

      {/* Info card skeleton */}
      <View style={styles.infoSkeleton}>
        <SkeletonBox width={60} height={60} borderRadius={30} />
        <View style={styles.infoTextSkeleton}>
          <SkeletonBox width={200} height={24} />
          <SkeletonBox width={120} height={16} style={{ marginTop: 8 }} />
        </View>
      </View>

      {/* Items skeleton */}
      {[1, 2, 3, 4].map(i => (
        <View key={i} style={styles.itemSkeleton}>
          <SkeletonBox width={64} height={64} borderRadius={8} />
          <View style={styles.itemInfoSkeleton}>
            <SkeletonBox width={180} height={18} />
            <SkeletonBox width={80} height={14} style={{ marginTop: 6 }} />
            <SkeletonBox width={100} height={20} style={{ marginTop: 8 }} />
          </View>
        </View>
      ))}
    </View>
  );
}
```

---

## Testing Checklist

- [ ] Hero parallax animation is smooth
- [ ] Sort/filter controls work correctly
- [ ] Swipe actions work on item cards
- [ ] Quick dib modal functions
- [ ] Share sheet works with native share
- [ ] Gift ideas section displays for non-owners
- [ ] FAB appears for owners only
- [ ] Pull-to-refresh works
- [ ] Screen reader navigation works
