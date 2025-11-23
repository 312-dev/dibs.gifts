'use client';

import { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  Bookmark,
  GripVertical,
  ExternalLink,
  Check,
  Copy,
  Info,
  ShieldAlert,
  RefreshCw,
  Loader2,
  Gift,
  Calendar,
} from 'lucide-react';
import { AppLayout } from '@/shared/components/AppLayout';
import { BROWSER_ORDER } from '@/shared/components/BrowserIcon';
import { detectBrowser, getBrowserName, type BrowserType } from '@/shared/utils/browser-detect';
import { notifications } from '@/shared/lib/toast';
import { trpc } from '@/lib/trpc/client';
import Link from 'next/link';

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

// The bookmarklet script - minified version with token support
// Note: Price extraction removed - too unreliable on client side, server-side scraper handles it more accurately
const getBookmarkletCode = (token: string) => {
  const script = `
    void(setTimeout(function(){
      var url=encodeURIComponent(location.href);
      var title=encodeURIComponent(document.title||'');
      var img='';
      var ogImg=document.querySelector('meta[property="og:image"]');
      if(ogImg)img=encodeURIComponent(ogImg.getAttribute('content')||'');
      else{
        var twitterImg=document.querySelector('meta[name="twitter:image"]');
        if(twitterImg)img=encodeURIComponent(twitterImg.getAttribute('content')||'');
      }
      window.open('${APP_URL}/add?token=${token}&url='+url+'&title='+title+'&image='+img,'_blank');
    },0));
  `.replace(/\s+/g, ' ').trim();

  return `javascript:${script}`;
};

