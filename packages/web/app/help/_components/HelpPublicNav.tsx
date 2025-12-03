'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { MessageCircle, ChevronDown } from 'lucide-react';
import { categories } from '../_data/categories';
import { cn } from '@/lib/utils';
import { LogoWithCursor } from '@/shared/components/LogoWithCursor';

export function HelpPublicNav() {
  const pathname = usePathname();

  return (
    <nav className="sticky top-0 z-40 bg-primary shadow-xl">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <LogoWithCursor href="/" />

          {/* Center navigation */}
          <div className="hidden md:flex items-center gap-6">
            <Link
              href="/help"
              className={cn(
                'text-sm font-bold transition-colors',
                pathname === '/help'
                  ? 'text-primary-content'
                  : 'text-primary-content/70 hover:text-primary-content'
              )}
            >
              Help Center
            </Link>

            {/* Categories dropdown */}
            <div className="dropdown dropdown-hover dropdown-bottom">
              <div
                tabIndex={0}
                role="button"
                className="text-sm font-bold text-primary-content/70 hover:text-primary-content transition-colors flex items-center gap-1 cursor-pointer"
              >
                Topics
                <ChevronDown className="h-4 w-4" />
              </div>
              <ul
                tabIndex={0}
                className="dropdown-content menu bg-base-100 rounded-box z-50 w-56 p-2 shadow-lg border border-base-200"
                style={{ marginTop: '1rem' }}
              >
                {categories.map((category) => {
                  const Icon = category.icon;
                  return (
                    <li key={category.id}>
                      <Link
                        href={`/help/${category.id}`}
                        className="flex items-center gap-2"
                      >
                        <Icon className="h-4 w-4" />
                        {category.name}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <Link
              href="/help/contact"
              className={cn(
                'text-sm font-bold transition-colors flex items-center gap-1',
                pathname === '/help/contact'
                  ? 'text-primary-content'
                  : 'text-primary-content/70 hover:text-primary-content'
              )}
            >
              <MessageCircle className="h-4 w-4" />
              Contact
            </Link>
          </div>

          {/* Right side - Sign In */}
          <div className="flex items-center gap-3">
            <Link
              href="/auth/signin"
              className="btn btn-sm bg-primary-content text-primary hover:bg-primary-content/90"
            >
              Sign In
            </Link>
          </div>
        </div>
      </div>

      {/* Mobile category bar */}
      <div className="md:hidden bg-base-200 border-t border-base-300">
        <div className="px-4 py-2 overflow-x-auto">
          <div className="flex items-center gap-2">
            <Link
              href="/help"
              className={cn(
                'px-3 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap',
                pathname === '/help'
                  ? 'bg-primary text-primary-content'
                  : 'text-base-content/70 hover:bg-base-300'
              )}
            >
              All
            </Link>
            {categories.map((category) => {
              const isActive = pathname === `/help/${category.id}`;
              return (
                <Link
                  key={category.id}
                  href={`/help/${category.id}`}
                  className={cn(
                    'px-3 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap',
                    isActive
                      ? 'bg-primary text-primary-content'
                      : 'text-base-content/70 hover:bg-base-300'
                  )}
                >
                  {category.name}
                </Link>
              );
            })}
            <Link
              href="/help/contact"
              className={cn(
                'px-3 py-1.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap',
                pathname === '/help/contact'
                  ? 'bg-primary text-primary-content'
                  : 'text-base-content/70 hover:bg-base-300'
              )}
            >
              Contact
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
}
