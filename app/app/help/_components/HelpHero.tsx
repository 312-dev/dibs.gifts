'use client';

import { useState, useCallback } from 'react';
import { Search, ArrowRight } from 'lucide-react';
import { Input } from '@/shared/ui/input';
import Link from 'next/link';
import { type ArticleMetadata } from '../_data/types';

interface HelpHeroProps {
  onSearch?: (query: string) => void;
  searchResults?: ArticleMetadata[];
  popularTopics?: { label: string; href: string }[];
}

export function HelpHero({ onSearch, searchResults = [], popularTopics = [] }: HelpHeroProps) {
  const [query, setQuery] = useState('');
  const [isFocused, setIsFocused] = useState(false);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const value = e.target.value;
      setQuery(value);
      onSearch?.(value);
    },
    [onSearch]
  );

  const showResults = isFocused && query.length >= 2;

  return (
    <div className="relative bg-base-100 py-16 sm:py-24">
      {/* Decorative background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-secondary/5 rounded-full blur-3xl" />
      </div>

      <div className="relative max-w-3xl mx-auto px-4 sm:px-6 text-center">
        <h1 className="text-4xl sm:text-5xl font-heading font-bold text-base-content mb-4">
          How can we help?
        </h1>
        <p className="text-lg text-base-content/60 mb-8">
          Search our help articles or browse by category below
        </p>

        {/* Search input */}
        <div className="relative max-w-xl mx-auto">
          <Input
            type="search"
            placeholder="Search for help..."
            value={query}
            onChange={handleChange}
            onFocus={() => setIsFocused(true)}
            onBlur={() => {
              // Delay to allow clicking results
              setTimeout(() => setIsFocused(false), 200);
            }}
            leftIcon={<Search className="h-5 w-5 text-base-content/40" />}
            size="lg"
            className="w-full text-lg"
          />

          {/* Search results dropdown */}
          {showResults && (
            <div className="absolute top-full left-0 right-0 mt-2 bg-base-100 border border-base-300 rounded-xl shadow-xl z-50 overflow-hidden">
              {searchResults.length > 0 ? (
                <ul className="divide-y divide-base-200">
                  {searchResults.slice(0, 6).map((article) => (
                    <li key={article.slug}>
                      <Link
                        href={`/help/article/${article.slug}`}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-base-200 transition-colors"
                      >
                        <div className="flex-1 text-left">
                          <p className="font-medium text-base-content">
                            {article.title}
                          </p>
                          <p className="text-sm text-base-content/60 line-clamp-1">
                            {article.description}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-base-content/40" />
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="px-4 py-6 text-center">
                  <p className="text-base-content/60 mb-2">
                    No articles found for "{query}"
                  </p>
                  <Link
                    href="/help/contact"
                    className="text-primary hover:underline"
                  >
                    Contact us for help
                  </Link>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Popular topics */}
        {popularTopics.length > 0 && (
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            <span className="text-sm text-base-content/50">Popular:</span>
            {popularTopics.map((topic) => (
              <Link
                key={topic.href}
                href={topic.href}
                className="text-sm text-primary hover:underline"
              >
                {topic.label}
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
