'use client';

import { useState, useMemo, useCallback } from 'react';
import Fuse, { type IFuseOptions } from 'fuse.js';
import { HelpHero } from './_components/HelpHero';
import { CategoryCard } from './_components/CategoryCard';
import { ArticleCard } from './_components/ArticleCard';
import { categories } from './_data/categories';
import { getAllMetadata, getArticleCountByCategory } from './_data/articles';
import { type ArticleMetadata } from './_data/types';
import { MessageCircle } from 'lucide-react';
import Link from 'next/link';

// Fuse.js options for fuzzy search
const fuseOptions: IFuseOptions<ArticleMetadata> = {
  keys: [
    { name: 'title', weight: 0.4 },
    { name: 'description', weight: 0.3 },
    { name: 'tags', weight: 0.2 },
    { name: 'category', weight: 0.1 },
  ],
  threshold: 0.4, // Lower = stricter matching
  ignoreLocation: true,
  minMatchCharLength: 2,
};

export default function HelpPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const allArticles = useMemo(() => getAllMetadata(), []);

  // Initialize Fuse.js with articles
  const fuse = useMemo(
    () => new Fuse(allArticles, fuseOptions),
    [allArticles]
  );

  const searchResults = useMemo(() => {
    if (!searchQuery.trim() || searchQuery.length < 2) return [];
    return fuse.search(searchQuery).map((result) => result.item);
  }, [searchQuery, fuse]);

  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
  }, []);

  const popularTopics = [
    { label: 'What are dibs?', href: '/help/article/what-are-dibs' },
    { label: 'Create a wishlist', href: '/help/article/creating-wishlist' },
    { label: 'Invite members', href: '/help/article/inviting-members' },
    { label: 'Group dibs', href: '/help/article/group-dibs' },
  ];

  return (
    <div>
      {/* Hero with search */}
      <HelpHero
        onSearch={handleSearch}
        searchResults={searchResults}
        popularTopics={popularTopics}
      />

      {/* Categories grid */}
      <section className="py-12 px-4 sm:px-6 bg-base-200">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-heading font-bold text-base-content mb-6">
            Browse by category
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((category) => (
              <CategoryCard
                key={category.id}
                category={category}
                articleCount={getArticleCountByCategory(category.id)}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Popular articles */}
      <section className="py-12 px-4 sm:px-6 bg-base-100">
        <div className="max-w-5xl mx-auto">
          <h2 className="text-2xl font-heading font-bold text-base-content mb-6">
            Popular articles
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {allArticles.slice(0, 6).map((article) => (
              <ArticleCard key={article.slug} article={article} showCategory />
            ))}
          </div>
        </div>
      </section>

      {/* Contact CTA */}
      <section className="py-12 px-4 sm:px-6 bg-base-200">
        <div className="max-w-2xl mx-auto text-center">
          <h2 className="text-2xl font-heading font-bold text-base-content mb-3">
            Still have questions?
          </h2>
          <p className="text-base-content/60 mb-6">
            Can't find what you're looking for? Our support team is here to help.
          </p>
          <Link
            href="/help/contact"
            className="btn btn-primary gap-2"
          >
            <MessageCircle className="h-4 w-4" />
            Contact Us
          </Link>
        </div>
      </section>
    </div>
  );
}
