import Link from 'next/link';
import { Clock, ChevronRight } from 'lucide-react';
import { type ArticleMetadata } from '../_data/types';
import { getCategoryById } from '../_data/categories';

interface ArticleCardProps {
  article: ArticleMetadata;
  showCategory?: boolean;
}

export function ArticleCard({ article, showCategory = false }: ArticleCardProps) {
  const category = getCategoryById(article.category);

  return (
    <Link
      href={`/help/article/${article.slug}`}
      className="group flex items-center gap-4 p-4 rounded-xl hover:bg-base-200/50 transition-colors"
    >
      <div className="flex-1 min-w-0">
        <h3 className="text-base font-medium text-base-content group-hover:text-primary transition-colors line-clamp-1 mb-1">
          {article.title}
        </h3>
        <p className="text-sm text-base-content/60 line-clamp-2 mb-2">
          {article.description}
        </p>
        <div className="flex items-center gap-3 text-xs text-base-content/50">
          {showCategory && category && (
            <span
              className="badge badge-sm"
              style={{
                backgroundColor: `oklch(var(--${category.color}) / 0.1)`,
                color: `oklch(var(--${category.color}))`,
              }}
            >
              {category.name}
            </span>
          )}
          <span className="flex items-center gap-1">
            <Clock className="h-3 w-3" />
            {article.readingTime} min read
          </span>
        </div>
      </div>
      <ChevronRight className="h-5 w-5 text-base-content/30 group-hover:text-primary group-hover:translate-x-1 transition-all flex-shrink-0" />
    </Link>
  );
}