const BROWSER_INSTRUCTIONS: Record<BrowserType, { steps: string[]; tips?: string }> = {
  chrome: {
    steps: [
      'Show your bookmarks bar (press Ctrl+Shift+B, or ⌘+Shift+B on Mac)',
      'Drag the purple button above to your bookmarks bar',
      'Done! Now you can click it on any shopping site',
    ],
    tips: 'You can also right-click the bookmarks bar and select "Add page" to add it manually.',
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
    tips: 'You can also right-click the favorites bar and select "Add favorite" to add it manually.',
  },
  other: {
    steps: [
      'Show your browser\'s bookmarks or favorites bar',
      'Drag the purple button above to your bookmarks bar',
      'Done! Now you can click it on any shopping site',
    ],
  },
};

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
      if (bookmarkletLinkRef.current) {
        bookmarkletLinkRef.current.href = newCode;
      }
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
      const code = getBookmarkletCode(tokenData.token);
      setBookmarkletCode(code);
      if (bookmarkletLinkRef.current) {
        bookmarkletLinkRef.current.href = code;
      }
    }
  }, [tokenData?.token]);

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
        <div className="flex flex-col items-center justify-center min-h-[50vh] gap-4">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-base-content/70">Loading your bookmarklet...</p>
        </div>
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
              ↑ Drop on your Favorites Bar!
            </span>
          </div>
        </div>
      )}

      <div className="mx-auto max-w-4xl">
        {/* Back Navigation */}
        <div className="mb-6">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1.5 text-sm text-base-content/60 hover:text-base-content transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </button>
        </div>

        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex justify-center mb-3">
            <div className="bg-primary/10 p-4 rounded-full">
              <Gift className="w-10 h-10 text-primary" />
            </div>
          </div>
          <h1 className="text-3xl font-bold text-base-content">
            Add to Wishlist Button
          </h1>
          <p className="text-base-content/70 mt-2 text-lg">
            Save items from any website with one click
          </p>
        </div>

        {/* How it Works - First! */}
        <div className="card bg-base-200 mb-8">
          <div className="card-body">
            <h2 className="card-title text-xl mb-6">How It Works</h2>
            <div className="grid gap-6 sm:grid-cols-3">
              <div className="text-center">
                <div className="bg-primary/10 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-primary">1</span>
                </div>
                <h3 className="font-semibold mb-1">Find Something You Like</h3>
                <p className="text-sm text-base-content/70">
                  Browse any online store
                </p>
              </div>
              <div className="text-center">
                <div className="bg-primary/10 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-primary">2</span>
                </div>
                <h3 className="font-semibold mb-1">Click the Button</h3>
                <p className="text-sm text-base-content/70">
                  Click &quot;Add to dib.gifts&quot; in your bookmarks
                </p>
              </div>
              <div className="text-center">
                <div className="bg-primary/10 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-xl font-bold text-primary">3</span>
                </div>
                <h3 className="font-semibold mb-1">Save to Your Wishlist</h3>
                <p className="text-sm text-base-content/70">
                  Pick which wishlist to add it to
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Get The Button - Main Action */}
        <div className="card bg-base-200 mb-8">
          <div className="card-body items-center text-center py-8" ref={dragRef}>
            <h2 className="card-title text-xl mb-4">Get the Button</h2>

            <div
              className={`transition-all duration-200 ${isDragging ? 'scale-105 opacity-50' : ''}`}
              onDragStart={(e) => {
                setIsDragging(true);
                setDragPosition({ x: e.clientX, y: e.clientY });
              }}
              onDragEnd={() => setIsDragging(false)}
            >
              <a
                ref={bookmarkletLinkRef}
                onClick={(e) => e.preventDefault()}
                draggable="true"
                className="btn btn-primary btn-lg gap-2 cursor-grab active:cursor-grabbing shadow-lg"
              >
                <GripVertical className="w-5 h-5 opacity-60" />
                <Bookmark className="w-5 h-5" />
                Add to dib.gifts
              </a>
            </div>

            <p className="text-base text-base-content/70 mt-4 font-medium">
              {isDragging ? '↑ Drop it on your bookmarks bar!' : '↑ Drag this button to your bookmarks bar ↑'}
            </p>
          </div>
        </div>

        {/* Browser Instructions */}
        <div className="card bg-base-200 mb-8">
          <div className="card-body">
            <h2 className="card-title text-xl mb-4">Setup Instructions</h2>

            {/* Browser Tabs */}
            <div role="tablist" className="tabs tabs-box mb-6">
              {BROWSER_ORDER.map((browser) => (
                <button
                  key={browser}
                  role="tab"
                  className={`tab ${activeBrowser === browser ? 'tab-active' : ''}`}
                  onClick={() => setActiveBrowser(browser)}
                >
                  {getBrowserName(browser)}
                </button>
              ))}
            </div>

            {/* Steps */}
            <ul className="steps steps-vertical lg:steps-horizontal w-full">
              {instructions.steps.map((step, index) => (
                <li key={index} className="step step-primary">
                  <span className="text-base text-left lg:text-center">{step}</span>
                </li>
              ))}
            </ul>

            {/* Tips */}
            {instructions.tips && (
              <div className="alert mt-6">
                <Info className="w-5 h-5 shrink-0" />
                <span className="text-base">{instructions.tips}</span>
              </div>
            )}
          </div>
        </div>

        {/* CTA */}
        <div className="alert mb-8">
          <ExternalLink className="w-6 h-6 shrink-0" />
          <div>
            <h3 className="font-semibold text-lg">Ready to try it?</h3>
            <p className="text-base text-base-content/70">
              Visit Amazon, Target, or any store, then click your bookmark!
            </p>
          </div>
          <Link href="/wishlists" className="btn btn-primary">
            View My Wishlists
          </Link>
        </div>

        {/* Advanced Options - Collapsible */}
        <div className="collapse collapse-arrow bg-base-200 mb-8">
          <input type="checkbox" />
          <div className="collapse-title text-base text-base-content/70 font-medium">
            Advanced Options
          </div>
          <div className="collapse-content space-y-6">
            {/* Token Info */}
            <div className="flex flex-wrap items-center justify-center gap-4 text-sm text-base-content/60 pt-2">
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
            <div className="text-center">
              <button
                onClick={handleRegenerate}
                disabled={regenerateToken.isPending}
                className="btn btn-ghost gap-2 text-base-content/60 hover:text-error"
              >
                {regenerateToken.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
                Get New Token
              </button>
              <p className="text-sm text-base-content/50 mt-2">
                Use this if your bookmark stops working or expires
              </p>
            </div>

            {/* Manual Installation */}
            <div className="border-t border-base-300 pt-6">
              <h3 className="font-medium mb-3">Manual Installation</h3>
              <p className="text-sm text-base-content/70 mb-3">
                Create a new bookmark and paste this code as the URL:
              </p>

              <div className="relative">
                <div className="bg-base-300 rounded-lg p-4 pr-12 font-mono text-xs overflow-x-auto">
                  <code className="break-all whitespace-pre-wrap text-base-content/80">
                    {bookmarkletCode}
                  </code>
                </div>
                <button
                  onClick={handleCopy}
                  className="absolute top-2 right-2 btn btn-ghost btn-sm btn-square"
                  title="Copy to clipboard"
                >
                  {copied ? (
                    <Check className="w-4 h-4 text-success" />
                  ) : (
                    <Copy className="w-4 h-4" />
                  )}
                </button>
              </div>

              <div className="alert alert-info alert-soft mt-4">
                <Info className="w-4 h-4 shrink-0" />
                <span className="text-sm">Keep this code private — it&apos;s linked to your account</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
