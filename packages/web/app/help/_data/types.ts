import { type LucideIcon } from 'lucide-react';

export type KBCategory =
  | 'getting-started'
  | 'wishlists'
  | 'groups'
  | 'dibs'
  | 'events'
  | 'account'
  | 'sharing'
  | 'troubleshooting';

export interface ArticleMetadata {
  slug: string;
  title: string;
  description: string;
  category: KBCategory;
  tags: string[];
  lastUpdated: string;
  readingTime: number;
  relatedArticles?: string[];
}

export interface CategoryMeta {
  id: KBCategory;
  name: string;
  description: string;
  icon: LucideIcon;
  color: string; // DaisyUI color class (e.g., 'primary', 'info', 'success')
}

export interface Article {
  metadata: ArticleMetadata;
  Content: React.ComponentType;
}
