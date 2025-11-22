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
      'Make sure your bookmarks bar is visible (Ctrl+Shift+B or ⌘+Shift+B on Mac)',
      'Drag the button above to your bookmarks bar',
      'Visit any product page and click the bookmark to add it!',
    ],
    tips: 'You can also right-click the bookmarks bar and select "Add page" to manually add the bookmarklet.',
  },
  firefox: {
    steps: [
      'Make sure your bookmarks toolbar is visible (Ctrl+Shift+B or ⌘+Shift+B on Mac)',
      'Drag the button above to your bookmarks toolbar',
      'Visit any product page and click the bookmark to add it!',
    ],
    tips: 'In Firefox, you may need to right-click the toolbar and check "Bookmarks Toolbar" to show it.',
  },
  safari: {
    steps: [
      'Show the Favorites Bar: View → Show Favorites Bar (or ⌘+Shift+B)',
      'Drag the button above to your Favorites Bar',
      'Visit any product page and click the bookmark to add it!',
    ],
    tips: 'Safari may ask for confirmation before running the bookmarklet. Click "Allow" when prompted.',
  },
  edge: {
    steps: [
      'Show the favorites bar: press Ctrl+Shift+B (or ⌘+Shift+B on Mac)',
      'Drag the button above to your favorites bar',
      'Visit any product page and click the bookmark to add it!',
    ],
    tips: 'You can also right-click the favorites bar and select "Add favorite" to add it manually.',
  },
  other: {
    steps: [
      'Show your browser\'s bookmarks or favorites bar',
      'Drag the button above to your bookmarks bar',
      'Visit any product page and click the bookmark to add it!',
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

        {/* Header with dib.gifts branding */}
        <div className="text-center mb-6">
          <div className="flex justify-center mb-3">
            <div className="bg-primary/10 p-3 rounded-full">
              <Gift className="w-8 h-8 text-primary" />
            </div>
          </div>
          <h1 className="text-2xl font-bold text-base-content">
            Add to <span className="text-primary">dib.gifts</span>
          </h1>
          <p className="text-base-content/60 mt-1 text-sm">
            Save items from any website to your wishlists with one click.
          </p>
        </div>

        {/* Security Note & Expiration */}
        <div className="flex flex-col items-center gap-2 text-xs text-base-content/50 mb-6">
          <div className="flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-warning" />
            <p>Your bookmarklet contains a personal token — keep it private.</p>
          </div>
          {tokenData?.expiresAt && (
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-info" />
              <p>
                Expires on{' '}
                <span className="font-medium text-base-content/70">
                  {new Date(tokenData.expiresAt).toLocaleDateString(undefined, {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </span>
              </p>
            </div>
          )}
        </div>

        {/* Draggable Bookmarklet - Primary Focus */}
        <div className="card bg-base-200 mb-8">
          <div className="card-body items-center text-center py-10" ref={dragRef}>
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

            <p className="text-sm text-base-content/50 mt-4">
              {isDragging ? 'Now drop it on your bookmarks bar!' : 'Click and drag this button to your bookmarks bar'}
            </p>

            {/* Regenerate Token Button */}
            <div className="mt-6 pt-6 border-t border-base-300 w-full">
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
                Regenerate Token
              </button>
              <p className="text-xs text-base-content/40 mt-2">
                Use this if you accidentally shared your bookmarklet or if it expired.
                <br />
                New tokens are valid for 90 days.
              </p>
            </div>
          </div>
        </div>

        {/* Browser Instructions */}
        <div className="card bg-base-200 mb-8">
          <div className="card-body">
            <h2 className="card-title text-lg mb-4">Instructions for Your Browser</h2>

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
                  <span className="text-sm text-left lg:text-center">{step}</span>
                </li>
              ))}
            </ul>

            {/* Tips */}
            {instructions.tips && (
              <div className="alert mt-6">
                <Info className="w-5 h-5 shrink-0" />
                <span className="text-sm">{instructions.tips}</span>
              </div>
            )}
          </div>
        </div>

        {/* Manual Installation Fallback - Collapsible */}
        <div className="collapse collapse-arrow bg-base-200 mb-8">
          <input type="checkbox" />
          <div className="collapse-title text-sm text-base-content/60 font-medium">
            Having trouble? Click here for manual installation
          </div>
          <div className="collapse-content">
            <p className="text-sm text-base-content/60 mb-4">
              If dragging doesn&apos;t work, create a new bookmark and paste this code as the URL:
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
              <span className="text-sm">This code contains your personal token. Don&apos;t share it!</span>
            </div>
          </div>
        </div>

        {/* How it Works */}
        <div className="card bg-base-200 mb-8">
          <div className="card-body">
            <h2 className="card-title text-lg mb-6">How It Works</h2>
            <div className="grid gap-6 sm:grid-cols-3">
              <div className="text-center">
                <div className="bg-primary/10 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl font-bold text-primary">1</span>
                </div>
                <h3 className="font-semibold mb-1">Find a Product</h3>
                <p className="text-sm text-base-content/60">
                  Browse any online store and find something you want
                </p>
              </div>
              <div className="text-center">
                <div className="bg-primary/10 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl font-bold text-primary">2</span>
                </div>
                <h3 className="font-semibold mb-1">Click the Bookmark</h3>
                <p className="text-sm text-base-content/60">
                  Click &quot;Add to dib.gifts&quot; in your bookmarks bar
                </p>
              </div>
              <div className="text-center">
                <div className="bg-primary/10 w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-2xl font-bold text-primary">3</span>
                </div>
                <h3 className="font-semibold mb-1">Save to Your List</h3>
                <p className="text-sm text-base-content/60">
                  Pick a wishlist and save with auto-filled details
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* CTA */}
        <div className="alert mb-8">
          <ExternalLink className="w-5 h-5 shrink-0" />
          <div>
            <h3 className="font-semibold">Ready to try it?</h3>
            <p className="text-sm text-base-content/70">
              After installing, visit any product page (like Amazon, Target, or Etsy) and click your new bookmark!
            </p>
          </div>
          <Link href="/wishlists" className="btn btn-primary btn-sm">
            View My Wishlists
          </Link>
        </div>
      </div>
    </AppLayout>
  );
}
