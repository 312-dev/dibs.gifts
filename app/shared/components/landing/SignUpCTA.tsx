'use client';

import React, { useState } from 'react';
import { signIn } from 'next-auth/react';
import Link from 'next/link';
import { Card, CardContent } from '@/shared/ui/card';
import { Input } from '@/shared/ui/input';
import { Button } from '@/shared/ui/button';
import { Mail, Sparkles, ArrowRight, Check, ShieldCheck } from 'lucide-react';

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
      const result = await signIn('email', {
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
      <section className="py-20 px-4 bg-linear-to-b from-base-100 to-base-200">
        <div className="max-w-xl mx-auto">
          <Card className="border-success/30 bg-success/5">
            <CardContent className="pt-8 text-center">
              <div className="w-16 h-16 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-6">
                <Check className="w-8 h-8 text-success" />
              </div>
              <h3 className="text-2xl font-heading text-base-content mb-2">
                Check Your Email!
              </h3>
              <p className="text-base-content/60 mb-4">
                We&apos;ve sent a magic link to <strong className="text-base-content">{email}</strong>
              </p>
              <p className="text-sm text-base-content/50">
                Click the link in the email to sign in. The link expires in 24 hours.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>
    );
  }

  return (
    <section className="py-20 px-4 bg-linear-to-b from-base-100 to-base-200">
      <div className="max-w-5xl mx-auto">
        <Card className="border-primary/20 shadow-[0_25px_80px_-30px_rgba(0,0,0,0.6)] overflow-hidden">
          <div className="grid gap-0 md:grid-cols-[1.05fr_0.95fr]">
            <CardContent className="bg-base-200/60 border-b md:border-b-0 md:border-r border-base-300 p-8 sm:p-10 flex flex-col justify-center">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-semibold uppercase tracking-widest mb-4 self-start">
                <Sparkles className="w-4 h-4" />
                Built for any group size
              </div>
              <h2 className="text-3xl md:text-4xl font-heading font-black text-base-content leading-tight mb-4">
                Bring everyone's wishlists into one simple place.
              </h2>
              <p className="text-base-content/70 text-lg mb-6">
                Share one invite and let everyone add their ideas to the same running list—dibs make it obvious what is already covered so nobody guesses or double-buys.
              </p>
              <ul className="space-y-3 text-base-content/80">
                {["Separate wishlists for every birthday, holiday, and special moment","Private dibs so people don't buy the same gift twice","Email sign-in links so nobody has to remember a password"].map((item) => (
                  <li key={item} className="flex items-start gap-3">
                    <div className="h-7 w-7 rounded-full bg-base-100 flex items-center justify-center border border-base-300 mt-0.5">
                      <Check className="w-4 h-4 text-primary" />
                    </div>
                    <span className="text-base">{item}</span>
                  </li>
                ))}
              </ul>
            </CardContent>

            <CardContent className="p-8 sm:p-10">
              <div className="mb-6">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs uppercase tracking-[0.25em] text-base-content/50 font-semibold">Step 1</p>
                  <Link
                    href="/auth/signin"
                    className="btn btn-outline btn-sm whitespace-nowrap"
                    aria-label="Already have an account? Sign in"
                  >
                    Already have an account? <span className="font-semibold">Sign in</span>
                  </Link>
                </div>
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 shrink-0 rounded-2xl bg-primary/10 flex items-center justify-center">
                    <ShieldCheck className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="text-2xl font-heading font-bold text-base-content leading-tight">
                    Email yourself a secure sign-in link
                  </h3>
                </div>
              </div>

              {error && (
                <div className="alert alert-error mb-4">
                  <span className="text-sm">{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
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
                  className="w-full btn btn-primary btn-lg btn-3d btn-3d-primary gap-2"
                  disabled={isLoading || !email}
                >
                  {isLoading ? (
                    'Sending...'
                  ) : (
                    <>
                      Send Magic Link
                      <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </Button>

                <p className="text-base-content/60 text-sm">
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
