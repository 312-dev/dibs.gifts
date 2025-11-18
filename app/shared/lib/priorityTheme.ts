import { ItemPriority } from '@/entities/item/Item.entity';

export const priorityTheme = {
  HIGH: {
    label: 'HIGH PRIORITY',
    badge: 'bg-destructive/10 text-destructive border-destructive/30',
    region: 'bg-destructive/10 border-destructive',
    hover: 'bg-destructive/20',
    text: 'text-destructive',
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
