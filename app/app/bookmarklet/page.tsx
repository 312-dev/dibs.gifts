'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import type { LucideIcon } from 'lucide-react';
import {
  Bookmark,
  GripVertical,
  Check,
  Copy,
  Info,
  ShieldAlert,
  RefreshCw,
  Loader2,
  Gift,
  Calendar,
  Sparkles,
  ShieldCheck,
  MousePointerClick,
  ListChecks,
  Zap,
} from 'lucide-react';
import { AppLayout } from '@/shared/components/AppLayout';
import { PageHeader } from '@/shared/components/PageHeader';
import { PageContainer } from '@/shared/components/PageContainer';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/shared/ui';
import { BROWSER_ORDER } from '@/shared/components/BrowserIcon';
import { detectBrowser, getBrowserName, type BrowserType } from '@/shared/utils/browser-detect';
import { notifications } from '@/shared/lib/toast';
import { trpc } from '@/lib/trpc/client';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

// The bookmarklet script - minified version with token support
// Note: Price extraction removed - too unreliable on client side, server-side scraper handles it more accurately
const getBookmarkletCode = (token: string) => {
  // Robust bookmarklet that handles popup blockers and captures more metadata
  // Uses a named window to prevent multiple tabs, and falls back to current window if blocked
  const script = `(function(){var w=window,d=document,l=d.location,u=encodeURIComponent(l.href),t=encodeURIComponent(d.title||''),i='',m=d.querySelector('meta[property="og:image"]');if(m)i=encodeURIComponent(m.content||'');var g='${APP_URL}/add?token=${token}&url='+u+'&title='+t+'&image='+i;try{var o=w.open(g,'wishlist_popup','width=600,height=800,scrollbars=yes,resizable=yes');if(o){o.focus()}else{l.href=g}}catch(e){l.href=g}})()`;

  return `javascript:${script}`;
};

const BROWSER_INSTRUCTIONS: Record<BrowserType, { steps: string[]; tips?: string }> = {
  chrome: {
    steps: [
      'Show your bookmarks bar (press Ctrl+Shift+B, or ⌘+Shift+B on Mac)',
      'Drag the purple button above to your bookmarks bar',
      'Done! Now you can click it on any shopping site',
    ],
  },
  firefox: {
    steps: [
      'Show your bookmarks toolbar (press Ctrl+Shift+B, or ⌘+Shift+B on Mac)',
      'Drag the purple button above to your toolbar',
      'Done! Now you can click it on any shopping site',
    ],
    tips: 'Right-click the toolbar area and check "Bookmarks Toolbar" if you don\'t see it.',
  },
  safari: {
    steps: [
      'Show the Favorites Bar (View menu → Show Favorites Bar)',
      'Drag the purple button above to your Favorites Bar',
      'Done! Click "Allow" when Safari asks for permission',
    ],
    tips: 'Safari will ask for confirmation the first time you use it. Just click "Allow".',
  },
  edge: {
    steps: [
      'Show your favorites bar (press Ctrl+Shift+B, or ⌘+Shift+B on Mac)',
      'Drag the purple button above to your favorites bar',
      'Done! Now you can click it on any shopping site',
    ],
  },
  other: {
    steps: [
      'Show your browser\'s bookmarks or favorites bar',
      'Drag the purple button above to your bookmarks bar',
      'Done! Now you can click it on any shopping site',
    ],
  },
};

type IconCard = {
  title: string;
  description: string;
  icon: LucideIcon;
};

const HOW_IT_WORKS_STEPS: IconCard[] = [
  {
    title: 'Find Something You Love',
    description: 'Browse any online store and pick an item you want',
    icon: Gift,
  },
  {
    title: 'Click the Button',
    description: 'Tap “Add to dib.gifts” from your bookmarks bar',
    icon: MousePointerClick,
  },
  {
    title: 'Save to Your Wishlist',
    description: 'Choose the wishlist and add optional notes in seconds',
    icon: ListChecks,
  },
];

const HIGHLIGHTS: IconCard[] = [
  {
    title: 'Secure & Private',
    description: 'Your token is unique to you and can be refreshed anytime.',
    icon: ShieldCheck,
  },
  {
    title: 'Smart Autofill',
    description: 'We grab titles, images, and links automatically for you.',
    icon: Sparkles,
  },
  {
    title: 'No Extensions Needed',
    description: 'Works on every browser with a single drag-and-drop button.',
    icon: Zap,
  },
];

