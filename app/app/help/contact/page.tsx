import { Metadata } from 'next';
import { MessageCircle, Mail, Clock, HelpCircle } from 'lucide-react';
import { auth } from '@/lib/auth/auth-options';
import { ContactForm } from '../_components/ContactForm';
import { HelpBreadcrumbs } from '../_components/HelpBreadcrumbs';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Contact Support | dib.gifts Help',
  description: 'Get in touch with the dib.gifts support team. We\'re here to help with any questions or issues.',
};

export default async function ContactPage() {
  const session = await auth();

  return (
    <div className="min-h-[80vh]">
      {/* Hero Section */}
      <div className="bg-gradient-to-br from-primary/10 via-base-100 to-secondary/10 py-12">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <HelpBreadcrumbs
            items={[
              { label: 'Help Center', href: '/help' },
              { label: 'Contact Support' },
            ]}
          />

          <div className="text-center mt-8">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
              <MessageCircle className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-3xl sm:text-4xl font-heading font-bold text-base-content mb-4">
              How can we help?
            </h1>
            <p className="text-lg text-base-content/70 max-w-2xl mx-auto">
              Can't find what you're looking for in our help articles? Send us a message and we'll get back to you as soon as we can.
            </p>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid gap-12 lg:grid-cols-3">
          {/* Contact Form */}
          <div className="lg:col-span-2">
            <div className="card bg-base-100 shadow-lg border border-base-200">
              <div className="card-body">
                <h2 className="card-title text-xl font-heading mb-6">
                  Send us a message
                </h2>
                <ContactForm
                  userEmail={session?.user?.email || undefined}
                  userName={session?.user?.name || undefined}
                />
              </div>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Response Time Card */}
            <div className="card bg-base-100 shadow border border-base-200">
              <div className="card-body">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-success/20 flex items-center justify-center flex-shrink-0">
                    <Clock className="h-5 w-5 text-success" />
                  </div>
                  <div>
                    <h3 className="font-heading font-semibold text-base-content text-sm">
                      Response Time
                    </h3>
                    <p className="text-sm text-base-content/70 mt-1">
                      We typically respond within 1-2 business days. For urgent issues, please mention it in your message.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Email Direct Card */}
            <div className="card bg-base-100 shadow border border-base-200">
              <div className="card-body">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-info/20 flex items-center justify-center flex-shrink-0">
                    <Mail className="h-5 w-5 text-info" />
                  </div>
                  <div>
                    <h3 className="font-heading font-semibold text-base-content text-sm">
                      Email Directly
                    </h3>
                    <p className="text-sm text-base-content/70 mt-1">
                      Prefer email? You can reach us at:
                    </p>
                    <a
                      href="mailto:support@dibgifts.com"
                      className="link link-primary text-sm font-medium mt-1 inline-block"
                    >
                      support@dibgifts.com
                    </a>
                  </div>
                </div>
              </div>
            </div>

            {/* Help Articles Card */}
            <div className="card bg-base-100 shadow border border-base-200">
              <div className="card-body">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-full bg-warning/20 flex items-center justify-center flex-shrink-0">
                    <HelpCircle className="h-5 w-5 text-warning" />
                  </div>
                  <div>
                    <h3 className="font-heading font-semibold text-base-content text-sm">
                      Browse Help Articles
                    </h3>
                    <p className="text-sm text-base-content/70 mt-1">
                      Many questions are answered in our help center. Check there first for quick answers!
                    </p>
                    <Link
                      href="/help"
                      className="btn btn-sm btn-outline mt-3"
                    >
                      View Help Center
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
