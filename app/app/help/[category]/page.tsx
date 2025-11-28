import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { HelpBreadcrumbs } from '../_components/HelpBreadcrumbs';
import { ArticleCard } from '../_components/ArticleCard';
import { getCategoryBySlug, categories } from '../_data/categories';
import { getArticlesByCategory } from '../_data/articles';
import Link from 'next/link';
import { MessageCircle } from 'lucide-react';

interface Props {
  params: Promise<{ category: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category: categorySlug } = await params;
  const category = getCategoryBySlug(categorySlug);

  if (!category) {
    return { title: 'Category Not Found' };
  }

  return {
    title: `${category.name} - Help Center`,
    description: category.description,
  };
}

export async function generateStaticParams() {
  return categories.map((cat) => ({ category: cat.id }));
}

export default async function CategoryPage({ params }: Props) {
  const { category: categorySlug } = await params;
  const category = getCategoryBySlug(categorySlug);

  if (!category) {
    notFound();
  }

  const articles = getArticlesByCategory(category.id);
  const Icon = category.icon;

  return (
    <div className="py-8 px-4 sm:px-6">
      <div className="max-w-4xl mx-auto">
        <HelpBreadcrumbs items={[{ label: category.name }]} />

        {/* Category header */}
        <div className="flex items-center gap-4 mb-8">
          <div
            className="w-14 h-14 rounded-xl flex items-center justify-center"
            style={{
              backgroundColor: `oklch(var(--${category.color}) / 0.15)`,
              color: `oklch(var(--${category.color}))`,
            }}
          >
            <Icon className="h-7 w-7" />
          </div>
          <div>
            <h1 className="text-3xl font-heading font-bold text-base-content">
              {category.name}
            </h1>
            <p className="text-base-content/60">{category.description}</p>
          </div>
        </div>

        {/* Articles list */}
        {articles.length > 0 ? (
          <div className="space-y-1">
            {articles.map((article) => (
              <ArticleCard key={article.metadata.slug} article={article.metadata} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <p className="text-base-content/60 mb-4">
              No articles in this category yet.
            </p>
            <Link href="/help/contact" className="btn btn-primary gap-2">
              <MessageCircle className="h-4 w-4" />
              Contact Us
            </Link>
          </div>
        )}

        {/* Back link */}
        <div className="mt-8 pt-6 border-t border-base-200">
          <Link
            href="/help"
            className="text-primary hover:underline text-sm"
          >
            ← Back to all categories
          </Link>
        </div>
      </div>
    </div>
  );
}