export default function BookmarkletPage() {
  const router = useRouter();
  const { data: session, status: sessionStatus } = useSession();
  const [activeBrowser, setActiveBrowser] = useState<BrowserType>('chrome');
  const [bookmarkletCode, setBookmarkletCode] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dragPosition, setDragPosition] = useState({ x: 0, y: 0 });
  const dragRef = useRef<HTMLDivElement>(null);
  const bookmarkletLinkRef = useRef<HTMLAnchorElement>(null);

  // Fetch bookmarklet token
  const { data: tokenData, isLoading: isLoadingToken } = trpc.user.getBookmarkletToken.useQuery(
    undefined,
    { enabled: sessionStatus === 'authenticated' }
  );

  // Regenerate token mutation
  const utils = trpc.useUtils();
  const regenerateToken = trpc.user.regenerateBookmarkletToken.useMutation({
    onSuccess: (data) => {
      const newCode = getBookmarkletCode(data.token);
      setBookmarkletCode(newCode);
      // Invalidate the token query to refresh the expiration date
      utils.user.getBookmarkletToken.invalidate();
      notifications.success('Bookmarklet token regenerated! Please update your bookmark.');
    },
    onError: () => {
      notifications.error('Failed to regenerate token');
    },
  });

  useEffect(() => {
    const detected = detectBrowser();
    setActiveBrowser(detected);
  }, []);

  // Update bookmarklet code when token is loaded
  useEffect(() => {
    if (tokenData?.token) {
      setBookmarkletCode(getBookmarkletCode(tokenData.token));
    }
  }, [tokenData?.token]);

  // Sync href with bookmarkletCode state to bypass React security check
  useEffect(() => {
    if (bookmarkletLinkRef.current && bookmarkletCode) {
      bookmarkletLinkRef.current.href = bookmarkletCode;
    }
  }, [bookmarkletCode]);

  useEffect(() => {
    const handleDrag = (e: DragEvent) => {
      if (isDragging) {
        setDragPosition({ x: e.clientX, y: e.clientY });
      }
    };

    if (isDragging) {
      document.addEventListener('drag', handleDrag);
      document.addEventListener('dragover', handleDrag);
    }

    return () => {
      document.removeEventListener('drag', handleDrag);
      document.removeEventListener('dragover', handleDrag);
    };
  }, [isDragging]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(bookmarkletCode);
      setCopied(true);
      notifications.success('Copied to clipboard!');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      notifications.error('Failed to copy');
    }
  };

  const handleRegenerate = () => {
    if (window.confirm('Are you sure you want to regenerate your bookmarklet token?\n\nThis will invalidate your current bookmarklet. You\'ll need to update or re-install the bookmark in your browser.')) {
      regenerateToken.mutate();
    }
  };

  // Redirect to login if not authenticated
  useEffect(() => {
    if (sessionStatus === 'unauthenticated') {
      router.push('/signin?callbackUrl=/bookmarklet');
    }
  }, [sessionStatus, router]);

  if (sessionStatus === 'loading' || isLoadingToken) {
    return (
      <AppLayout user={session?.user || {}}>
        <PageContainer size="md">
          <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
            <p className="text-base-content/70">Loading your bookmarklet...</p>
          </div>
        </PageContainer>
      </AppLayout>
    );
  }

  if (sessionStatus === 'unauthenticated') {
    return null;
  }

  const instructions = BROWSER_INSTRUCTIONS[activeBrowser];

  return (
    <AppLayout user={session?.user || {}}>
      {/* Floating drag indicator that follows cursor */}
      {isDragging && (
        <div
          className="fixed pointer-events-none"
          style={{
            left: dragPosition.x + 15,
            top: dragPosition.y - 80,
            zIndex: 99999,
          }}
        >
          <div className="flex flex-col items-center animate-pulse">
            <span className="text-sm font-medium bg-primary text-primary-content px-4 py-2 rounded-full whitespace-nowrap shadow-xl">
              Drop on your Favorites Bar!
            </span>
          </div>
        </div>
      )}

      <PageContainer size="md">
        <PageHeader
          title="Add to Wishlist Button"
          description="Drag one button, save every gift idea with a satisfying click"
          icon={Bookmark}
        />

        <div className="space-y-6">
          {/* Get The Button - Primary action first */}
          <div className="rounded-2xl bg-primary p-8 pb-6 text-center" ref={dragRef}>
            {/* Illustrated arrow pointing down */}
            <div className="hidden sm:flex justify-center mb-2">
              <div className="text-primary-content flex flex-col items-center">
                <span className="text-base font-medium italic mb-1">drag me!</span>
                <svg width="40" height="32" viewBox="0 0 40 32" fill="none">
                  {/* Hand-drawn curved arrow pointing down */}
                  <path
                    d="M20 2 C18 8, 16 14, 18 22"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    fill="none"
                  />
                  {/* Arrow head */}
                  <path
                    d="M12 18 L18 24 L24 18"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    fill="none"
                  />
                </svg>
              </div>
            </div>
            <div className="relative inline-block">
              <div
                className={`transition-all duration-200 ${isDragging ? 'scale-105 opacity-40' : 'hover:scale-[1.02]'}`}
                onDragStart={(e) => {
                  setIsDragging(true);
                  setDragPosition({ x: e.clientX, y: e.clientY });
                }}
                onDragEnd={() => setIsDragging(false)}
              >
                <a
                  ref={bookmarkletLinkRef}
                  href="#"
                  onClick={(e) => e.preventDefault()}
                  draggable="true"
                  className="btn btn-lg gap-2 rounded-full bg-primary-content text-primary shadow-xl hover:bg-primary-content/90 inline-flex items-center"
                >
                  <GripVertical className="h-5 w-5 opacity-70 shrink-0" />
                  <Bookmark className="h-5 w-5 shrink-0" />
                  <span>Add to dib.gifts</span>
                </a>
              </div>
            </div>
            <p className="mt-4 text-sm text-primary-content/80">
              {isDragging ? 'Drop it on your bookmarks bar!' : 'Drag this button to your bookmarks bar to install.'}
            </p>
          </div>

          {/* How it Works */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
                  <Gift className="h-5 w-5 text-base-content/70" />
                </div>
                <div>
                  <CardTitle>How It Works</CardTitle>
                  <CardDescription>Three simple steps</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 sm:grid-cols-3">
                {HOW_IT_WORKS_STEPS.map(({ title, description, icon: Icon }, index) => (
                  <div
                    key={title}
                    className="rounded-xl border border-base-300 bg-base-100 p-4 text-center"
                  >
                    <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                      <Icon className="h-5 w-5 text-primary" />
                    </div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-base-content/50 mb-1">Step {index + 1}</p>
                    <h3 className="font-medium text-base-content">{title}</h3>
                    <p className="text-sm text-base-content/60 mt-1">{description}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Browser Instructions */}
          <Card>
            <CardHeader className="pb-4">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center h-10 w-10 rounded-lg bg-base-200">
                  <Info className="h-5 w-5 text-base-content/70" />
                </div>
                <div>
                  <CardTitle>Setup Instructions</CardTitle>
                  <CardDescription>Browser-specific guidance</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div role="tablist" className="tabs tabs-box bg-base-200">
                {BROWSER_ORDER.map((browser) => (
                  <button
                    key={browser}
                    role="tab"
                    className={`tab transition font-medium ${activeBrowser === browser ? 'tab-active bg-primary text-primary-content' : 'text-base-content/70 hover:text-base-content'}`}
                    onClick={() => setActiveBrowser(browser)}
                  >
                    {getBrowserName(browser)}
                  </button>
                ))}
              </div>

              <ul className="steps steps-vertical w-full gap-4 text-left lg:steps-horizontal">
                {instructions.steps.map((step, index) => (
                  <li key={index} className="step step-primary">
                    <span className="text-sm">{step}</span>
                  </li>
                ))}
              </ul>

              {instructions.tips && (
                <div className="alert alert-info alert-soft">
                  <Info className="h-5 w-5 shrink-0" />
                  <span className="text-sm">{instructions.tips}</span>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Features - subtle row */}
          <div className="flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm text-base-content/60">
            {HIGHLIGHTS.map(({ title, icon: Icon }) => (
              <div key={title} className="flex items-center gap-2">
                <Icon className="h-4 w-4 text-primary opacity-70" />
                <span>{title}</span>
              </div>
            ))}
          </div>

          {/* Advanced Options - Collapsible */}
          <div className="collapse collapse-arrow rounded-xl border border-base-300 bg-base-100">
            <input type="checkbox" />
            <div className="collapse-title text-sm text-base-content/70 font-medium">
              Advanced Options
            </div>
            <div className="collapse-content space-y-4">
              {/* Token Info */}
              <div className="flex flex-wrap items-center gap-4 text-sm text-base-content/60 pt-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-warning" />
                  <span>This bookmark is private to you</span>
                </div>
                {tokenData?.expiresAt && (
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-info" />
                    <span>
                      Valid until{' '}
                      <span className="font-medium text-base-content">
                        {new Date(tokenData.expiresAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </span>
                    </span>
                  </div>
                )}
              </div>

              {/* Regenerate Token */}
              <div>
                <button
                  onClick={handleRegenerate}
                  disabled={regenerateToken.isPending}
                  className="btn btn-ghost btn-sm gap-2 text-base-content/60 hover:text-error"
                >
                  {regenerateToken.isPending ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4" />
                  )}
                  Get New Token
                </button>
                <p className="text-xs text-base-content/50 mt-1">
                  Use this if your bookmark stops working or expires
                </p>
              </div>

              {/* Manual Installation */}
              <div className="border-t border-base-300 pt-4">
                <h3 className="text-sm font-medium mb-2">Manual Installation</h3>
                <p className="text-xs text-base-content/60 mb-2">
                  Create a new bookmark and paste this code as the URL:
                </p>

                <div className="relative">
                  <div className="bg-base-200 rounded-lg p-3 pr-10 font-mono text-xs overflow-x-auto">
                    <code className="break-all whitespace-pre-wrap text-base-content/70">
                      {bookmarkletCode}
                    </code>
                  </div>
                  <button
                    onClick={handleCopy}
                    className="absolute top-2 right-2 btn btn-ghost btn-xs btn-square"
                    title="Copy to clipboard"
                  >
                    {copied ? (
                      <Check className="w-3 h-3 text-success" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </button>
                </div>

                <div className="alert alert-info alert-soft mt-3">
                  <Info className="w-4 h-4 shrink-0" />
                  <span className="text-xs">Keep this code private — it&apos;s linked to your account</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </PageContainer>
    </AppLayout>
  );
}
