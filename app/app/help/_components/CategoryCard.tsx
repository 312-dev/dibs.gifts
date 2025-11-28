import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { type CategoryMeta } from '../_data/types';
import { cn } from '@/lib/utils';

interface CategoryCardProps {
  category: CategoryMeta;
  articleCount?: number;
}

export function CategoryCard({ category, articleCount }: CategoryCardProps) {
  const Icon = category.icon;

  return (
    <Link
      href={`/help/${category.id}`}
      className="group card bg-base-100 border border-base-200 hover:border-base-300 hover:shadow-lg transition-all duration-200"
    >
      <div className="card-body p-5">
        <div className="flex items-start gap-4">
          {/* Icon */}
          <div
            className={cn(
              'flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center',
              `bg-${category.color}/10 text-${category.color}`
            )}
            style={{
              backgroundColor: `oklch(var(--${category.color}) / 0.1)`,
              color: `oklch(var(--${category.color}))`,
            }}
          >
            <Icon className="h-6 w-6" />
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <h3 className="text-base font-heading font-bold text-base-content group-hover:text-primary transition-colors">
                {category.name}
              </h3>
              {articleCount !== undefined && (
                <span className="badge badge-ghost badge-sm whitespace-nowrap">
                  {articleCount} {articleCount === 1 ? 'article' : 'articles'}
                </span>
              )}
            </div>
            <p className="text-sm text-base-content/60 line-clamp-2">
              {category.description}
            </p>
          </div>

          {/* Arrow */}
          <ChevronRight className="h-5 w-5 text-base-content/30 group-hover:text-primary group-hover:translate-x-1 transition-all flex-shrink-0" />
        </div>
      </div>
    </Link>
  );
}
