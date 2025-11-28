import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { type ArticleMetadata } from '../_data/types';
import { getArticleBySlug } from '../_data/articles';

interface RelatedArticlesProps {
  slugs: string[];
}

export function RelatedArticles({ slugs }: RelatedArticlesProps) {
  const articles = slugs
    .map((slug) => getArticleBySlug(slug))
    .filter((a): a is NonNullable<typeof a> => a !== undefined);

  if (articles.length === 0) {
    return null;
  }

  return (
    <div className="mt-8 pt-6 border-t border-base-300">
      <h3 className="font-heading font-bold text-base-content mb-4">
        Related articles
      </h3>
      <ul className="space-y-2">
        {articles.map((article) => (
          <li key={article.metadata.slug}>
            <Link
              href={`/help/article/${article.metadata.slug}`}
              className="group flex items-center gap-2 text-base-content/70 hover:text-primary transition-colors"
            >
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              {article.metadata.title}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
