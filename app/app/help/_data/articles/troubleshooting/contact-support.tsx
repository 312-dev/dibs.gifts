import { Mail, MessageCircle, Clock, HelpCircle } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import Link from 'next/link';
import { type ArticleMetadata } from '../../types';

export const metadata: ArticleMetadata = {
  slug: 'contact-support',
  title: 'Contact Support',
  description: 'How to reach us when you need help with something.',
  category: 'troubleshooting',
  tags: ['support', 'contact', 'help', 'email', 'problem'],
  lastUpdated: '2025-01-15',
  readingTime: 2,
  relatedArticles: [],
};

export default function ContactSupportArticle() {
  return (
    <>
      <p className="lead">
        Can't find what you're looking for? We're here to help!
      </p>

      <h2>Before you contact us</h2>
      <p>
        You might find a quick answer in our help articles. Try:
      </p>
      <ul>
        <li>Searching for your question at the top of this page</li>
        <li>Browsing the categories on the left</li>
        <li>Checking our "Getting Started" guides if you're new</li>
      </ul>

      <h2>Get in touch</h2>
      <p>
        If you still need help, we'd love to hear from you.
      </p>

      <div className="not-prose my-6">
        <Link href="/help/contact">
          <Button leftIcon={<MessageCircle className="h-4 w-4" />} size="lg">
            Contact Us
          </Button>
        </Link>
      </div>

      <h2>What happens next</h2>
      <div className="not-prose space-y-4 my-6">
        <div className="flex items-start gap-4 p-4 bg-base-200 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-content font-bold flex-shrink-0">
            1
          </div>
          <div>
            <p className="font-bold text-base-content">You send your message</p>
            <p className="text-sm text-base-content/70">
              Tell us what's going on. Include as much detail as you can.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-4 p-4 bg-base-200 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-content font-bold flex-shrink-0">
            2
          </div>
          <div>
            <p className="font-bold text-base-content">We read it</p>
            <p className="text-sm text-base-content/70">
              A real person (not a robot!) will look at your message.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-4 p-4 bg-base-200 rounded-lg">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-primary-content font-bold flex-shrink-0">
            3
          </div>
          <div>
            <p className="font-bold text-base-content">We reply</p>
            <p className="text-sm text-base-content/70">
              You'll get an email from us with an answer or solution.
            </p>
          </div>
        </div>
      </div>

      <h2>Response time</h2>
      <div className="not-prose my-6 p-4 bg-info/10 border border-info/20 rounded-lg">
        <div className="flex items-center gap-3">
          <Clock className="h-6 w-6 text-info" />
          <div>
            <p className="font-bold text-base-content">Usually within 1-2 days</p>
            <p className="text-sm text-base-content/70">
              We're a small team, but we read every message and reply as quickly as we can.
            </p>
          </div>
        </div>
      </div>

      <h2>Tips for faster help</h2>
      <p>
        Include these details in your message to help us help you faster:
      </p>
      <ul>
        <li><strong>What happened?</strong> Describe the problem step by step.</li>
        <li><strong>What did you expect?</strong> Tell us what should have happened.</li>
        <li><strong>Which device?</strong> Phone, tablet, or computer?</li>
        <li><strong>Which browser?</strong> Chrome, Safari, Firefox, etc.</li>
        <li><strong>Screenshots?</strong> A picture is worth a thousand words!</li>
      </ul>

      <div className="alert alert-success mt-6">
        <span>
          <strong>We appreciate you!</strong> Your feedback helps us make dib.gifts better for everyone.
        </span>
      </div>
    </>
  );
}
