import {
  Rocket,
  Heart,
  Users,
  Gift,
  Calendar,
  User,
  Share2,
  HelpCircle,
} from 'lucide-react';
import { type CategoryMeta, type KBCategory } from './types';

export const categories: CategoryMeta[] = [
  {
    id: 'getting-started',
    name: 'Getting Started',
    description: 'New to dib.gifts? Start here!',
    icon: Rocket,
    color: 'primary',
  },
  {
    id: 'wishlists',
    name: 'Wishlists',
    description: 'Create and manage your lists',
    icon: Heart,
    color: 'info',
  },
  {
    id: 'groups',
    name: 'Groups',
    description: 'Family and friend groups',
    icon: Users,
    color: 'secondary',
  },
  {
    id: 'dibs',
    name: 'Dibs',
    description: 'Claim gifts for others',
    icon: Gift,
    color: 'success',
  },
  {
    id: 'events',
    name: 'Events',
    description: 'Birthdays and holidays',
    icon: Calendar,
    color: 'accent',
  },
  {
    id: 'account',
    name: 'Account',
    description: 'Your profile and settings',
    icon: User,
    color: 'neutral',
  },
  {
    id: 'sharing',
    name: 'Sharing',
    description: 'Who sees what',
    icon: Share2,
    color: 'warning',
  },
  {
    id: 'troubleshooting',
    name: 'Troubleshooting',
    description: 'Fix common problems',
    icon: HelpCircle,
    color: 'error',
  },
];

export const getCategoryById = (id: KBCategory): CategoryMeta | undefined => {
  return categories.find((cat) => cat.id === id);
};

export const getCategoryBySlug = (slug: string): CategoryMeta | undefined => {
  return categories.find((cat) => cat.id === slug);
};
