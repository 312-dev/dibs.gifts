/**
 * Dibgifts Mobile UI Components
 *
 * Re-exports all design system components for easy importing.
 */

// Text components
export {
  Text,
  Heading1,
  Heading2,
  Heading3,
  Heading4,
  Heading5,
  Heading6,
  BodyText,
  Caption,
  Label,
  Code,
  type TextProps,
} from './Text';

// Button components
export {
  Button,
  PrimaryButton,
  SecondaryButton,
  GhostButton,
  OutlineButton,
  LinkButton,
  IconButton,
  type ButtonProps,
  type ButtonVariant,
  type ButtonSize,
  type ButtonShape,
} from './Button';

// Card components
export {
  Card,
  CardHeader,
  CardBody,
  CardFooter,
  CardImage,
  type CardProps,
  type CardVariant,
  type CardHeaderProps,
  type CardBodyProps,
  type CardFooterProps,
  type CardImageProps,
} from './Card';

// Input components
export {
  Input,
  PasswordInput,
  SearchInput,
  type InputProps,
  type InputVariant,
  type InputSize,
  type InputState,
  type PasswordInputProps,
  type SearchInputProps,
} from './Input';

// Badge components
export {
  Badge,
  NotificationBadge,
  StatusBadge,
  type BadgeProps,
  type BadgeVariant,
  type BadgeSize,
  type NotificationBadgeProps,
  type StatusType,
  type StatusBadgeProps,
} from './Badge';

// Avatar components
export {
  Avatar,
  AvatarGroup,
  type AvatarProps,
  type AvatarSize,
  type AvatarShape,
  type AvatarGroupProps,
} from './Avatar';

// Divider
export {
  Divider,
  type DividerProps,
  type DividerOrientation,
} from './Divider';

// Loading components
export {
  Loading,
  Skeleton,
  SkeletonGroup,
  PageLoading,
  type LoadingProps,
  type LoadingSize,
  type SkeletonProps,
  type SkeletonGroupProps,
} from './Loading';

// BottomSheet / Modal components
export {
  BottomSheet,
  ActionSheet,
  type BottomSheetProps,
  type ActionSheetProps,
  type ActionSheetAction,
} from './BottomSheet';

// Toast / Alert components
export {
  ToastProvider,
  useToast,
  Alert,
  type ToastType,
  type ToastConfig,
  type AlertProps,
  type AlertType,
} from './Toast';

// List components
export {
  ListItem,
  ListItemAvatar,
  ListSection,
  SimpleList,
  MenuItem,
  type ListItemProps,
  type ListItemAvatarProps,
  type ListSectionProps,
  type SimpleListProps,
  type MenuItemProps,
} from './List';

// EmptyState components
export {
  EmptyState,
  EmptyWishlist,
  EmptyGroups,
  EmptyNotifications,
  EmptySearch,
  EmptyDibs,
  ErrorState,
  type EmptyStateProps,
  type EmptyStateAction,
  type EmptyGroupsProps,
} from './EmptyState';

// Group components
export {
  GroupAvatar,
  type GroupAvatarProps,
  type GroupAvatarSize,
} from './GroupAvatar';

export {
  RoleBadge,
  type RoleBadgeProps,
  type RoleType,
} from './RoleBadge';

export {
  GroupCard,
  type GroupCardProps,
  type GroupData,
} from './GroupCard';

export {
  SectionHeader,
  type SectionHeaderProps,
} from './SectionHeader';

export {
  GroupsSkeleton,
  type GroupsSkeletonProps,
} from './GroupsSkeleton';

// FAB components
export {
  FAB,
  SimpleFAB,
  type FABProps,
  type FABAction,
  type SimpleFABProps,
} from './FAB';

// Header components
export {
  Header,
  HeaderButton,
  SearchHeader,
  type HeaderProps,
  type HeaderButtonProps,
  type SearchHeaderProps,
} from './Header';

// Icon components
export {
  Icon,
  IconContainer,
  Icons,
  type IconProps,
  type IconSize,
  type IconColor,
  type IconContainerProps,
} from './Icon';

// Switch / Checkbox / Radio components
export {
  Switch,
  Checkbox,
  Radio,
  RadioGroup,
  type SwitchProps,
  type CheckboxProps,
  type RadioProps,
  type RadioGroupProps,
} from './Switch';

// Price components
export {
  PriceInput,
  QuickAmounts,
  PriceDisplay,
  type PriceInputProps,
  type QuickAmountProps,
  type PriceDisplayProps,
  type CurrencyCode,
} from './PriceInput';

// Progress components
export {
  Progress,
  type ProgressProps,
  type ProgressSize,
  type ProgressColor,
} from './Progress';
