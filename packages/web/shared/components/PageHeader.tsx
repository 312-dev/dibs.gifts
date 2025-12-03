'use client';

import { ReactNode, useState, useEffect, useRef } from 'react';
import type { LucideIcon } from 'lucide-react';
import { HomePageIconToggle, MobilePageIcon } from './HomePageToggle';
import { PagePinButton } from './PagePinButton';
import { ArrowUpDown } from 'lucide-react';
import { useRouter } from 'next/navigation';

type HomePageType = 'dashboard' | 'wishlists' | 'groups' | 'group';

interface TitleSwitchOption {
  title: string;
  description: string;
  href: string;
  icon?: LucideIcon;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  action?: ReactNode;
  extra?: ReactNode; // Additional content below header (e.g., toggles, filters)
  icon?: LucideIcon;
  /** Enable home page toggle on the icon (desktop only) */
  homePageToggle?: {
    pageType: HomePageType;
    groupId?: string;
  };
  /** Enable pin button for the page */
  pinnable?: {
    path: string;
    title: string;
  };
  /** Enable dropdown to switch between pages */
  titleSwitch?: {
    options: TitleSwitchOption[];
  };
}

interface AnimatedTitleSwitchProps {
  currentTitle: string;
  options: TitleSwitchOption[];
  pinnable?: { path: string; title: string };
}

function AnimatedTitleSwitch({ currentTitle, options, pinnable }: AnimatedTitleSwitchProps) {
  const router = useRouter();
  const [isAnimating, setIsAnimating] = useState(false);
  const [displayedTitle, setDisplayedTitle] = useState(currentTitle);
  const [nextTitle, setNextTitle] = useState<string | null>(null);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  // Find the next option to switch to (cycles through options)
  const getNextOption = () => {
    const currentIndex = options.findIndex((opt) => opt.title === currentTitle);
    const nextIndex = (currentIndex + 1) % options.length;
    return options[nextIndex];
  };

  const handleTitleClick = () => {
    if (isAnimating) return;

    const nextOption = getNextOption();
    if (nextOption.title === currentTitle) return;

    // Start animation
    setIsAnimating(true);
    setNextTitle(nextOption.title);
    setPendingHref(nextOption.href);
  };

  useEffect(() => {
    if (isAnimating && nextTitle && pendingHref) {
      // After animation completes, navigate
      const timer = setTimeout(() => {
        router.push(pendingHref);
      }, 350); // Match animation duration

      return () => clearTimeout(timer);
    }
  }, [isAnimating, nextTitle, pendingHref, router]);

  // Reset animation state when title changes (after navigation)
  useEffect(() => {
    if (currentTitle !== displayedTitle) {
      setDisplayedTitle(currentTitle);
      setIsAnimating(false);
      setNextTitle(null);
      setPendingHref(null);
    }
  }, [currentTitle, displayedTitle]);

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={handleTitleClick}
        className="flex items-center gap-2 cursor-pointer heading-1 font-heading font-bold tracking-tight hover:text-primary transition-colors"
      >
        <span className="relative inline-block overflow-hidden whitespace-nowrap">
          {/* Invisible spacer using the longer title to maintain width */}
          <span className="invisible">
            {nextTitle && nextTitle.length > displayedTitle.length ? nextTitle : displayedTitle}
          </span>
          {/* Current title - slides out */}
          <span
            className={`absolute left-0 top-0 inline-block transition-all duration-300 ease-out ${
              isAnimating ? 'animate-title-out' : ''
            }`}
          >
            {displayedTitle}
          </span>
          {/* Next title - slides in */}
          {isAnimating && nextTitle && (
            <span className="absolute left-0 top-0 inline-block animate-title-in">
              {nextTitle}
            </span>
          )}
        </span>
        <ArrowUpDown className="h-4 w-4 sm:h-5 sm:w-5 text-base-content/40" />
      </button>
      {pinnable && (
        <PagePinButton
          path={pinnable.path}
          title={pinnable.title}
          className="inline align-middle"
        />
      )}
      <style jsx>{`
        @keyframes title-out {
          0% {
            opacity: 1;
            transform: translateY(0);
          }
          100% {
            opacity: 0;
            transform: translateY(-100%);
          }
        }

        @keyframes title-in {
          0% {
            opacity: 0;
            transform: translateY(100%);
          }
          100% {
            opacity: 1;
            transform: translateY(0);
          }
        }

        :global(.animate-title-out) {
          animation: title-out 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
        }

        :global(.animate-title-in) {
          animation: title-in 0.3s cubic-bezier(0.25, 0.46, 0.45, 0.94) forwards;
        }
      `}</style>
    </div>
  );
}

export function PageHeader({ title, description, action, extra, icon: Icon, homePageToggle, pinnable, titleSwitch }: PageHeaderProps) {
  return (
    <div className="mb-8">
      {/* Header with title and optional action */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3 sm:gap-4">
          {Icon && (
            <>
              {/* Desktop: Interactive home page toggle on icon */}
              {homePageToggle ? (
                <HomePageIconToggle
                  pageType={homePageToggle.pageType}
                  groupId={homePageToggle.groupId}
                  defaultIcon={Icon}
                />
              ) : (
                <div className="hidden sm:flex items-center justify-center h-10 w-10 sm:h-12 sm:w-12 rounded-xl bg-primary/10 shrink-0">
                  <Icon className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
                </div>
              )}
              {/* Mobile: Static icon (no toggle) */}
              <MobilePageIcon icon={Icon} />
            </>
          )}
          <div>
            {titleSwitch ? (
              <AnimatedTitleSwitch
                currentTitle={title}
                options={titleSwitch.options}
                pinnable={pinnable}
              />
            ) : (
              <h1 className="heading-1 font-heading font-bold tracking-tight">
                {title}{pinnable && (
                  <>
                    {' '}
                    <PagePinButton
                      path={pinnable.path}
                      title={pinnable.title}
                      className="inline align-middle"
                    />
                  </>
                )}
              </h1>
            )}
            {description && <p className="font-sans text-base-content/60 text-base sm:text-lg mt-1 sm:mt-2">{description}</p>}
          </div>
        </div>
        {action && <div className="shrink-0 flex justify-center sm:justify-end">{action}</div>}
      </div>
      {extra && <div className="mt-4">{extra}</div>}
    </div>
  );
}
