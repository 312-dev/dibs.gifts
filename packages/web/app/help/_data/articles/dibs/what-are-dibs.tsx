import { Gift, Users, Eye, EyeOff } from 'lucide-react';
import { type ArticleMetadata } from '../../types';
import { DibFlowDemo } from '../../../_components/demos';

export const metadata: ArticleMetadata = {
  slug: 'what-are-dibs',
  title: 'What are Dibs?',
  description: 'Learn how to claim gifts so others know what you\'re getting.',
  category: 'dibs',
  tags: ['dibs', 'claiming', 'gifts', 'basics'],
  lastUpdated: '2025-01-15',
  readingTime: 3,
  relatedArticles: ['how-to-dib', 'group-dibs'],
};

export default function WhatAreDibsArticle() {
  return (
    <>
      <p className="lead">
        When you see something on a friend's wishlist that you want to buy,
        you can "dib" it. This tells everyone else "I've got this one!" so
        no one buys the same gift twice.
      </p>

      <div className="not-prose">
        <DibFlowDemo />
      </div>

      <h2>How it works</h2>
      <p>
        Think of "dibs" like calling "I got it!" when playing a game.
        When you dib an item:
      </p>
      <ul>
        <li>Other people in the group see that someone claimed it</li>
        <li>They know not to buy that item</li>
        <li>The person who wants the gift doesn't see who dibbed it (it's a surprise!)</li>
      </ul>

      <h2>What you'll see</h2>
      <p>
        Here's the button you click to dib an item:
      </p>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">Click this button to claim an item:</p>
        <button className="rounded bg-primary px-4 py-2 flex flex-col items-center justify-center gap-1">
          <Gift className="h-6 w-6 text-primary-content" />
          <span className="text-sm font-semibold text-primary-content">dib gift</span>
        </button>
      </div>

      <p>
        Once you dib something, the button changes to show you claimed it:
      </p>

      <div className="not-prose my-4 p-3 bg-base-200/60 rounded-lg">
        <p className="text-xs text-base-content/50 mb-2">After dibbing:</p>
        <button className="rounded bg-success/20 border-2 border-success px-4 py-2 flex flex-col items-center justify-center gap-1">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
          <span className="text-sm font-medium text-success">dibbed!</span>
        </button>
      </div>

      <h2>What the wishlist owner sees</h2>
      <p>
        The person who made the wishlist won't know who dibbed their items.
        That keeps the gift a surprise! They just see that someone is getting it.
      </p>

      <div className="not-prose my-4 grid gap-2 sm:grid-cols-2">
        <div className="p-3 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <Eye className="h-3.5 w-3.5 text-base-content/50" />
            <span className="text-xs font-medium text-base-content">What others see</span>
          </div>
          <p className="text-xs text-base-content/60">
            "Dibbed by Sarah" or "Dibbed by 2 people"
          </p>
        </div>
        <div className="p-3 bg-base-200/60 rounded-lg">
          <div className="flex items-center gap-2 mb-1">
            <EyeOff className="h-3.5 w-3.5 text-base-content/50" />
            <span className="text-xs font-medium text-base-content">What the owner sees</span>
          </div>
          <p className="text-xs text-base-content/60">
            "Someone is getting this for you!"
          </p>
        </div>
      </div>

      <h2>Two types of dibs</h2>
      <p>
        There are two ways to dib something:
      </p>

      <div className="not-prose space-y-2 my-4">
        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-7 h-7 rounded-lg bg-success/15 flex items-center justify-center shrink-0">
            <Gift className="h-3.5 w-3.5 text-success" />
          </div>
          <div>
            <h3 className="text-base-content">Regular Dib</h3>
            <p className="text-base-content/65">
              You're buying this item yourself. Simple and easy.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 p-3 bg-base-200/60 rounded-lg">
          <div className="w-7 h-7 rounded-lg bg-secondary/15 flex items-center justify-center shrink-0">
            <Users className="h-3.5 w-3.5 text-secondary" />
          </div>
          <div>
            <h3 className="text-base-content">Group Dib</h3>
            <p className="text-base-content/65">
              For expensive items! Multiple people chip in together to buy one gift.
            </p>
          </div>
        </div>
      </div>

      <div className="alert alert-info mt-4">
        <span>
          <strong>Changed your mind?</strong> You can always remove your dib if you decide not to buy something. The wishlist owner will never see who dibbed or how many have dibbed — surprises are preserved.
        </span>
      </div>
    </>
  );
}
