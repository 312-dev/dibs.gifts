import { ItemPriority } from '@/shared/types/item-priority';

export const priorityTheme = {
  HIGH: {
    label: 'HIGH PRIORITY',
    badge: 'bg-error/10 text-error border-error/30',
    region: 'bg-error/10 border-error',
    hover: 'bg-error/20',
    text: 'text-error',
  },
  MEDIUM: {
    label: 'MEDIUM PRIORITY',
    badge: 'bg-warning/10 text-warning border-warning/30',
    region: 'bg-warning/10 border-warning',
    hover: 'bg-warning/20',
    text: 'text-warning',
  },
  LOW: {
    label: 'LOW PRIORITY',
    badge: 'bg-info/10 text-info border-info/30',
    region: 'bg-info/10 border-info',
    hover: 'bg-info/20',
    text: 'text-info',
  },
} as const satisfies Record<ItemPriority, {
  label: string;
  badge: string;
  region: string;
  hover: string;
  text: string;
}>;
