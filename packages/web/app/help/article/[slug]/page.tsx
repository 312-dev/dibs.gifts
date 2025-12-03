import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { HelpBreadcrumbs } from '../../_components/HelpBreadcrumbs';
import { ArticleFeedback } from '../../_components/ArticleFeedback';
import { RelatedArticles } from '../../_components/RelatedArticles';
import { getArticleBySlug, articles } from '../../_data/articles';
import { getCategoryById } from '../../_data/categories';
import { getArticleLastModified, formatArticleDate } from '../../_data/git-dates';
import { Clock, Calendar } from 'lucide-react';
import Link from 'next/link';

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    return { title: 'Article Not Found' };
  }

  return {
    title: `${article.metadata.title} - Help Center`,
    description: article.metadata.description,
  };
}

export async function generateStaticParams() {
  return articles.map((article) => ({ slug: article.metadata.slug }));
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const { metadata, Content } = article;
  const category = getCategoryById(metadata.category);
  const lastModifiedDate = getArticleLastModified(metadata.slug, metadata.category, metadata.lastUpdated);
  const formattedDate = formatArticleDate(lastModifiedDate);

  return (
    <div className="py-8 px-4 sm:px-6">
      <div className="max-w-2xl mx-auto">
        <HelpBreadcrumbs
          items={[
            { label: category?.name || metadata.category, href: `/help/${metadata.category}` },
            { label: metadata.title },
          ]}
        />

        {/* Article header */}
        <header className="mb-6">
          <h1 className="text-2xl font-heading font-semibold text-base-content mb-2">
            {metadata.title}
          </h1>
          <p className="text-base text-base-content/60 mb-3">
            {metadata.description}
          </p>
          <div className="flex items-center gap-4 text-xs text-base-content/40">
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {metadata.readingTime} min read
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              Updated {formattedDate}
            </span>
          </div>
        </header>

        {/* Article content */}
        <article className="help-article">
          <Content />
        </article>

        {/* Related articles */}
        {metadata.relatedArticles && metadata.relatedArticles.length > 0 && (
          <RelatedArticles slugs={metadata.relatedArticles} />
        )}

        {/* Feedback */}
        <ArticleFeedback articleSlug={metadata.slug} />

        {/* Back link */}
        <div className="mt-8 pt-6 border-t border-base-200">
          <Link
            href={`/help/${metadata.category}`}
            className="text-primary hover:underline text-sm"
          >
            ← Back to {category?.name || 'category'}
          </Link>
        </div>
      </div>
    </div>
  );
}
