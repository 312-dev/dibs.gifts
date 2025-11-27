'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { Card, CardContent } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Button } from '@/shared/ui/button';
import { Mail, ArrowRight, Check } from 'lucide-react';

export const SignUpCTA = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const result = await signIn('resend', {
        email,
        redirect: false,
        callbackUrl: '/dashboard',
      });

      if (result?.ok) {
        setSent(true);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (sent) {
    return (
      <section className="py-12 sm:py-20 px-4">
        <div className="max-w-xl mx-auto">
          <Card className="border-success/30 bg-success/5">
            <CardContent className="pt-6 sm:pt-8 pb-6 text-center">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-4 sm:mb-6">
                <Check className="w-7 h-7 sm:w-8 sm:h-8 text-success" />
              </div>
              <h3 className="text-xl sm:text-2xl font-heading text-base-content mb-2">
                Check Your Email!
              </h3>
              <p className="text-base-content/60 mb-4 text-sm sm:text-base">
                We&apos;ve sent a magic link to <strong className="text-base-content break-all">{email}</strong>
              </p>
              <p className="text-xs sm:text-sm text-base-content/50">
                Click the link in the email to sign in. The link expires in 24 hours.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>
    );
  }

  return (
    <section className="py-12 sm:py-20 px-4">
      <div className="max-w-5xl mx-auto">
        <Card className="border-primary/30 shadow-[0_25px_80px_-30px_rgba(0,0,0,0.6)] overflow-hidden">
          <div className="grid gap-0 md:grid-cols-[1.05fr_0.95fr]">
            {/* Promo section - hidden on small mobile, visible on sm+ */}
            <CardContent className="hidden sm:flex bg-primary border-b md:border-b-0 md:border-r border-primary-focus p-6 sm:p-8 md:p-10 flex-col justify-center">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-heading font-black text-primary-content leading-tight mb-3 sm:mb-4">
                Get started in seconds
              </h2>
              <p className="text-primary-content/80 text-base sm:text-lg mb-4 sm:mb-6">
                Share one invite and let everyone add their ideas to the same running list—dibs make it obvious what is already covered so nobody guesses or double-buys.
              </p>
              <ul className="space-y-2 sm:space-y-3 text-primary-content/90">
                {["Separate wishlists for every birthday, holiday, and special moment","Private dibs so people don't buy the same gift twice","Email sign-in links so nobody has to remember a password"].map((item) => (
                  <li key={item} className="flex items-start gap-2 sm:gap-3">
                    <div className="h-6 w-6 sm:h-7 sm:w-7 shrink-0 rounded-full bg-primary-content/20 flex items-center justify-center border border-primary-content/30 mt-0.5">
                      <Check className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-primary-content" />
                    </div>
                    <span className="text-sm sm:text-base">{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>

            <CardContent className="p-5 sm:p-8 md:p-10">
              <div className="mb-4 sm:mb-6">
                <div className="flex items-center justify-between gap-2 mb-2 sm:mb-4">
                  <h3 className="text-lg sm:text-xl font-heading font-bold text-base-content">
                    Sign up with email
                  </h3>
                  <Link
                    href="/auth/signin"
                    className="btn btn-ghost btn-sm text-xs sm:text-sm"
                    aria-label="Already have an account? Sign in"
                  >
                    Sign in
                  </Link>
                </div>
                {/* Mobile-only tagline */}
                <p className="sm:hidden text-base-content/60 text-sm">
                  Create wishlists, call dibs on gifts, and keep surprises safe.
                </p>
              </div>

              {error && (
                <div className="alert alert-error mb-4">
                  <span className="text-sm">{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4">
                <div className="space-y-2">
                  <label htmlFor="signup-email" className="text-sm font-semibold text-base-content">
                    Email address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-base-content/40" />
                    <Input
                      id="signup-email"
                      type="email"
                      placeholder="you@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      disabled={isLoading}
                      autoComplete="email"
                      className="pl-10"
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full btn btn-primary btn-md sm:btn-lg btn-3d btn-3d-primary gap-2"
                  disabled={isLoading || !email}
                >
                  {isLoading ? (
                    'Sending...'
                  ) : (
                    <>
                      Send Magic Link
                      <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" />
                    </>
                  )}
                </Button>

                <p className="text-base-content/60 text-xs sm:text-sm">
                  No password needed -- we'll send a one-time link to this address. It works for a short time and then expires.
                </p>
              </form>
            </CardContent>
          </div>
        </Card>
      </div>
    </section>
  );
};
