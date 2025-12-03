'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Search, MessageCircle } from 'lucide-react';
import { categories } from '../_data/categories';
import { cn } from '@/lib/utils';

export function HelpSubNav() {
  const pathname = usePathname();

  return (
    <div className="sticky top-20 z-30 bg-base-200 border-b border-base-300">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-12 gap-4">
          {/* Category links */}
          <div className="flex items-center gap-1 min-w-0">
            <nav className="flex items-center gap-1 overflow-x-auto">
              <Link
                href="/help"
                className={cn(
                  'px-3 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap',
                  pathname === '/help'
                    ? 'bg-primary text-primary-content'
                    : 'text-base-content/70 hover:bg-base-300'
                )}
              >
                All Topics
              </Link>
              {categories.slice(0, 5).map((category) => {
                const isActive = pathname === `/help/${category.id}`;
                return (
                  <Link
                    key={category.id}
                    href={`/help/${category.id}`}
                    className={cn(
                      'px-3 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap hidden sm:block',
                      isActive
                        ? 'bg-primary text-primary-content'
                        : 'text-base-content/70 hover:bg-base-300'
                    )}
                  >
                    {category.name}
                  </Link>
                );
              })}
            </nav>
            <div className="dropdown dropdown-end hidden sm:block shrink-0">
              <div
                tabIndex={0}
                role="button"
                className="px-3 py-1.5 text-sm font-medium rounded-lg text-base-content/70 hover:bg-base-300 transition-colors cursor-pointer whitespace-nowrap"
              >
                More...
              </div>
              <ul
                tabIndex={0}
                className="dropdown-content menu bg-base-100 rounded-box z-50 w-52 p-2 shadow-lg border border-base-200"
              >
                {categories.slice(5).map((category) => (
                  <li key={category.id}>
                    <Link href={`/help/${category.id}`}>{category.name}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Right side actions */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <Link
              href="/help/contact"
              className={cn(
                'btn btn-sm gap-2',
                pathname === '/help/contact'
                  ? 'btn-primary'
                  : 'btn-ghost'
              )}
            >
              <MessageCircle className="h-4 w-4" />
              <span className="hidden sm:inline">Contact</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
